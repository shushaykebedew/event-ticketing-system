
from datetime import timedelta
from decimal import Decimal

import shutil
import tempfile
from io import StringIO

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.checkins.models import CheckIn
from apps.tickets.models import Purchase, Ticket

from .models import Event
from .services.event_service import update_event

User = get_user_model()


class EventModelTests(TestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="organizer",
            email="organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )

    def create_event(self, **overrides):
        now = timezone.now()

        data = {
            "organizer": self.organizer,
            "title": "Technology Conference",
            "slug": "technology-conference",
            "description": "A technology conference.",
            "venue_name": "Addis Convention Center",
            "venue_address": "Addis Ababa, Ethiopia",
            "starts_at": now + timedelta(days=10),
            "ends_at": now + timedelta(days=10, hours=5),
            "ticket_price": Decimal("500.00"),
            "ticket_quantity": 100,
        }

        data.update(overrides)
        return Event.objects.create(**data)

    def test_event_defaults_to_draft(self):
        event = self.create_event()

        self.assertEqual(event.status, Event.Status.DRAFT)
        self.assertEqual(event.currency, "ETB")
        self.assertIsNone(event.published_at)

    def test_event_is_assigned_to_organizer(self):
        event = self.create_event()

        self.assertEqual(event.organizer, self.organizer)

    def test_event_rejects_negative_ticket_price(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            self.create_event(ticket_price=Decimal("-1.00"))

    def test_event_rejects_zero_ticket_quantity(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            self.create_event(ticket_quantity=0)

    def test_event_rejects_end_before_start(self):
        now = timezone.now()

        with self.assertRaises(IntegrityError), transaction.atomic():
            self.create_event(
                starts_at=now + timedelta(days=10),
                ends_at=now + timedelta(days=9),
            )


class EventAPITests(APITestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="organizer1",
            email="organizer1@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.other_organizer = User.objects.create_user(
            username="organizer2",
            email="organizer2@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="attendee1",
            email="attendee1@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.door_staff = User.objects.create_user(
            username="doorstaff1",
            email="doorstaff1@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )

        self.now = timezone.now()
        self.published_event = self._create_event(
            organizer=self.organizer,
            title="Published Tech Summit",
            slug="published-tech-summit",
            status=Event.Status.PUBLISHED,
            published_at=self.now - timedelta(days=1),
        )
        self.draft_event = self._create_event(
            organizer=self.organizer,
            title="Draft Music Fest",
            slug="draft-music-fest",
            status=Event.Status.DRAFT,
        )
        self.cancelled_event = self._create_event(
            organizer=self.organizer,
            title="Cancelled Meetup",
            slug="cancelled-meetup",
            status=Event.Status.CANCELLED,
        )
        self.other_draft_event = self._create_event(
            organizer=self.other_organizer,
            title="Other Organizer Draft",
            slug="other-organizer-draft",
            status=Event.Status.DRAFT,
        )
        self.other_published_event = self._create_event(
            organizer=self.other_organizer,
            title="Other Organizer Published",
            slug="other-organizer-published",
            status=Event.Status.PUBLISHED,
            published_at=self.now - timedelta(hours=6),
        )

    def _create_event(self, **overrides):
        data = {
            "organizer": self.organizer,
            "title": "Sample Event",
            "slug": "sample-event",
            "description": "Sample event description.",
            "venue_name": "Addis Convention Center",
            "venue_address": "Addis Ababa, Ethiopia",
            "starts_at": self.now + timedelta(days=10),
            "ends_at": self.now + timedelta(days=10, hours=4),
            "ticket_price": Decimal("250.00"),
            "ticket_quantity": 100,
        }
        data.update(overrides)
        return Event.objects.create(**data)

    def _authenticate(self, user):
        if user is None:
            self.client.credentials()
            return
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def _valid_payload(self, **overrides):
        payload = {
            "title": "New Developer Conference",
            "slug": "new-developer-conference",
            "description": "Annual developer conference.",
            "venue_name": "Skylight Hotel",
            "venue_address": "Bole, Addis Ababa",
            "starts_at": (self.now + timedelta(days=15)).isoformat(),
            "ends_at": (self.now + timedelta(days=15, hours=6)).isoformat(),
            "ticket_price": "450.00",
            "currency": "ETB",
            "ticket_quantity": 200,
        }
        payload.update(overrides)
        return payload

    # --- Public access ---

    def test_anonymous_can_browse_only_published_events(self):
        response = self.client.get(reverse("events:event-list-create"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        slugs = {item["slug"] for item in response.data["results"]}
        self.assertEqual(
            slugs,
            {self.published_event.slug, self.other_published_event.slug},
        )

    def test_anonymous_can_retrieve_published_event_by_slug(self):
        response = self.client.get(
            reverse("events:event-detail", kwargs={"slug": self.published_event.slug})
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["slug"], self.published_event.slug)
        self.assertEqual(response.data["status"], Event.Status.PUBLISHED)

    def test_anonymous_cannot_retrieve_draft_or_cancelled_event(self):
        for event in (self.draft_event, self.cancelled_event):
            response = self.client.get(
                reverse("events:event-detail", kwargs={"slug": event.slug})
            )
            self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # --- Authentication and roles ---

    def test_anonymous_cannot_create_event(self):
        response = self.client.post(
            reverse("events:event-list-create"),
            data=self._valid_payload(),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_attendee_cannot_create_event(self):
        self._authenticate(self.attendee)
        response = self.client.post(
            reverse("events:event-list-create"),
            data=self._valid_payload(),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_door_staff_cannot_create_event(self):
        self._authenticate(self.door_staff)
        response = self.client.post(
            reverse("events:event-list-create"),
            data=self._valid_payload(),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_organizer_can_create_draft_event(self):
        self._authenticate(self.organizer)
        response = self.client.post(
            reverse("events:event-list-create"),
            data=self._valid_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created = Event.objects.get(slug="new-developer-conference")
        self.assertEqual(created.organizer, self.organizer)
        self.assertEqual(created.status, Event.Status.DRAFT)
        self.assertIsNone(created.published_at)

    # --- Ownership and authorization ---

    def test_organizer_can_retrieve_own_events_including_draft_and_cancelled(self):
        self._authenticate(self.organizer)
        response = self.client.get(reverse("events:event-mine"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        slugs = {item["slug"] for item in response.data["results"]}
        self.assertEqual(
            slugs,
            {
                self.published_event.slug,
                self.draft_event.slug,
                self.cancelled_event.slug,
            },
        )

    def test_organizer_can_retrieve_own_draft_event_by_slug(self):
        self._authenticate(self.organizer)
        response = self.client.get(
            reverse("events:event-detail", kwargs={"slug": self.draft_event.slug})
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["slug"], self.draft_event.slug)

    def test_organizer_cannot_retrieve_another_organizers_private_event(self):
        self._authenticate(self.organizer)
        response = self.client.get(
            reverse("events:event-detail", kwargs={"slug": self.other_draft_event.slug})
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_organizer_cannot_update_another_organizers_event(self):
        self._authenticate(self.organizer)
        for target in (self.other_draft_event, self.other_published_event):
            response = self.client.patch(
                reverse("events:event-detail", kwargs={"slug": target.slug}),
                data={"title": "Hijacked Title"},
                format="json",
            )
            self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_organizer_cannot_publish_another_organizers_event(self):
        self._authenticate(self.organizer)
        response = self.client.post(
            reverse("events:event-publish", kwargs={"slug": self.other_draft_event.slug})
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.other_draft_event.refresh_from_db()
        self.assertEqual(self.other_draft_event.status, Event.Status.DRAFT)

    def test_attendee_and_door_staff_cannot_access_organizer_operations(self):
        for user in (self.attendee, self.door_staff):
            self._authenticate(user)

            mine_resp = self.client.get(reverse("events:event-mine"))
            self.assertEqual(mine_resp.status_code, status.HTTP_403_FORBIDDEN)

            patch_resp = self.client.patch(
                reverse("events:event-detail", kwargs={"slug": self.draft_event.slug}),
                data={"title": "Blocked"},
                format="json",
            )
            self.assertEqual(patch_resp.status_code, status.HTTP_403_FORBIDDEN)

            publish_resp = self.client.post(
                reverse("events:event-publish", kwargs={"slug": self.draft_event.slug})
            )
            self.assertEqual(publish_resp.status_code, status.HTTP_403_FORBIDDEN)

    def test_anonymous_cannot_access_organizer_operations(self):
        mine_resp = self.client.get(reverse("events:event-mine"))
        self.assertEqual(mine_resp.status_code, status.HTTP_401_UNAUTHORIZED)

        patch_resp = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": self.draft_event.slug}),
            data={"title": "Blocked"},
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_401_UNAUTHORIZED)

        publish_resp = self.client.post(
            reverse("events:event-publish", kwargs={"slug": self.draft_event.slug})
        )
        self.assertEqual(publish_resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_ended_events_are_not_listed_but_stay_reachable(self):
        ended = self._create_event(
            title="Ended Event",
            slug="ended-event",
            status=Event.Status.PUBLISHED,
            starts_at=self.now - timedelta(days=2),
            ends_at=self.now - timedelta(days=1),
        )

        list_resp = self.client.get(reverse("events:event-list-create"))
        self.assertNotIn(ended.slug, [event["slug"] for event in list_resp.data["results"]])

        detail_resp = self.client.get(
            reverse("events:event-detail", kwargs={"slug": ended.slug})
        )
        self.assertEqual(detail_resp.status_code, status.HTTP_200_OK)

    def test_ended_draft_cannot_be_published(self):
        self._authenticate(self.organizer)
        ended_draft = self._create_event(
            slug="ended-draft",
            starts_at=self.now - timedelta(days=2),
            ends_at=self.now - timedelta(days=1),
        )
        response = self.client.post(
            reverse("events:event-publish", kwargs={"slug": ended_draft.slug})
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("ends_at", response.data)

    # --- Validation, updates, and publishing ---

    def test_invalid_event_data_is_rejected(self):
        self._authenticate(self.organizer)

        invalid_cases = [
            self._valid_payload(ticket_price="-5.00"),
            self._valid_payload(ticket_quantity=0),
            self._valid_payload(
                starts_at=(self.now + timedelta(days=10)).isoformat(),
                ends_at=(self.now + timedelta(days=9)).isoformat(),
            ),
            self._valid_payload(
                starts_at=(self.now + timedelta(days=10)).isoformat(),
                ends_at=(self.now + timedelta(days=10)).isoformat(),
            ),
            self._valid_payload(title="   "),
            self._valid_payload(description="   "),
            self._valid_payload(venue_name="   "),
            self._valid_payload(venue_address="   "),
            self._valid_payload(currency="12"),
            self._valid_payload(slug=self.published_event.slug),
        ]

        for payload in invalid_cases:
            response = self.client.post(
                reverse("events:event-list-create"),
                data=payload,
                format="json",
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_owner_can_update_own_event_with_validation(self):
        self._authenticate(self.organizer)

        bad_patch = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": self.draft_event.slug}),
            data={"ends_at": (self.draft_event.starts_at - timedelta(hours=1)).isoformat()},
            format="json",
        )
        self.assertEqual(bad_patch.status_code, status.HTTP_400_BAD_REQUEST)

        good_patch = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": self.draft_event.slug}),
            data={"title": "Updated Draft Music Fest", "ticket_price": "300.00"},
            format="json",
        )
        self.assertEqual(good_patch.status_code, status.HTTP_200_OK)
        self.draft_event.refresh_from_db()
        self.assertEqual(self.draft_event.title, "Updated Draft Music Fest")
        self.assertEqual(self.draft_event.ticket_price, Decimal("300.00"))

    def test_clients_cannot_override_protected_fields(self):
        self._authenticate(self.organizer)
        fake_published_at = (self.now - timedelta(days=5)).isoformat()

        create_resp = self.client.post(
            reverse("events:event-list-create"),
            data=self._valid_payload(
                organizer=self.other_organizer.id,
                status=Event.Status.PUBLISHED,
                published_at=fake_published_at,
            ),
            format="json",
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        created = Event.objects.get(slug="new-developer-conference")
        self.assertEqual(created.organizer, self.organizer)
        self.assertEqual(created.status, Event.Status.DRAFT)
        self.assertIsNone(created.published_at)

        patch_resp = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": created.slug}),
            data={
                "organizer": self.other_organizer.id,
                "status": Event.Status.PUBLISHED,
                "published_at": fake_published_at,
            },
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        created.refresh_from_db()
        self.assertEqual(created.organizer, self.organizer)
        self.assertEqual(created.status, Event.Status.DRAFT)
        self.assertIsNone(created.published_at)

    def test_owner_can_publish_valid_draft_event(self):
        self._authenticate(self.organizer)
        response = self.client.post(
            reverse("events:event-publish", kwargs={"slug": self.draft_event.slug})
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.draft_event.refresh_from_db()
        self.assertEqual(self.draft_event.status, Event.Status.PUBLISHED)
        self.assertIsNotNone(self.draft_event.published_at)

    def test_invalid_publishing_requests_are_rejected(self):
        self._authenticate(self.organizer)

        already_published_resp = self.client.post(
            reverse("events:event-publish", kwargs={"slug": self.published_event.slug})
        )
        self.assertEqual(already_published_resp.status_code, status.HTTP_400_BAD_REQUEST)

        cancelled_resp = self.client.post(
            reverse("events:event-publish", kwargs={"slug": self.cancelled_event.slug})
        )
        self.assertEqual(cancelled_resp.status_code, status.HTTP_400_BAD_REQUEST)

        incomplete_draft = self._create_event(
            organizer=self.organizer,
            title="Incomplete Draft",
            slug="incomplete-draft",
            description="   ",
            status=Event.Status.DRAFT,
        )
        incomplete_resp = self.client.post(
            reverse("events:event-publish", kwargs={"slug": incomplete_draft.slug})
        )
        self.assertEqual(incomplete_resp.status_code, status.HTTP_400_BAD_REQUEST)
        incomplete_draft.refresh_from_db()
        self.assertEqual(incomplete_draft.status, Event.Status.DRAFT)
        self.assertIsNone(incomplete_draft.published_at)

    def test_cancelled_event_cannot_be_updated(self):
        self._authenticate(self.organizer)
        original_title = self.cancelled_event.title

        response = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": self.cancelled_event.slug}),
            data={"title": "Attempted Edit"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.cancelled_event.refresh_from_db()
        self.assertEqual(self.cancelled_event.title, original_title)

    def test_duplicate_or_invalid_slug_update_is_rejected(self):
        self._authenticate(self.organizer)

        duplicate_resp = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": self.draft_event.slug}),
            data={"slug": self.published_event.slug},
            format="json",
        )
        self.assertEqual(duplicate_resp.status_code, status.HTTP_400_BAD_REQUEST)

        invalid_resp = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": self.draft_event.slug}),
            data={"slug": "invalid slug!"},
            format="json",
        )
        self.assertEqual(invalid_resp.status_code, status.HTTP_400_BAD_REQUEST)

        self.draft_event.refresh_from_db()
        self.assertEqual(self.draft_event.slug, "draft-music-fest")

    def test_slug_can_be_updated_and_retrieved_by_new_slug(self):
        self._authenticate(self.organizer)
        old_slug = self.draft_event.slug
        new_slug = "updated-music-fest"

        patch_resp = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": old_slug}),
            data={"slug": new_slug},
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data["slug"], new_slug)

        new_get_resp = self.client.get(
            reverse("events:event-detail", kwargs={"slug": new_slug})
        )
        self.assertEqual(new_get_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(new_get_resp.data["slug"], new_slug)

        old_get_resp = self.client.get(
            reverse("events:event-detail", kwargs={"slug": old_slug})
        )
        self.assertEqual(old_get_resp.status_code, status.HTTP_404_NOT_FOUND)

    def test_currency_validation_normalizes_valid_and_rejects_invalid(self):
        self._authenticate(self.organizer)

        valid_resp = self.client.post(
            reverse("events:event-list-create"),
            data=self._valid_payload(
                slug="lowercase-currency-event",
                currency=" usd ",
            ),
            format="json",
        )
        self.assertEqual(valid_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(valid_resp.data["currency"], "USD")

        for bad_currency in ("us", "123", "EURO", "   "):
            bad_resp = self.client.post(
                reverse("events:event-list-create"),
                data=self._valid_payload(
                    slug=f"bad-currency-{bad_currency.strip() or 'blank'}",
                    currency=bad_currency,
                ),
                format="json",
            )
            self.assertEqual(bad_resp.status_code, status.HTTP_400_BAD_REQUEST)


class EventCapacityUpdateTests(APITestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="cap_organizer",
            email="cap_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="cap_attendee",
            email="cap_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        now = timezone.now()
        self.published_event = Event.objects.create(
            organizer=self.organizer,
            title="Capacity Event",
            slug="capacity-event",
            description="Event for capacity invariant tests.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=10),
            ends_at=now + timedelta(days=10, hours=4),
            ticket_price=Decimal("300.00"),
            ticket_quantity=10,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        self.draft_event = Event.objects.create(
            organizer=self.organizer,
            title="Draft Capacity Event",
            slug="draft-capacity-event",
            description="Draft event.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=12),
            ends_at=now + timedelta(days=12, hours=4),
            ticket_price=Decimal("200.00"),
            ticket_quantity=10,
            status=Event.Status.DRAFT,
        )
        self.cancelled_event = Event.objects.create(
            organizer=self.organizer,
            title="Cancelled Capacity Event",
            slug="cancelled-capacity-event",
            description="Cancelled event.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=14),
            ends_at=now + timedelta(days=14, hours=4),
            ticket_price=Decimal("200.00"),
            ticket_quantity=10,
            status=Event.Status.CANCELLED,
        )

    def _issue_tickets(self, event, count):
        purchase = Purchase.objects.create(
            attendee=self.attendee,
            event=event,
            quantity=count,
            unit_price=event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        for _ in range(count):
            Ticket.objects.create(
                purchase=purchase,
                event=event,
                attendee=self.attendee,
            )

    def _authenticate_organizer(self):
        token = str(RefreshToken.for_user(self.organizer).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_rejects_reducing_capacity_below_issued_tickets_and_keeps_event_unchanged(self):
        self._issue_tickets(self.published_event, 5)

        with self.assertRaises(ValidationError) as ctx:
            update_event(
                event=self.published_event,
                validated_data={
                    "ticket_quantity": 4,
                    "title": "Should Not Persist",
                },
            )
        self.assertIn("ticket_quantity", ctx.exception.message_dict)

        self.published_event.refresh_from_db()
        self.assertEqual(self.published_event.ticket_quantity, 10)
        self.assertEqual(self.published_event.title, "Capacity Event")

        self._authenticate_organizer()
        response = self.client.patch(
            reverse("events:event-detail", kwargs={"slug": self.published_event.slug}),
            data={"ticket_quantity": 4},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("ticket_quantity", response.data)
        self.published_event.refresh_from_db()
        self.assertEqual(self.published_event.ticket_quantity, 10)

    def test_public_api_reports_remaining_tickets(self):
        self._issue_tickets(self.published_event, 3)

        list_resp = self.client.get(reverse("events:event-list-create"))
        detail_resp = self.client.get(
            reverse(
                "events:event-detail",
                kwargs={"slug": self.published_event.slug},
            )
        )

        self.assertEqual(list_resp.data["results"][0]["tickets_available"], 7)
        self.assertEqual(detail_resp.data["tickets_available"], 7)

    def test_allows_capacity_equal_to_issued_tickets(self):
        self._issue_tickets(self.published_event, 5)

        updated = update_event(
            event=self.published_event,
            validated_data={"ticket_quantity": 5},
        )
        self.assertEqual(updated.ticket_quantity, 5)
        self.published_event.refresh_from_db()
        self.assertEqual(self.published_event.ticket_quantity, 5)

    def test_allows_increasing_capacity_with_issued_tickets(self):
        self._issue_tickets(self.published_event, 5)

        updated = update_event(
            event=self.published_event,
            validated_data={"ticket_quantity": 15},
        )
        self.assertEqual(updated.ticket_quantity, 15)
        self.published_event.refresh_from_db()
        self.assertEqual(self.published_event.ticket_quantity, 15)

    def test_allows_changing_capacity_when_no_tickets_issued(self):
        updated = update_event(
            event=self.published_event,
            validated_data={"ticket_quantity": 3},
        )
        self.assertEqual(updated.ticket_quantity, 3)

    def test_pending_purchases_do_not_count_as_issued_tickets(self):
        Purchase.objects.create(
            attendee=self.attendee,
            event=self.published_event,
            quantity=8,
            unit_price=self.published_event.ticket_price,
            status=Purchase.Status.PENDING,
        )

        updated = update_event(
            event=self.published_event,
            validated_data={"ticket_quantity": 4},
        )
        self.assertEqual(updated.ticket_quantity, 4)

    def test_draft_and_published_event_updates_remain_intact(self):
        updated_draft = update_event(
            event=self.draft_event,
            validated_data={
                "title": "Updated Draft Capacity Event",
                "ticket_price": Decimal("250.00"),
                "status": Event.Status.PUBLISHED,
            },
        )
        self.assertEqual(updated_draft.title, "Updated Draft Capacity Event")
        self.assertEqual(updated_draft.ticket_price, Decimal("250.00"))
        self.assertEqual(updated_draft.status, Event.Status.DRAFT)

        updated_published = update_event(
            event=self.published_event,
            validated_data={"title": "Updated Published Capacity Event"},
        )
        self.assertEqual(
            updated_published.title,
            "Updated Published Capacity Event",
        )
        self.assertEqual(updated_published.status, Event.Status.PUBLISHED)

    def test_cancelled_events_remain_non_editable(self):
        with self.assertRaises(ValidationError) as ctx:
            update_event(
                event=self.cancelled_event,
                validated_data={"title": "Attempted Update"},
            )
        self.assertIn("status", ctx.exception.message_dict)

        self.cancelled_event.refresh_from_db()
        self.assertEqual(self.cancelled_event.title, "Cancelled Capacity Event")


class SeedSampleDataCommandTests(TestCase):
    def setUp(self):
        # Seeding copies photos; keep them out of the real media folder.
        media = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, media, ignore_errors=True)
        override = override_settings(MEDIA_ROOT=media)
        override.enable()
        self.addCleanup(override.disable)

    def test_seed_sample_data_is_idempotent_and_creates_published_events(self):
        call_command("seed_sample_data", stdout=StringIO())
        self.assertFalse(Event.objects.filter(cover_image="").exists())
        first_event_count = Event.objects.count()
        published_count = Event.objects.filter(
            status=Event.Status.PUBLISHED
        ).count()

        self.assertEqual(first_event_count, 7)
        self.assertEqual(published_count, 6)
        self.assertFalse(
            Event.objects.exclude(organizer__username="demo_organizer").exists()
        )
        self.assertTrue(User.objects.filter(username="demo_attendee").exists())
        self.assertTrue(User.objects.filter(username="demo_door_staff").exists())

        call_command("seed_sample_data", stdout=StringIO())
        self.assertEqual(Event.objects.count(), first_event_count)
        # Three tickets sold once, one of them already through the door.
        self.assertEqual(Ticket.objects.count(), 3)
        self.assertEqual(CheckIn.objects.count(), 1)


class OrganizerMetricsAPITests(APITestCase):
    def test_organizer_mine_endpoint_includes_tickets_sold_and_checked_in_counts(
        self,
    ):
        organizer = User.objects.create_user(
            username="metrics_organizer",
            email="metrics_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        attendee = User.objects.create_user(
            username="metrics_attendee",
            email="metrics_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        staff = User.objects.create_user(
            username="metrics_staff",
            email="metrics_staff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        event = Event.objects.create(
            organizer=organizer,
            title="Metrics Event",
            slug="metrics-event",
            description="Event with sales and check-ins.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=3),
            ticket_price=Decimal("200.00"),
            ticket_quantity=50,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        succeeded_purchase = Purchase.objects.create(
            attendee=attendee,
            event=event,
            quantity=3,
            unit_price=event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        tickets = [
            Ticket.objects.create(
                purchase=succeeded_purchase,
                event=event,
                attendee=attendee,
            )
            for _ in range(3)
        ]
        CheckIn.objects.create(ticket=tickets[0], checked_in_by=staff)

        # Pending purchases must not be counted as sold tickets.
        Purchase.objects.create(
            attendee=attendee,
            event=event,
            quantity=10,
            unit_price=event.ticket_price,
            status=Purchase.Status.PENDING,
        )

        token = str(RefreshToken.for_user(organizer).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        response = self.client.get(reverse("events:event-mine"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(response.data["results"][0]["tickets_sold"], 3)
        self.assertEqual(response.data["results"][0]["checked_in_count"], 1)

    def test_organizer_can_list_own_event_tickets_and_attendees(self):
        organizer = User.objects.create_user(
            username="tkt_list_org",
            email="tkt_list_org@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        other_organizer = User.objects.create_user(
            username="tkt_list_other_org",
            email="tkt_list_other_org@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        attendee = User.objects.create_user(
            username="tkt_list_att",
            email="tkt_list_att@example.com",
            first_name="Abebe",
            last_name="Kebede",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        staff = User.objects.create_user(
            username="tkt_list_staff",
            email="tkt_list_staff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        own_event = Event.objects.create(
            organizer=organizer,
            title="Own Event",
            slug="own-event-tickets",
            description="Own event.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=3),
            ticket_price=Decimal("200.00"),
            ticket_quantity=50,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        other_event = Event.objects.create(
            organizer=other_organizer,
            title="Other Event",
            slug="other-event-tickets",
            description="Other event.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa",
            starts_at=now + timedelta(days=6),
            ends_at=now + timedelta(days=6, hours=3),
            ticket_price=Decimal("200.00"),
            ticket_quantity=50,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        own_purchase = Purchase.objects.create(
            attendee=attendee,
            event=own_event,
            quantity=1,
            unit_price=own_event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        own_ticket = Ticket.objects.create(
            purchase=own_purchase,
            event=own_event,
            attendee=attendee,
        )
        CheckIn.objects.create(ticket=own_ticket, checked_in_by=staff)

        other_purchase = Purchase.objects.create(
            attendee=attendee,
            event=other_event,
            quantity=1,
            unit_price=other_event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        Ticket.objects.create(
            purchase=other_purchase,
            event=other_event,
            attendee=attendee,
        )

        token = str(RefreshToken.for_user(organizer).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

        mine_resp = self.client.get(reverse("events:organizer-ticket-list"))
        self.assertEqual(mine_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mine_resp.data["results"]), 1)
        self.assertEqual(mine_resp.data["results"][0]["code"], str(own_ticket.code))
        self.assertEqual(
            mine_resp.data["results"][0]["attendee_username"],
            attendee.username,
        )
        self.assertEqual(mine_resp.data["results"][0]["attendee_email"], attendee.email)
        self.assertTrue(mine_resp.data["results"][0]["is_checked_in"])
        self.assertEqual(
            mine_resp.data["results"][0]["checked_in_by_username"],
            staff.username,
        )

        per_event_resp = self.client.get(
            reverse(
                "events:event-ticket-list",
                kwargs={"slug": own_event.slug},
            )
        )
        self.assertEqual(per_event_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(per_event_resp.data["results"]), 1)

        other_event_resp = self.client.get(
            reverse(
                "events:event-ticket-list",
                kwargs={"slug": other_event.slug},
            )
        )
        self.assertEqual(other_event_resp.status_code, status.HTTP_403_FORBIDDEN)

        attendee_token = str(RefreshToken.for_user(attendee).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {attendee_token}")
        self.assertEqual(
            self.client.get(reverse("events:organizer-ticket-list")).status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_organizer_can_cancel_own_event_only(self):
        organizer = User.objects.create_user(
            username="cancel_org",
            email="cancel_org@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        other_organizer = User.objects.create_user(
            username="cancel_other_org",
            email="cancel_other_org@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        now = timezone.now()
        own_event = Event.objects.create(
            organizer=organizer,
            title="Cancelable Event",
            slug="cancelable-event",
            description="Can be cancelled.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=3),
            ticket_price=Decimal("100.00"),
            ticket_quantity=20,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        other_event = Event.objects.create(
            organizer=other_organizer,
            title="Other Cancelable Event",
            slug="other-cancelable-event",
            description="Other event.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa",
            starts_at=now + timedelta(days=6),
            ends_at=now + timedelta(days=6, hours=3),
            ticket_price=Decimal("100.00"),
            ticket_quantity=20,
            status=Event.Status.DRAFT,
        )

        token = str(RefreshToken.for_user(organizer).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

        cancel_resp = self.client.post(
            reverse("events:event-cancel", kwargs={"slug": own_event.slug})
        )
        self.assertEqual(cancel_resp.status_code, status.HTTP_200_OK)
        own_event.refresh_from_db()
        self.assertEqual(own_event.status, Event.Status.CANCELLED)

        repeat_resp = self.client.post(
            reverse("events:event-cancel", kwargs={"slug": own_event.slug})
        )
        self.assertEqual(repeat_resp.status_code, status.HTTP_400_BAD_REQUEST)

        other_resp = self.client.post(
            reverse("events:event-cancel", kwargs={"slug": other_event.slug})
        )
        self.assertEqual(other_resp.status_code, status.HTTP_403_FORBIDDEN)


class EventDeleteAndAdminAPITests(APITestCase):
    def test_owner_and_admin_delete_event_and_block_with_purchases(self):
        organizer = User.objects.create_user(
            username="del_org",
            email="del_org@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        other_org = User.objects.create_user(
            username="del_other_org",
            email="del_other_org@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        admin = User.objects.create_user(
            username="del_admin",
            email="del_admin@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
            is_staff=True,
        )
        attendee = User.objects.create_user(
            username="del_attendee",
            email="del_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        now = timezone.now()
        empty_event = Event.objects.create(
            organizer=organizer,
            title="Empty Draft",
            slug="empty-draft",
            description="No purchases yet.",
            venue_name="Venue",
            venue_address="Address",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=2),
            ticket_price=Decimal("50.00"),
            ticket_quantity=10,
            status=Event.Status.DRAFT,
        )
        sold_event = Event.objects.create(
            organizer=organizer,
            title="Sold Event",
            slug="sold-event",
            description="Has purchase.",
            venue_name="Venue",
            venue_address="Address",
            starts_at=now + timedelta(days=6),
            ends_at=now + timedelta(days=6, hours=2),
            ticket_price=Decimal("50.00"),
            ticket_quantity=10,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        Purchase.objects.create(
            attendee=attendee,
            event=sold_event,
            quantity=1,
            unit_price=Decimal("50.00"),
        )

        # Non-owner organizer cannot delete
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(other_org).access_token}"
        )
        self.assertEqual(
            self.client.delete(
                reverse("events:event-detail", kwargs={"slug": empty_event.slug})
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # System Admin can delete empty event across organizers
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(admin).access_token}"
        )
        self.assertEqual(
            self.client.delete(
                reverse("events:event-detail", kwargs={"slug": empty_event.slug})
            ).status_code,
            status.HTTP_204_NO_CONTENT,
        )
        self.assertFalse(Event.objects.filter(pk=empty_event.pk).exists())

        # Event with purchases cannot be deleted, and the reason is readable
        blocked_resp = self.client.delete(
            reverse("events:event-detail", kwargs={"slug": sold_event.slug})
        )
        self.assertEqual(blocked_resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIsInstance(blocked_resp.data["detail"], str)
