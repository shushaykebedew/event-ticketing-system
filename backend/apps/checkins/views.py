from rest_framework import generics, status
from rest_framework.filters import SearchFilter
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsDoorStaff, IsSystemAdmin
from apps.checkins.models import CheckIn
from apps.checkins.serializers import (
    CheckInListSerializer,
    CheckInRequestSerializer,
)
from apps.checkins.services.checkin_service import (
    CheckInRefusedError,
    TicketNotFoundError,
    check_in_ticket,
)

CHECKIN_QUERYSET = CheckIn.objects.select_related(
    "ticket__event",
    "ticket__attendee",
    "checked_in_by",
)


class CheckInView(generics.ListAPIView):
    """Door staff POST a scan; system administrators GET the history."""

    filter_backends = [SearchFilter]
    search_fields = [
        "ticket__code",
        "ticket__attendee__username",
        "ticket__event__title",
        "checked_in_by__username",
    ]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsDoorStaff()]
        return [IsAuthenticated(), IsSystemAdmin()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return CheckInRequestSerializer
        return CheckInListSerializer

    def get_queryset(self):
        queryset = CHECKIN_QUERYSET.order_by("-checked_in_at", "-id")
        event_slug = self.request.query_params.get("event")
        if event_slug:
            queryset = queryset.filter(ticket__event__slug=event_slug)
        return queryset

    def post(self, request):
        serializer = CheckInRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            checkin = check_in_ticket(
                staff=request.user,
                **serializer.validated_data,
            )
        except CheckInRefusedError as exc:
            return Response(
                {"decision": "refused", "code": exc.code, "reason": str(exc)},
                status=(
                    status.HTTP_404_NOT_FOUND
                    if isinstance(exc, TicketNotFoundError)
                    else status.HTTP_409_CONFLICT
                ),
            )

        event = checkin.ticket.event
        return Response(
            {
                "decision": "admitted",
                "message": "Ticket admitted.",
                "ticket_code": str(checkin.ticket.code),
                "event": {
                    "id": event.id,
                    "title": event.title,
                    "slug": event.slug,
                },
                "checked_in_at": checkin.checked_in_at,
            }
        )


class CheckInDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    serializer_class = CheckInListSerializer
    queryset = CHECKIN_QUERYSET
