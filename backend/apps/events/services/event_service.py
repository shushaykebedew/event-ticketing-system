from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from apps.events.models import Event
from apps.tickets.models import Purchase, Ticket


def _delete_file_on_commit(event: Event, name: str) -> None:
    """Remove a replaced photo only once the change is saved for good."""
    storage = event.cover_image.storage
    transaction.on_commit(lambda: storage.delete(name))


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

    previous_cover = locked_event.cover_image.name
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

    if previous_cover and locked_event.cover_image.name != previous_cover:
        _delete_file_on_commit(locked_event, previous_cover)

    return locked_event


def _validate_event_publishable(event: Event) -> None:
    """Check what database constraints cannot: blank text and past dates."""
    if event.status != Event.Status.DRAFT:
        raise ValidationError("Only draft events can be published.")

    errors = {
        field: "This field is required to publish an event."
        for field in (
            "title",
            "slug",
            "description",
            "venue_name",
            "venue_address",
            "currency",
        )
        if not getattr(event, field).strip()
    }
    if event.has_ended:
        errors["ends_at"] = "An event that has already ended cannot be published."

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
            "Cannot delete an event that has purchases or issued tickets. "
            "Cancel the event instead."
        )
    cover = locked_event.cover_image.name
    locked_event.delete()
    if cover:
        _delete_file_on_commit(locked_event, cover)
