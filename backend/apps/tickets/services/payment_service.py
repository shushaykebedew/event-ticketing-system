import uuid

from django.contrib.auth import get_user_model
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.events.models import Event
from apps.tickets.models import PaymentAttempt, Purchase, Ticket
from apps.tickets.services.purchase_service import (
    ensure_capacity,
    ensure_event_on_sale,
)

User = get_user_model()


def process_simulated_payment(
    *,
    attendee,
    purchase_id: int,
    outcome: str = PaymentAttempt.Status.SUCCEEDED,
    transaction_reference: str | None = None,
) -> PaymentAttempt:
    """Process a simulated payment for a pending purchase and atomically issue tickets on success."""
    if (
        attendee is None
        or not getattr(attendee, "is_authenticated", False)
        or getattr(attendee, "role", None) != User.Role.ATTENDEE
    ):
        raise PermissionDenied("Only attendees can pay for purchases.")

    if outcome not in (
        PaymentAttempt.Status.SUCCEEDED,
        PaymentAttempt.Status.FAILED,
    ):
        raise ValidationError(
            {"outcome": "Outcome must be 'succeeded' or 'failed'."}
        )

    if transaction_reference is not None:
        if (
            not isinstance(transaction_reference, str)
            or not transaction_reference.strip()
        ):
            raise ValidationError(
                {
                    "transaction_reference": (
                        "Transaction reference cannot be blank."
                    )
                }
            )
        transaction_reference = transaction_reference.strip()
    else:
        transaction_reference = f"sim-{uuid.uuid4().hex}"

    try:
        with transaction.atomic():
            try:
                purchase = Purchase.objects.select_for_update().get(
                    pk=purchase_id
                )
            except Purchase.DoesNotExist as exc:
                raise ValidationError(
                    {"purchase": "Purchase does not exist."}
                ) from exc

            if purchase.attendee_id != attendee.id:
                raise PermissionDenied(
                    "You do not have permission to pay for this purchase."
                )

            if purchase.status != Purchase.Status.PENDING:
                raise ValidationError(
                    {"status": "Only pending purchases can be paid."}
                )

            event = Event.objects.select_for_update().get(pk=purchase.event_id)
            ensure_event_on_sale(event)

            succeeded = outcome == PaymentAttempt.Status.SUCCEEDED
            if succeeded:
                ensure_capacity(event, purchase.quantity)

            attempt = PaymentAttempt.objects.create(
                purchase=purchase,
                status=outcome,
                transaction_reference=transaction_reference,
                completed_at=timezone.now(),
            )
            purchase.status = (
                Purchase.Status.SUCCEEDED if succeeded else Purchase.Status.FAILED
            )
            purchase.save(update_fields=["status", "updated_at"])

            if succeeded:
                Ticket.objects.bulk_create(
                    Ticket(purchase=purchase, event=event, attendee=attendee)
                    for _ in range(purchase.quantity)
                )

            return attempt
    except IntegrityError as exc:
        if PaymentAttempt.objects.filter(
            transaction_reference=transaction_reference
        ).exists():
            raise ValidationError(
                {
                    "transaction_reference": (
                        "Transaction reference already exists."
                    )
                }
            ) from exc
        raise
