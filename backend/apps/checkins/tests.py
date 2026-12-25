import threading
import uuid
from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import IntegrityError, connection, transaction
from django.db.models import ProtectedError
from django.test import TestCase, TransactionTestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.events.models import Event
from apps.tickets.models import Purchase, Ticket

from .models import CheckIn
from .services.checkin_service import (
    TicketAlreadyCheckedInError,
    TicketNotFoundError,
    check_in_ticket,
)

User = get_user_model()


class CheckInModelTests(TestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="organizer",
            email="organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="attendee",
            email="attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.door_staff = User.objects.create_user(
            username="doorstaff",
            email="doorstaff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        self.event = Event.objects.create(
            organizer=self.organizer,
            title="CheckIn Summit",
            slug="checkin-summit",
            description="Summit event.",
            venue_name="Skylight Hotel",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=4),
            ticket_price=Decimal("100.00"),
            ticket_quantity=100,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        self.purchase = Purchase.objects.create(
            attendee=self.attendee,
            event=self.event,
            quantity=1,
            unit_price=self.event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        self.ticket = Ticket.objects.create(
            purchase=self.purchase,
            event=self.event,
            attendee=self.attendee,
        )

    def test_valid_checkin_creation(self):
        checkin = CheckIn.objects.create(
            ticket=self.ticket,
            checked_in_by=self.door_staff,
        )

        self.assertEqual(checkin.ticket, self.ticket)
        self.assertEqual(checkin.checked_in_by, self.door_staff)
        self.assertEqual(self.ticket.checkin, checkin)
        self.assertIsNotNone(checkin.checked_in_at)

    def test_ticket_can_have_at_most_one_checkin(self):
        CheckIn.objects.create(
            ticket=self.ticket,
            checked_in_by=self.door_staff,
        )

        with self.assertRaises(IntegrityError), transaction.atomic():
            CheckIn.objects.create(
                ticket=self.ticket,
                checked_in_by=self.door_staff,
            )

    def test_checkin_protects_ticket_and_staff_from_deletion(self):
        CheckIn.objects.create(
            ticket=self.ticket,
            checked_in_by=self.door_staff,
        )

        with self.assertRaises(ProtectedError):
            self.ticket.delete()

        with self.assertRaises(ProtectedError):
            self.door_staff.delete()


class CheckInServiceTests(TestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="svc_ci_organizer",
            email="svc_ci_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="svc_ci_attendee",
            email="svc_ci_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.door_staff = User.objects.create_user(
            username="svc_ci_doorstaff",
            email="svc_ci_doorstaff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        self.event = Event.objects.create(
            organizer=self.organizer,
            title="Service CheckIn Summit",
            slug="service-checkin-summit",
            description="Summit event.",
            venue_name="Skylight Hotel",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=4),
            ticket_price=Decimal("100.00"),
            ticket_quantity=100,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        self.event.door_staff.add(self.door_staff)
        self.purchase = Purchase.objects.create(
            attendee=self.attendee,
            event=self.event,
            quantity=1,
            unit_price=self.event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        self.ticket = Ticket.objects.create(
            purchase=self.purchase,
            event=self.event,
            attendee=self.attendee,
        )

    def test_door_staff_can_check_in_ticket(self):
        checkin = check_in_ticket(
            staff=self.door_staff,
            ticket_code=self.ticket.code,
            event_id=self.event.pk,
        )

        self.assertEqual(checkin.ticket, self.ticket)
        self.assertEqual(checkin.checked_in_by, self.door_staff)
        self.assertIsNotNone(checkin.checked_in_at)

    def test_non_door_staff_rejected_with_permission_denied(self):
        for user in (AnonymousUser(), self.attendee, self.organizer):
            with self.assertRaises(PermissionDenied):
                check_in_ticket(
                    staff=user,
                    ticket_code=self.ticket.code,
                    event_id=self.event.pk,
                )

    def test_invalid_uuid_rejected(self):
        with self.assertRaises(ValidationError):
            check_in_ticket(
                staff=self.door_staff,
                ticket_code="not-a-uuid",
                event_id=self.event.pk,
            )

    def test_nonexistent_ticket_raises_not_found(self):
        with self.assertRaises(TicketNotFoundError):
            check_in_ticket(
                staff=self.door_staff,
                ticket_code=uuid.uuid4(),
                event_id=self.event.pk,
            )

    def test_already_checked_in_ticket_raises_error(self):
        check_in_ticket(
            staff=self.door_staff,
            ticket_code=self.ticket.code,
            event_id=self.event.pk,
        )

        with self.assertRaises(TicketAlreadyCheckedInError):
            check_in_ticket(
                staff=self.door_staff,
                ticket_code=self.ticket.code,
                event_id=self.event.pk,
            )

    def test_unrelated_integrity_error_propagates_and_rolls_back(self):
        with patch(
            "apps.checkins.services.checkin_service.CheckIn.objects.create",
            side_effect=IntegrityError("Simulated unrelated DB integrity error"),
        ):
            with self.assertRaises(IntegrityError):
                check_in_ticket(
                    staff=self.door_staff,
                    ticket_code=self.ticket.code,
                    event_id=self.event.pk,
                )

        self.assertEqual(CheckIn.objects.filter(ticket=self.ticket).count(), 0)


class CheckInAPITests(APITestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="api_ci_organizer",
            email="api_ci_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="api_ci_attendee",
            email="api_ci_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.door_staff = User.objects.create_user(
            username="api_ci_doorstaff",
            email="api_ci_doorstaff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        self.event = Event.objects.create(
            organizer=self.organizer,
            title="API CheckIn Summit",
            slug="api-checkin-summit",
            description="Summit event.",
            venue_name="Skylight Hotel",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=4),
            ticket_price=Decimal("100.00"),
            ticket_quantity=100,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        self.event.door_staff.add(self.door_staff)
        self.purchase = Purchase.objects.create(
            attendee=self.attendee,
            event=self.event,
            quantity=1,
            unit_price=self.event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        self.ticket = Ticket.objects.create(
            purchase=self.purchase,
            event=self.event,
            attendee=self.attendee,
        )
        self.url = reverse("checkins:checkin-create")

    def _authenticate(self, user):
        if user is None:
            self.client.credentials()
            return
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def _payload(self, ticket_code):
        return {"ticket_code": str(ticket_code), "event_id": self.event.pk}

    def test_anonymous_request_is_rejected(self):
        response = self.client.post(
            self.url,
            data=self._payload(self.ticket.code),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_attendee_is_denied(self):
        self._authenticate(self.attendee)
        response = self.client.post(
            self.url,
            data=self._payload(self.ticket.code),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_organizer_is_denied(self):
        self._authenticate(self.organizer)
        response = self.client.post(
            self.url,
            data=self._payload(self.ticket.code),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_door_staff_can_check_in_ticket(self):
        self._authenticate(self.door_staff)
        response = self.client.post(
            self.url,
            data={
                **self._payload(self.ticket.code),
                "checked_in_by": self.attendee.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["decision"], "admitted")
        self.assertEqual(response.data["ticket_code"], str(self.ticket.code))
        self.assertEqual(response.data["event"]["slug"], self.event.slug)
        self.assertIn("checked_in_at", response.data)
        self.assertIn("message", response.data)

        checkin = CheckIn.objects.get(ticket=self.ticket)
        self.assertEqual(checkin.checked_in_by, self.door_staff)

    def test_missing_or_malformed_uuid_returns_400(self):
        self._authenticate(self.door_staff)

        missing_resp = self.client.post(self.url, data={}, format="json")
        self.assertEqual(missing_resp.status_code, status.HTTP_400_BAD_REQUEST)

        malformed_resp = self.client.post(
            self.url,
            data=self._payload("invalid-uuid"),
            format="json",
        )
        self.assertEqual(malformed_resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_nonexistent_ticket_returns_404_refused(self):
        self._authenticate(self.door_staff)
        response = self.client.post(
            self.url,
            data=self._payload(uuid.uuid4()),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data["decision"], "refused")
        self.assertIn("reason", response.data)

    def test_already_checked_in_ticket_returns_409_refused(self):
        self._authenticate(self.door_staff)
        first_resp = self.client.post(
            self.url,
            data=self._payload(self.ticket.code),
            format="json",
        )
        self.assertEqual(first_resp.status_code, status.HTTP_200_OK)

        second_resp = self.client.post(
            self.url,
            data=self._payload(self.ticket.code),
            format="json",
        )
        self.assertEqual(second_resp.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(second_resp.data["decision"], "refused")
        self.assertIn("reason", second_resp.data)


    def _assert_refused_without_checkin(self, payload, reason_fragment):
        self._authenticate(self.door_staff)
        response = self.client.post(self.url, data=payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(response.data["decision"], "refused")
        self.assertEqual(response.data["code"], "not_valid")
        self.assertIn(reason_fragment, response.data["reason"])
        self.assertFalse(CheckIn.objects.filter(ticket=self.ticket).exists())

    def test_unassigned_door_staff_cannot_check_in_or_probe_codes(self):
        self.event.door_staff.remove(self.door_staff)
        self._authenticate(self.door_staff)

        for code in (self.ticket.code, uuid.uuid4()):
            response = self.client.post(
                self.url, data=self._payload(code), format="json"
            )
            self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
            self.assertIn("not assigned", response.data["detail"])

        self.assertFalse(CheckIn.objects.exists())

    def test_ticket_for_another_event_is_refused_and_not_used_up(self):
        other_event = Event.objects.create(
            organizer=self.organizer,
            title="Other Door",
            slug="other-door",
            description="Another event worked by the same staff.",
            venue_name="Skylight Hotel",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=self.event.starts_at,
            ends_at=self.event.ends_at,
            ticket_price=Decimal("100.00"),
            ticket_quantity=10,
            status=Event.Status.PUBLISHED,
        )
        other_event.door_staff.add(self.door_staff)
        payload = {
            "ticket_code": str(self.ticket.code),
            "event_id": other_event.pk,
        }
        self._assert_refused_without_checkin(payload, self.event.title)

        response = self.client.post(
            self.url,
            data=self._payload(self.ticket.code),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_ticket_for_cancelled_event_is_refused(self):
        self.event.status = Event.Status.CANCELLED
        self.event.save(update_fields=["status"])
        self._assert_refused_without_checkin(
            self._payload(self.ticket.code), "cancelled"
        )

    def test_ticket_for_ended_event_is_refused(self):
        now = timezone.now()
        self.event.starts_at = now - timedelta(hours=5)
        self.event.ends_at = now - timedelta(hours=1)
        self.event.save(update_fields=["starts_at", "ends_at"])
        self._assert_refused_without_checkin(
            self._payload(self.ticket.code), "ended"
        )

    def test_event_is_required(self):
        self._authenticate(self.door_staff)
        response = self.client.post(
            self.url,
            data={"ticket_code": str(self.ticket.code)},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("event_id", response.data)


class CheckInConcurrencyTests(TransactionTestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="conc_ci_organizer",
            email="conc_ci_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="conc_ci_attendee",
            email="conc_ci_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.staff1 = User.objects.create_user(
            username="conc_ci_staff1",
            email="conc_ci_staff1@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        self.staff2 = User.objects.create_user(
            username="conc_ci_staff2",
            email="conc_ci_staff2@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        self.event = Event.objects.create(
            organizer=self.organizer,
            title="Concurrent CheckIn Event",
            slug="concurrent-checkin-event",
            description="Concurrency test event.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=5),
            ends_at=now + timedelta(days=5, hours=4),
            ticket_price=Decimal("100.00"),
            ticket_quantity=10,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        self.event.door_staff.add(self.staff1, self.staff2)
        self.purchase = Purchase.objects.create(
            attendee=self.attendee,
            event=self.event,
            quantity=1,
            unit_price=self.event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        self.ticket = Ticket.objects.create(
            purchase=self.purchase,
            event=self.event,
            attendee=self.attendee,
        )

    def test_simultaneous_scans_admit_only_once(self):
        barrier = threading.Barrier(2)
        admitted = []
        refused = []
        unexpected_errors = []
        pids = []
        lock = threading.Lock()

        def worker(staff):
            try:
                with connection.cursor() as cursor:
                    cursor.execute("SELECT pg_backend_pid()")
                    pid = cursor.fetchone()[0]
                with lock:
                    pids.append(pid)

                barrier.wait(timeout=5)
                checkin = check_in_ticket(
                    staff=staff,
                    ticket_code=self.ticket.code,
                    event_id=self.event.pk,
                )
                with lock:
                    admitted.append(checkin.pk)
            except TicketAlreadyCheckedInError as exc:
                with lock:
                    refused.append(exc)
            except Exception as exc:  # pragma: no cover - diagnostic safety
                with lock:
                    unexpected_errors.append(exc)
            finally:
                connection.close()

        t1 = threading.Thread(target=worker, args=(self.staff1,))
        t2 = threading.Thread(target=worker, args=(self.staff2,))
        t1.start()
        t2.start()
        t1.join(timeout=10)
        t2.join(timeout=10)
        self.assertFalse(t1.is_alive(), "First check-in thread did not finish.")
        self.assertFalse(t2.is_alive(), "Second check-in thread did not finish.")

        self.assertEqual(unexpected_errors, [])
        self.assertEqual(len(pids), 2)
        self.assertEqual(
            len(set(pids)),
            2,
            "Workers must use separate PostgreSQL backend connections.",
        )
        self.assertEqual(len(admitted), 1)
        self.assertEqual(len(refused), 1)
        self.assertEqual(CheckIn.objects.filter(ticket=self.ticket).count(), 1)


class CheckInAdminAPITests(APITestCase):
    def test_system_admin_can_list_and_revoke_checkins(self):
        organizer = User.objects.create_user(
            username="ci_admin_org",
            email="ci_admin_org@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        admin = User.objects.create_user(
            username="ci_admin",
            email="ci_admin@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
            is_staff=True,
        )
        attendee = User.objects.create_user(
            username="ci_admin_att",
            email="ci_admin_att@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        staff = User.objects.create_user(
            username="ci_admin_staff",
            email="ci_admin_staff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        event = Event.objects.create(
            organizer=organizer,
            title="CheckIn Admin Event",
            slug="checkin-admin-event",
            description="CheckIn admin test.",
            venue_name="Venue",
            venue_address="Address",
            starts_at=now + timedelta(days=2),
            ends_at=now + timedelta(days=2, hours=2),
            ticket_price=Decimal("50.00"),
            ticket_quantity=10,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        purchase = Purchase.objects.create(
            attendee=attendee,
            event=event,
            quantity=1,
            unit_price=Decimal("50.00"),
            status=Purchase.Status.SUCCEEDED,
        )
        ticket = Ticket.objects.create(
            purchase=purchase,
            event=event,
            attendee=attendee,
        )
        checkin = CheckIn.objects.create(ticket=ticket, checked_in_by=staff)

        # Non-admin organizer forbidden
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(organizer).access_token}"
        )
        self.assertEqual(
            self.client.get(reverse("checkins:checkin-create")).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin can list and revoke check-in
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(admin).access_token}"
        )
        list_resp = self.client.get(reverse("checkins:checkin-create"))
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_resp.data["results"]), 1)

        del_resp = self.client.delete(
            reverse("checkins:checkin-detail", kwargs={"pk": checkin.pk})
        )
        self.assertEqual(del_resp.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(CheckIn.objects.filter(pk=checkin.pk).exists())
