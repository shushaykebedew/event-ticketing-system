from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from apps.events.models import Event
from apps.tickets.models import Purchase, Ticket


def create_event(*, organizer, validated_data: dict) -> Event:
    """Create a new draft event owned by the given organizer."""
    event_data = dict(validated_data)
    event_data.pop("organizer", None)
    event_data.pop("status", None)
    event_data.pop("published_at", None)

    return Event.objects.create(
        organizer=organizer,
        status=Event.Status.DRAFT,
        published_at=None,
        **event_data,
    )


@transaction.atomic
def update_event(*, event: Event, validated_data: dict) -> Event:
    """Update editable fields on an existing event without altering protected fields."""
    locked_event = Event.objects.select_for_update().get(pk=event.pk)

    if locked_event.status == Event.Status.CANCELLED:
        raise ValidationError({"status": "Cancelled events cannot be edited."})

    resulting_capacity = validated_data.get(
        "ticket_quantity",
        locked_event.ticket_quantity,
    )
    issued_tickets = Ticket.objects.filter(event_id=locked_event.pk).count()
    if resulting_capacity < issued_tickets:
        raise ValidationError(
            {
                "ticket_quantity": (
                    "Ticket quantity cannot be less than the number of issued tickets."
                )
            }
        )

    protected_fields = {"organizer", "status", "published_at"}
    update_fields = []

    for field, value in validated_data.items():
        if field in protected_fields:
            continue
        setattr(locked_event, field, value)
        update_fields.append(field)

    if update_fields:
        update_fields.append("updated_at")
        locked_event.save(update_fields=update_fields)

    return locked_event


def _validate_event_publishable(event: Event) -> None:
    """Verify an event meets all requirements to be published."""
    if event.status != Event.Status.DRAFT:
        raise ValidationError("Only draft events can be published.")

    required_text_fields = {
        "title": "Title is required to publish an event.",
        "slug": "Slug is required to publish an event.",
        "description": "Description is required to publish an event.",
        "venue_name": "Venue name is required to publish an event.",
        "venue_address": "Venue address is required to publish an event.",
        "currency": "Currency is required to publish an event.",
    }
    errors = {}
    for field, message in required_text_fields.items():
        value = getattr(event, field, None)
        if not isinstance(value, str) or not value.strip():
            errors[field] = message

    if event.starts_at is None:
        errors["starts_at"] = "Start date is required to publish an event."
    if event.ends_at is None:
        errors["ends_at"] = "End date is required to publish an event."
    if event.starts_at and event.ends_at and event.ends_at <= event.starts_at:
        errors["ends_at"] = "End date must be later than start date."

    if event.ticket_price is None or event.ticket_price < 0:
        errors["ticket_price"] = "Ticket price cannot be negative."
    if event.ticket_quantity is None or event.ticket_quantity <= 0:
        errors["ticket_quantity"] = "Ticket quantity must be greater than zero."

    if errors:
        raise ValidationError(errors)


@transaction.atomic
def publish_event(*, event: Event) -> Event:
    """Publish a valid draft event with row-level locking and record its publication timestamp."""
    locked_event = (
        Event.objects.select_for_update()
        .select_related("organizer")
        .get(pk=event.pk)
    )
    _validate_event_publishable(locked_event)

    locked_event.status = Event.Status.PUBLISHED
    locked_event.published_at = timezone.now()
    locked_event.save(update_fields=["status", "published_at", "updated_at"])
    return locked_event


@transaction.atomic
def cancel_event(*, event: Event) -> Event:
    """Cancel an event with row-level locking."""
    locked_event = (
        Event.objects.select_for_update()
        .select_related("organizer")
        .get(pk=event.pk)
    )
    if locked_event.status == Event.Status.CANCELLED:
        raise ValidationError("Event is already cancelled.")

    locked_event.status = Event.Status.CANCELLED
    locked_event.save(update_fields=["status", "updated_at"])
    return locked_event


@transaction.atomic
def delete_event(*, event: Event) -> None:
    """Delete an event if it has no purchases or issued tickets."""
    locked_event = Event.objects.select_for_update().get(pk=event.pk)
    if (
        Ticket.objects.filter(event_id=locked_event.pk).exists()
        or Purchase.objects.filter(event_id=locked_event.pk).exists()
    ):
        raise ValidationError(
            {
                "detail": (
                    "Cannot delete an event that has purchases or issued tickets. "
                    "Cancel the event instead."
                )
            }
        )
    locked_event.delete()
