from django.contrib.auth import get_user_model
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction

from apps.events.models import Event
from apps.tickets.models import Purchase, Ticket

User = get_user_model()


def ensure_event_on_sale(event: Event) -> None:
    if event.status != Event.Status.PUBLISHED:
        raise ValidationError(
            {"event": "Tickets can only be purchased for published events."}
        )
    if event.has_ended:
        raise ValidationError({"event": "This event has already ended."})


def ensure_capacity(event: Event, quantity: int) -> None:
    """Reject a quantity above the unsold capacity.

    The caller must hold a row lock on the event so the count cannot change
    before its transaction commits.
    """
    available = event.ticket_quantity - Ticket.objects.filter(event=event).count()
    if quantity > available:
        raise ValidationError(
            {
                "quantity": (
                    "Requested quantity exceeds available ticket inventory "
                    f"({available} left)."
                )
            }
        )


def create_purchase(*, attendee, event_id: int, quantity: int) -> Purchase:
    """Create a pending purchase for a published event after checking capacity."""
    if (
        attendee is None
        or not getattr(attendee, "is_authenticated", False)
        or getattr(attendee, "role", None) != User.Role.ATTENDEE
    ):
        raise PermissionDenied("Only attendees can purchase tickets.")

    if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity <= 0:
        raise ValidationError(
            {"quantity": "Quantity must be a positive integer."}
        )

    with transaction.atomic():
        try:
            event = Event.objects.select_for_update().get(pk=event_id)
        except Event.DoesNotExist as exc:
            raise ValidationError({"event": "Event does not exist."}) from exc

        ensure_event_on_sale(event)
        ensure_capacity(event, quantity)

        return Purchase.objects.create(
            attendee=attendee,
            event=event,
            quantity=quantity,
            unit_price=event.ticket_price,
            status=Purchase.Status.PENDING,
        )


@transaction.atomic
def delete_unpaid_purchase(*, purchase: Purchase) -> None:
    """Delete a pending or failed purchase together with its payment attempts."""
    # Lock the row so a concurrent payment cannot succeed while we delete it.
    locked_purchase = Purchase.objects.select_for_update().get(pk=purchase.pk)
    if (
        locked_purchase.status == Purchase.Status.SUCCEEDED
        or locked_purchase.tickets.exists()
    ):
        raise ValidationError(
            "Cannot delete a succeeded purchase or a purchase with issued tickets."
        )
    locked_purchase.payment_attempts.all().delete()
    locked_purchase.delete()
