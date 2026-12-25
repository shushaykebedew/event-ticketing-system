from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.events.models import Event

User = get_user_model()


def make_user(username, role):
    return User.objects.create_user(
        username=username,
        email=f"{username}@example.com",
        password="StrongPassword123!",
        role=role,
    )


def make_event(organizer, slug, *, days=5, price="100.00", **overrides):
    starts_at = timezone.now() + timedelta(days=days)
    fields = {
        "organizer": organizer,
        "slug": slug,
        "title": slug.replace("-", " ").title(),
        "description": "An event.",
        "venue_name": "Hall",
        "venue_address": "Addis Ababa",
        "starts_at": starts_at,
        "ends_at": starts_at + timedelta(hours=3),
        "ticket_price": Decimal(price),
        "ticket_quantity": 10,
        "status": Event.Status.PUBLISHED,
    }
    return Event.objects.create(**{**fields, **overrides})


class DoorStaffAssignmentTests(APITestCase):
    def setUp(self):
        self.organizer = make_user("assign_org", User.Role.ORGANIZER)
        self.staff = make_user("assign_staff", User.Role.DOOR_STAFF)
        self.event = make_event(self.organizer, "assigned-event")
        make_event(self.organizer, "unassigned-event")
        self.url = reverse("events:event-door-staff", args=[self.event.slug])

    def test_organizer_assigns_staff_who_then_see_only_that_event(self):
        self.client.force_authenticate(self.organizer)
        response = self.client.put(
            self.url, {"door_staff": [self.staff.pk]}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data[0]["assigned"])

        self.client.force_authenticate(self.staff)
        response = self.client.get(reverse("events:event-assigned"))
        self.assertEqual([item["slug"] for item in response.data], [self.event.slug])

    def test_only_the_owner_assigns_and_only_door_staff_are_assignable(self):
        self.client.force_authenticate(make_user("other_org", User.Role.ORGANIZER))
        response = self.client.put(
            self.url, {"door_staff": [self.staff.pk]}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(self.organizer)
        response = self.client.put(
            self.url, {"door_staff": [self.organizer.pk]}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(self.event.door_staff.exists())


class ListingTests(APITestCase):
    def setUp(self):
        self.organizer = make_user("list_org", User.Role.ORGANIZER)
        for index in range(25):
            make_event(self.organizer, f"event-{index:02}", days=index + 1)
        self.url = reverse("events:event-list-create")

    def test_lists_are_paginated_and_past_the_end_serves_the_last_page(self):
        first = self.client.get(self.url)
        self.assertEqual(first.data["count"], 25)
        self.assertEqual(len(first.data["results"]), 20)

        beyond = self.client.get(self.url, {"page": 9})
        self.assertEqual(beyond.status_code, status.HTTP_200_OK)
        self.assertEqual(len(beyond.data["results"]), 5)

    def test_search_and_sort_apply_across_pages(self):
        found = self.client.get(self.url, {"search": "event 24"})
        self.assertEqual([e["slug"] for e in found.data["results"]], ["event-24"])

        soonest = self.client.get(self.url, {"sort": "soonest", "page_size": 2})
        self.assertEqual(
            [e["slug"] for e in soonest.data["results"]], ["event-00", "event-01"]
        )

    def test_summary_counts_every_owned_event_not_one_page(self):
        self.client.force_authenticate(self.organizer)
        response = self.client.get(reverse("events:event-mine-summary"))
        self.assertEqual(response.data["total_events"], 25)
        self.assertEqual(response.data["capacity"], 250)
        self.assertEqual(response.data["tickets_sold"], 0)
