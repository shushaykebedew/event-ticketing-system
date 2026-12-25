import uuid
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q


class Purchase(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCEEDED = "succeeded", "Succeeded"
        FAILED = "failed", "Failed"

    attendee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="purchases",
    )
    event = models.ForeignKey(
        "events.Event",
        on_delete=models.PROTECT,
        related_name="purchases",
    )
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )
    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(quantity__gt=0),
                name="purchase_quantity_positive",
            ),
            models.CheckConstraint(
                condition=Q(unit_price__gte=0),
                name="purchase_unit_price_non_negative",
            ),
            models.CheckConstraint(
                condition=Q(total_amount__gte=0),
                name="purchase_total_amount_non_negative",
            ),
        ]

    def save(self, *args, **kwargs):
        update_fields = kwargs.get("update_fields")

        if update_fields is not None:
            update_fields = set(update_fields)

            if not update_fields:
                return super().save(*args, **kwargs)

            kwargs["update_fields"] = update_fields

        recalculate_fields = {"quantity", "unit_price", "total_amount"}

        should_recalculate = (
            self._state.adding
            or update_fields is None
            or bool(update_fields & recalculate_fields)
        )

        if should_recalculate:
            self.total_amount = (
                Decimal(self.quantity) * Decimal(self.unit_price)
            ).quantize(Decimal("0.01"))

            if update_fields is not None:
                update_fields.add("total_amount")
                kwargs["update_fields"] = update_fields

        super().save(*args, **kwargs)

    def __str__(self):
        return f"Purchase #{self.pk or 'new'} - {self.event} ({self.status})"


class PaymentAttempt(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCEEDED = "succeeded", "Succeeded"
        FAILED = "failed", "Failed"

    purchase = models.ForeignKey(
        Purchase,
        on_delete=models.PROTECT,
        related_name="payment_attempts",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    provider = models.CharField(
        max_length=50,
        default="simulated",
    )
    transaction_reference = models.CharField(
        max_length=120,
        unique=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.provider}:{self.transaction_reference} ({self.status})"


class Ticket(models.Model):
    purchase = models.ForeignKey(
        Purchase,
        on_delete=models.PROTECT,
        related_name="tickets",
    )
    event = models.ForeignKey(
        "events.Event",
        on_delete=models.PROTECT,
        related_name="tickets",
    )
    attendee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="tickets",
    )
    code = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
    )
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-issued_at"]

    def clean(self):
        super().clean()
        if not self.purchase_id:
            return

        errors = {}
        if self.purchase.status != Purchase.Status.SUCCEEDED:
            errors["purchase"] = (
                "Tickets can only be issued for succeeded purchases."
            )
        if self.event_id is not None and self.event_id != self.purchase.event_id:
            errors["event"] = (
                "Ticket event must match the purchase event."
            )
        if (
            self.attendee_id is not None
            and self.attendee_id != self.purchase.attendee_id
        ):
            errors["attendee"] = (
                "Ticket attendee must match the purchase attendee."
            )

        if errors:
            raise ValidationError(errors)

    @property
    def is_checked_in(self) -> bool:
        return hasattr(self, "checkin")

    def __str__(self):
        return f"Ticket {self.code} - {self.event}"
