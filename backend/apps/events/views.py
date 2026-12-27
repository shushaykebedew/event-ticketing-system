from django.db.models import Count, Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.filters import SearchFilter
from rest_framework.permissions import SAFE_METHODS, AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsDoorStaff, IsOrganizer
from apps.checkins.models import CheckIn
from apps.events.models import Event
from apps.events.permissions import IsEventOwner
from apps.events.serializers import (
    DoorStaffAssignmentSerializer,
    EventSerializer,
    EventSummarySerializer,
    OrganizerEventSerializer,
    OrganizerTicketSerializer,
    User,
)
from apps.events.services.event_service import (
    cancel_event,
    delete_event,
    publish_event,
)
from apps.tickets.models import Ticket

PUBLIC_ORDERINGS = {
    "newest": "-created_at",
    "soonest": "starts_at",
    "price_asc": "ticket_price",
    "price_desc": "-ticket_price",
}


class EventListCreateView(generics.ListCreateAPIView):
    serializer_class = EventSerializer
    filter_backends = [SearchFilter]
    search_fields = ["title", "venue_name", "venue_address", "description"]

    def get_permissions(self):
        if self.request.method in SAFE_METHODS:
            return [AllowAny()]
        return [IsAuthenticated(), IsOrganizer()]

    def get_queryset(self):
        sort = self.request.query_params.get("sort")
        return (
            Event.objects.upcoming()
            .with_ticket_counts()
            .select_related("organizer")
            .order_by(PUBLIC_ORDERINGS.get(sort, "-created_at"), "-id")
        )


class MyEventListView(generics.ListAPIView):
    serializer_class = OrganizerEventSerializer
    permission_classes = [IsAuthenticated, IsOrganizer]

    def get_queryset(self):
        queryset = (
            Event.objects.owned_by(self.request.user)
            .with_ticket_counts()
            .select_related("organizer")
            .order_by("-created_at", "-id")
        )
        status = self.request.query_params.get("status")
        if status:
            queryset = queryset.filter(status=status)
        return queryset


class MyEventSummaryView(APIView):
    """Totals across every event the user manages, for the dashboard."""

    permission_classes = [IsAuthenticated, IsOrganizer]
    serializer_class = EventSummarySerializer

    def get(self, request):
        events = Event.objects.owned_by(request.user)
        totals = events.aggregate(
            total_events=Count("id"),
            published=Count("id", filter=Q(status=Event.Status.PUBLISHED)),
            draft=Count("id", filter=Q(status=Event.Status.DRAFT)),
            cancelled=Count("id", filter=Q(status=Event.Status.CANCELLED)),
            capacity=Sum("ticket_quantity", default=0),
        )
        return Response(
            {
                **totals,
                "tickets_sold": Ticket.objects.filter(event__in=events).count(),
                "checked_in": CheckIn.objects.filter(
                    ticket__event__in=events
                ).count(),
            }
        )


class AssignedEventListView(generics.ListAPIView):
    """Events the signed-in door staff member can check people into."""

    serializer_class = EventSerializer
    permission_classes = [IsAuthenticated, IsDoorStaff]
    pagination_class = None

    def get_queryset(self):
        return (
            Event.objects.upcoming()
            .filter(door_staff=self.request.user)
            .select_related("organizer")
            .order_by("starts_at", "id")
        )


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EventSerializer
    lookup_field = "slug"
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_permissions(self):
        if self.request.method in SAFE_METHODS:
            return [AllowAny()]
        return [IsAuthenticated(), IsOrganizer(), IsEventOwner()]

    def get_queryset(self):
        queryset = Event.objects.select_related("organizer")
        if self.request.method in SAFE_METHODS:
            return queryset.visible_to(self.request.user)
        return queryset

    def perform_destroy(self, instance):
        delete_event(event=instance)


class OwnedEventView(APIView):
    """Base for endpoints that act on one event the user manages."""

    permission_classes = [IsAuthenticated, IsOrganizer, IsEventOwner]

    def get_event(self) -> Event:
        event = get_object_or_404(Event, slug=self.kwargs["slug"])
        self.check_object_permissions(self.request, event)
        return event


class EventActionView(OwnedEventView):
    """Base for POST actions that change the status of an owned event."""

    serializer_class = EventSerializer

    def perform_action(self, event):
        raise NotImplementedError

    def post(self, request, slug):
        event = self.perform_action(self.get_event())
        # The request lets the serializer return an absolute photo URL.
        return Response(EventSerializer(event, context={"request": request}).data)


class EventPublishView(EventActionView):
    def perform_action(self, event):
        return publish_event(event=event)


class EventCancelView(EventActionView):
    def perform_action(self, event):
        return cancel_event(event=event)


class EventDoorStaffView(OwnedEventView):
    """List active door staff, or choose which of them work this event."""

    serializer_class = DoorStaffAssignmentSerializer

    def get(self, request, slug):
        return self._staff_response(self.get_event())

    def put(self, request, slug):
        event = self.get_event()
        serializer = DoorStaffAssignmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event.door_staff.set(serializer.validated_data["door_staff"])
        return self._staff_response(event)

    def _staff_response(self, event):
        assigned = set(event.door_staff.values_list("pk", flat=True))
        staff = User.objects.filter(
            role=User.Role.DOOR_STAFF, is_active=True
        ).order_by("username")
        return Response(
            [
                {
                    "id": person.pk,
                    "username": person.username,
                    "first_name": person.first_name,
                    "last_name": person.last_name,
                    "assigned": person.pk in assigned,
                }
                for person in staff
            ]
        )


def _organizer_ticket_queryset(user):
    queryset = Ticket.objects.select_related(
        "event",
        "attendee",
        "purchase",
        "checkin__checked_in_by",
    ).order_by("-issued_at", "-id")
    if not user.is_system_admin:
        queryset = queryset.filter(event__organizer=user)
    return queryset


class OrganizerTicketListView(generics.ListAPIView):
    serializer_class = OrganizerTicketSerializer
    permission_classes = [IsAuthenticated, IsOrganizer]
    filter_backends = [SearchFilter]
    search_fields = [
        "code",
        "event__title",
        "attendee__username",
        "attendee__email",
        "attendee__first_name",
        "attendee__last_name",
    ]

    def get_queryset(self):
        queryset = _organizer_ticket_queryset(self.request.user)
        params = self.request.query_params
        if params.get("event"):
            queryset = queryset.filter(event__slug=params["event"])
        if params.get("checked_in") in ("true", "false"):
            queryset = queryset.filter(
                checkin__isnull=params["checked_in"] == "false"
            )
        return queryset


class OrganizerTicketDetailView(generics.RetrieveAPIView):
    serializer_class = OrganizerTicketSerializer
    permission_classes = [IsAuthenticated, IsOrganizer]

    def get_queryset(self):
        return _organizer_ticket_queryset(self.request.user)


class EventTicketListView(OrganizerTicketListView):
    permission_classes = [IsAuthenticated, IsOrganizer, IsEventOwner]

    def get_queryset(self):
        event = get_object_or_404(Event, slug=self.kwargs["slug"])
        self.check_object_permissions(self.request, event)
        return super().get_queryset().filter(event=event)
