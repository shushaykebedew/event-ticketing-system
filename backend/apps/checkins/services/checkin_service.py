from django.contrib.auth import get_user_model
from django.core.exceptions import PermissionDenied
from django.db import IntegrityError, transaction

from apps.checkins.models import CheckIn
from apps.events.models import Event
from apps.tickets.models import Ticket

User = get_user_model()


class CheckInRefusedError(Exception):
    """Base for every reason a ticket must not be let in."""

    code: str


class TicketNotFoundError(CheckInRefusedError):
    code = "not_found"


class TicketAlreadyCheckedInError(CheckInRefusedError):
    code = "already_checked_in"


class TicketNotValidError(CheckInRefusedError):
    """The ticket is genuine but does not grant entry to this event now."""

    code = "not_valid"


_CHECKIN_TICKET_UNIQUE_CONSTRAINT = "checkins_checkin_ticket_id_key"


def _is_ticket_unique_violation(exc: IntegrityError) -> bool:
    diag = getattr(exc.__cause__, "diag", None)
    return (
        getattr(diag, "constraint_name", None)
        == _CHECKIN_TICKET_UNIQUE_CONSTRAINT
    )


def _ensure_valid_for_entry(ticket: Ticket, event_id: int) -> None:
    event = ticket.event
    if event.pk != event_id:
        raise TicketNotValidError(
            f'This ticket is for a different event: "{event.title}".'
        )
    if event.status == Event.Status.CANCELLED:
        raise TicketNotValidError("This event has been cancelled.")
    if event.has_ended:
        raise TicketNotValidError("This event has already ended.")


def check_in_ticket(*, staff, ticket_code, event_id: int) -> CheckIn:
    """Admit a ticket once, at the door of the event it was sold for."""
    if (
        staff is None
        or not getattr(staff, "is_authenticated", False)
        or getattr(staff, "role", None) != User.Role.DOOR_STAFF
    ):
        raise PermissionDenied("Only door staff can perform check-ins.")
    # Checked first so that unassigned staff cannot probe ticket codes.
    if not staff.assigned_events.filter(pk=event_id).exists():
        raise PermissionDenied("You are not assigned to check in tickets for this event.")

    try:
        with transaction.atomic():
            try:
                ticket = (
                    Ticket.objects.select_for_update(of=("self",))
                    .select_related("event", "attendee")
                    .get(code=ticket_code)
                )
            except Ticket.DoesNotExist as exc:
                raise TicketNotFoundError("Ticket not found.") from exc

            _ensure_valid_for_entry(ticket, event_id)

            if CheckIn.objects.filter(ticket=ticket).exists():
                raise TicketAlreadyCheckedInError(
                    "Ticket has already been checked in."
                )

            return CheckIn.objects.create(
                ticket=ticket,
                checked_in_by=staff,
            )
    except IntegrityError as exc:
        if _is_ticket_unique_violation(exc):
            raise TicketAlreadyCheckedInError(
                "Ticket has already been checked in."
            ) from exc
        raise
