from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsSystemAdmin
from apps.checkins.models import CheckIn
from apps.checkins.permissions import IsDoorStaff
from apps.checkins.serializers import (
    CheckInListSerializer,
    CheckInRequestSerializer,
)
from apps.checkins.services.checkin_service import (
    TicketAlreadyCheckedInError,
    TicketNotFoundError,
    check_in_ticket,
)


class CheckInView(APIView):
    serializer_class = CheckInRequestSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [IsAuthenticated(), IsSystemAdmin()]
        return [IsAuthenticated(), IsDoorStaff()]

    def get(self, request):
        queryset = CheckIn.objects.select_related(
            "ticket",
            "ticket__event",
            "ticket__attendee",
            "checked_in_by",
        ).order_by("-checked_in_at")
        event_slug = request.query_params.get("event")
        if event_slug:
            queryset = queryset.filter(ticket__event__slug=event_slug)
        serializer = CheckInListSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = CheckInRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            checkin = check_in_ticket(
                staff=request.user,
                ticket_code=serializer.validated_data["ticket_code"],
            )
        except TicketNotFoundError as exc:
            return Response(
                {
                    "decision": "refused",
                    "reason": str(exc),
                },
                status=status.HTTP_404_NOT_FOUND,
            )
        except TicketAlreadyCheckedInError as exc:
            return Response(
                {
                    "decision": "refused",
                    "reason": str(exc),
                },
                status=status.HTTP_409_CONFLICT,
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
            },
            status=status.HTTP_200_OK,
        )


class CheckInDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    serializer_class = CheckInListSerializer
    queryset = CheckIn.objects.select_related(
        "ticket",
        "ticket__event",
        "ticket__attendee",
        "checked_in_by",
    )
    http_method_names = ["get", "delete", "head", "options"]
