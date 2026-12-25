from django.urls import path

from apps.events.views import (
    EventCancelView,
    EventDetailView,
    EventListCreateView,
    EventPublishView,
    EventTicketListView,
    MyEventListView,
    OrganizerTicketListView,
)

app_name = "events"

urlpatterns = [
    path("", EventListCreateView.as_view(), name="event-list-create"),
    path("mine/", MyEventListView.as_view(), name="event-mine"),
    path(
        "mine/tickets/",
        OrganizerTicketListView.as_view(),
        name="organizer-ticket-list",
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
