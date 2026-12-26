
from django.conf import settings
from django.db import models
from django.db.models import Count, F, Q
from django.utils import timezone


class EventQuerySet(models.QuerySet):
    def with_ticket_counts(self):
        return self.annotate(
            tickets_sold=Count("tickets", distinct=True),
            checked_in_count=Count("tickets__checkin", distinct=True),
        )

    def owned_by(self, user):
        """The events a user manages; system administrators manage them all."""
        if user.is_system_admin:
            return self
        return self.filter(organizer=user)

    def upcoming(self):
        """Published events that have not finished yet."""
        return self.filter(
            status=Event.Status.PUBLISHED,
            ends_at__gt=timezone.now(),
        )

    def visible_to(self, user):
        """Published events, plus private ones the user owns or administers."""
        if not user.is_authenticated:
            return self.filter(status=Event.Status.PUBLISHED)
        if user.is_system_admin:
            return self
        return self.filter(Q(status=Event.Status.PUBLISHED) | Q(organizer=user))


class Event(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"
        CANCELLED = "cancelled", "Cancelled"

    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="organized_events",
    )

    door_staff = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name="assigned_events",
    )

    title = models.CharField(max_length=160)
    slug = models.SlugField(max_length=180, unique=True)
    description = models.TextField()
    cover_image = models.ImageField(upload_to="event_covers/", blank=True)

    venue_name = models.CharField(max_length=200)
    venue_address = models.CharField(max_length=255)

    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()

    ticket_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )
    currency = models.CharField(
        max_length=3,
        default="ETB",
    )
    ticket_quantity = models.PositiveIntegerField()

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    published_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = EventQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(ticket_price__gte=0),
                name="event_ticket_price_non_negative",
            ),
            models.CheckConstraint(
                condition=Q(ticket_quantity__gt=0),
                name="event_ticket_quantity_positive",
            ),
            models.CheckConstraint(
                condition=Q(ends_at__gt=F("starts_at")),
                name="event_end_after_start",
            ),
        ]

    @property
    def has_ended(self) -> bool:
        return self.ends_at <= timezone.now()

    def __str__(self):
        return self.title
