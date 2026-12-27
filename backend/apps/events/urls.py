from django.urls import path

from apps.events.views import (
    AssignedEventListView,
    EventCancelView,
    EventDetailView,
    EventDoorStaffView,
    EventListCreateView,
    EventPublishView,
    EventTicketListView,
    MyEventListView,
    MyEventSummaryView,
    OrganizerTicketDetailView,
    OrganizerTicketListView,
)

app_name = "events"

urlpatterns = [
    path("", EventListCreateView.as_view(), name="event-list-create"),
    path("mine/", MyEventListView.as_view(), name="event-mine"),
    path("mine/summary/", MyEventSummaryView.as_view(), name="event-mine-summary"),
    path("assigned/", AssignedEventListView.as_view(), name="event-assigned"),
    path(
        "mine/tickets/",
        OrganizerTicketListView.as_view(),
        name="organizer-ticket-list",
    ),
    path(
        "mine/tickets/<int:pk>/",
        OrganizerTicketDetailView.as_view(),
        name="organizer-ticket-detail",
    ),
    path(
        "<slug:slug>/door-staff/",
        EventDoorStaffView.as_view(),
        name="event-door-staff",
    ),
    path("<slug:slug>/publish/", EventPublishView.as_view(), name="event-publish"),
    path("<slug:slug>/cancel/", EventCancelView.as_view(), name="event-cancel"),
    path(
        "<slug:slug>/tickets/",
        EventTicketListView.as_view(),
        name="event-ticket-list",
    ),
    path("<slug:slug>/", EventDetailView.as_view(), name="event-detail"),
]
