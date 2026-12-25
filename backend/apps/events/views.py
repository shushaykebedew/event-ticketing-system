from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Count, ProtectedError, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import Event
from apps.events.permissions import IsEventOwner, IsOrganizer
from apps.events.serializers import (
    EventSerializer,
    OrganizerEventSerializer,
    OrganizerTicketSerializer,
)
from apps.events.services.event_service import cancel_event, delete_event, publish_event
from apps.tickets.models import Ticket


class EventListCreateView(generics.ListCreateAPIView):
    serializer_class = EventSerializer

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        return [IsAuthenticated(), IsOrganizer()]

    def get_queryset(self):
        return Event.objects.filter(
            status=Event.Status.PUBLISHED
        ).select_related("organizer")


class MyEventListView(generics.ListAPIView):
    serializer_class = OrganizerEventSerializer
    permission_classes = [IsAuthenticated, IsOrganizer]

    def get_queryset(self):
        user = self.request.user
        base_qs = (
            Event.objects.select_related("organizer")
            .annotate(
                tickets_sold=Count("tickets", distinct=True),
                checked_in_count=Count("tickets__checkin", distinct=True),
            )
        )
        if user.is_staff or user.is_superuser:
            return base_qs
        return base_qs.filter(organizer=user)


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EventSerializer
    lookup_field = "slug"
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]
        return [IsAuthenticated(), IsOrganizer(), IsEventOwner()]

    def get_queryset(self):
        base_qs = Event.objects.select_related("organizer")
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            if self.request.user.is_authenticated:
                if self.request.user.is_staff or self.request.user.is_superuser:
                    return base_qs
                return base_qs.filter(
                    Q(status=Event.Status.PUBLISHED) | Q(organizer=self.request.user)
                )
            return base_qs.filter(status=Event.Status.PUBLISHED)
        return base_qs

    def destroy(self, request, *args, **kwargs):
        event = self.get_object()
        try:
            delete_event(event=event)
        except DjangoValidationError as exc:
            payload = (
                exc.message_dict
                if hasattr(exc, "message_dict")
                else {"detail": exc.messages[0] if len(exc.messages) == 1 else exc.messages}
            )
            return Response(payload, status=status.HTTP_400_BAD_REQUEST)
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "Cannot delete an event that has purchases or issued tickets. "
                        "Cancel the event instead."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventPublishView(APIView):
    permission_classes = [IsAuthenticated, IsOrganizer, IsEventOwner]
    serializer_class = EventSerializer

    def post(self, request, slug):
        event = get_object_or_404(
            Event.objects.select_related("organizer"),
            slug=slug,
        )
        self.check_object_permissions(request, event)

        try:
            published_event = publish_event(event=event)
        except DjangoValidationError as exc:
            if hasattr(exc, "message_dict"):
                payload = exc.message_dict
            else:
                payload = {
                    "detail": exc.messages[0]
                    if len(exc.messages) == 1
                    else exc.messages
                }
            return Response(payload, status=status.HTTP_400_BAD_REQUEST)

        serializer = EventSerializer(published_event, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class EventCancelView(APIView):
    permission_classes = [IsAuthenticated, IsOrganizer, IsEventOwner]
    serializer_class = EventSerializer

    def post(self, request, slug):
        event = get_object_or_404(
            Event.objects.select_related("organizer"),
            slug=slug,
        )
        self.check_object_permissions(request, event)

        try:
            cancelled_event = cancel_event(event=event)
        except DjangoValidationError as exc:
            if hasattr(exc, "message_dict"):
                payload = exc.message_dict
            else:
                payload = {
                    "detail": exc.messages[0]
                    if len(exc.messages) == 1
                    else exc.messages
                }
            return Response(payload, status=status.HTTP_400_BAD_REQUEST)

        serializer = EventSerializer(cancelled_event, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class OrganizerTicketListView(generics.ListAPIView):
    serializer_class = OrganizerTicketSerializer
    permission_classes = [IsAuthenticated, IsOrganizer]

    def get_queryset(self):
        user = self.request.user
        queryset = (
            Ticket.objects.select_related(
                "event",
                "attendee",
                "purchase",
                "checkin",
                "checkin__checked_in_by",
            )
            .order_by("-issued_at")
        )
        if not (user.is_staff or user.is_superuser):
            queryset = queryset.filter(event__organizer=user)
        event_slug = self.request.query_params.get("event")
        if event_slug:
            queryset = queryset.filter(event__slug=event_slug)
        return queryset


class EventTicketListView(generics.ListAPIView):
    serializer_class = OrganizerTicketSerializer
    permission_classes = [IsAuthenticated, IsOrganizer, IsEventOwner]

    def get_queryset(self):
        event = get_object_or_404(
            Event.objects.select_related("organizer"),
            slug=self.kwargs["slug"],
        )
        self.check_object_permissions(self.request, event)
        return (
            Ticket.objects.filter(event=event)
            .select_related(
                "event",
                "attendee",
                "purchase",
                "checkin",
                "checkin__checked_in_by",
            )
            .order_by("-issued_at")
        )
