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

from apps.checkins.models import CheckIn
from apps.events.models import Event

from .models import PaymentAttempt, Purchase, Ticket
from .services.payment_service import process_simulated_payment
from .services.purchase_service import create_purchase

User = get_user_model()


class TicketModelsTests(TestCase):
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
        now = timezone.now()
        self.event = Event.objects.create(
            organizer=self.organizer,
            title="Addis Tech Expo",
            slug="addis-tech-expo",
            description="Technology exhibition.",
            venue_name="Millennium Hall",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=10),
            ends_at=now + timedelta(days=10, hours=6),
            ticket_price=Decimal("250.50"),
            ticket_quantity=500,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )

    def _create_purchase(self, **overrides):
        data = {
            "attendee": self.attendee,
            "event": self.event,
            "quantity": 3,
            "unit_price": self.event.ticket_price,
        }
        data.update(overrides)
        return Purchase.objects.create(**data)

    def test_valid_purchase_calculates_total_on_server_and_defaults_to_pending(self):
        purchase = self._create_purchase(total_amount=Decimal("1.00"))

        self.assertEqual(purchase.status, Purchase.Status.PENDING)
        self.assertEqual(purchase.total_amount, Decimal("751.50"))

    def test_purchase_preserves_unit_price_when_event_price_changes(self):
        purchase = self._create_purchase()
        self.event.ticket_price = Decimal("999.00")
        self.event.save(update_fields=["ticket_price"])

        purchase.refresh_from_db()
        self.assertEqual(purchase.unit_price, Decimal("250.50"))
        self.assertEqual(purchase.total_amount, Decimal("751.50"))

    def test_purchase_recalculates_total_when_quantity_is_updated(self):
        purchase = self._create_purchase(quantity=2, unit_price=Decimal("125.25"))
        self.assertEqual(purchase.total_amount, Decimal("250.50"))

        purchase.quantity = 5
        purchase.save(update_fields=["quantity"])
        purchase.refresh_from_db()
        self.assertEqual(purchase.total_amount, Decimal("626.25"))

        purchase.quantity = 4
        purchase.save()
        purchase.refresh_from_db()
        self.assertEqual(purchase.total_amount, Decimal("501.00"))

    def test_stale_instance_status_update_does_not_overwrite_total_amount(self):
        purchase = self._create_purchase(quantity=2, unit_price=Decimal("100.00"))
        stale_purchase = Purchase.objects.get(pk=purchase.pk)

        purchase.quantity = 5
        purchase.save(update_fields=["quantity"])

        stale_purchase.status = Purchase.Status.SUCCEEDED
        stale_purchase.save(update_fields=["status"])

        purchase.refresh_from_db()
        self.assertEqual(purchase.status, Purchase.Status.SUCCEEDED)
        self.assertEqual(purchase.quantity, 5)
        self.assertEqual(purchase.total_amount, Decimal("500.00"))

    def test_empty_update_fields_does_not_insert_or_update_purchase(self):
        purchase = self._create_purchase(quantity=2)
        original_total = purchase.total_amount

        # An empty update must not persist changes to an existing instance.
        purchase.quantity = 5
        purchase.save(update_fields=[])

        purchase.refresh_from_db()
        self.assertEqual(purchase.quantity, 2)
        self.assertEqual(purchase.total_amount, original_total)

        # An empty update must not insert a new instance.
        new_purchase = Purchase(
            attendee=self.attendee,
            event=self.event,
            quantity=1,
            unit_price=Decimal("100.00"),
        )
        new_purchase.save(update_fields=[])

        self.assertIsNone(new_purchase.pk)
        self.assertEqual(Purchase.objects.count(), 1)

    def test_purchase_rejects_zero_quantity(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            self._create_purchase(quantity=0)

    def test_purchase_rejects_negative_unit_price(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            self._create_purchase(unit_price=Decimal("-1.00"))

    def test_purchase_rejects_negative_total_amount_constraint(self):
        purchase = self._create_purchase()
        with self.assertRaises(IntegrityError), transaction.atomic():
            Purchase.objects.filter(pk=purchase.pk).update(
                total_amount=Decimal("-0.01")
            )

    def test_payment_attempt_preserves_outcome_and_enforces_unique_reference(self):
        purchase = self._create_purchase()
        attempt1 = PaymentAttempt.objects.create(
            purchase=purchase,
            status=PaymentAttempt.Status.FAILED,
            transaction_reference="tx-001",
            completed_at=timezone.now(),
        )
        attempt2 = PaymentAttempt.objects.create(
            purchase=purchase,
            status=PaymentAttempt.Status.SUCCEEDED,
            transaction_reference="tx-002",
            completed_at=timezone.now(),
        )

        self.assertEqual(attempt1.provider, "simulated")
        self.assertEqual(purchase.payment_attempts.count(), 2)
        self.assertEqual(attempt1.status, PaymentAttempt.Status.FAILED)
        self.assertEqual(attempt2.status, PaymentAttempt.Status.SUCCEEDED)

        with self.assertRaises(IntegrityError), transaction.atomic():
            PaymentAttempt.objects.create(
                purchase=purchase,
                transaction_reference="tx-001",
            )

    def test_ticket_generates_unique_uuid_codes_and_protects_relationships(self):
        purchase = self._create_purchase(status=Purchase.Status.SUCCEEDED)
        ticket1 = Ticket.objects.create(
            purchase=purchase,
            event=self.event,
            attendee=self.attendee,
        )
        ticket2 = Ticket.objects.create(
            purchase=purchase,
            event=self.event,
            attendee=self.attendee,
        )

        self.assertIsInstance(ticket1.code, uuid.UUID)
        self.assertNotEqual(ticket1.code, ticket2.code)
        self.assertIsNotNone(ticket1.issued_at)

        with self.assertRaises(IntegrityError), transaction.atomic():
            Ticket.objects.create(
                purchase=purchase,
                event=self.event,
                attendee=self.attendee,
                code=ticket1.code,
            )

        with self.assertRaises(ProtectedError):
            purchase.delete()

    def test_ticket_validation_rejects_failed_or_pending_purchases(self):
        failed_purchase = self._create_purchase(status=Purchase.Status.FAILED)
        ticket = Ticket(
            purchase=failed_purchase,
            event=self.event,
            attendee=self.attendee,
        )

        with self.assertRaises(ValidationError) as ctx:
            ticket.full_clean()
        self.assertIn("purchase", ctx.exception.message_dict)

    def test_ticket_validation_rejects_mismatched_event(self):
        now = timezone.now()
        other_event = Event.objects.create(
            organizer=self.organizer,
            title="Other Event",
            slug="other-event",
            description="Another event.",
            venue_name="Skylight Hotel",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=12),
            ends_at=now + timedelta(days=12, hours=4),
            ticket_price=Decimal("100.00"),
            ticket_quantity=100,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        succeeded_purchase = self._create_purchase(status=Purchase.Status.SUCCEEDED)
        ticket = Ticket(
            purchase=succeeded_purchase,
            event=other_event,
            attendee=self.attendee,
        )

        with self.assertRaises(ValidationError) as ctx:
            ticket.full_clean()
        self.assertIn("event", ctx.exception.message_dict)

    def test_ticket_validation_rejects_mismatched_attendee(self):
        other_attendee = User.objects.create_user(
            username="other_attendee",
            email="other_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        succeeded_purchase = self._create_purchase(status=Purchase.Status.SUCCEEDED)
        ticket = Ticket(
            purchase=succeeded_purchase,
            event=self.event,
            attendee=other_attendee,
        )

        with self.assertRaises(ValidationError) as ctx:
            ticket.full_clean()
        self.assertIn("attendee", ctx.exception.message_dict)


class PurchaseServiceTests(TestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="svc_organizer",
            email="svc_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="svc_attendee",
            email="svc_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.door_staff = User.objects.create_user(
            username="svc_doorstaff",
            email="svc_doorstaff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        self.published_event = Event.objects.create(
            organizer=self.organizer,
            title="Published Concert",
            slug="published-concert",
            description="Live music concert.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=10),
            ends_at=now + timedelta(days=10, hours=4),
            ticket_price=Decimal("350.00"),
            ticket_quantity=5,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        self.draft_event = Event.objects.create(
            organizer=self.organizer,
            title="Draft Concert",
            slug="draft-concert",
            description="Upcoming concert.",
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
            title="Cancelled Concert",
            slug="cancelled-concert",
            description="Cancelled concert.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=14),
            ends_at=now + timedelta(days=14, hours=4),
            ticket_price=Decimal("200.00"),
            ticket_quantity=10,
            status=Event.Status.CANCELLED,
        )

    def _issue_tickets(self, event, count):
        succeeded_purchase = Purchase.objects.create(
            attendee=self.attendee,
            event=event,
            quantity=count,
            unit_price=event.ticket_price,
            status=Purchase.Status.SUCCEEDED,
        )
        for _ in range(count):
            Ticket.objects.create(
                purchase=succeeded_purchase,
                event=event,
                attendee=self.attendee,
            )

    def test_create_purchase_succeeds_with_server_price_and_no_tickets(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=2,
        )

        self.assertEqual(purchase.attendee, self.attendee)
        self.assertEqual(purchase.event, self.published_event)
        self.assertEqual(purchase.quantity, 2)
        self.assertEqual(purchase.unit_price, Decimal("350.00"))
        self.assertEqual(purchase.total_amount, Decimal("700.00"))
        self.assertEqual(purchase.status, Purchase.Status.PENDING)
        self.assertEqual(Ticket.objects.filter(purchase=purchase).count(), 0)

    def test_create_purchase_rejects_non_attendee_users(self):
        for user in (self.organizer, self.door_staff):
            with self.assertRaises(PermissionDenied):
                create_purchase(
                    attendee=user,
                    event_id=self.published_event.pk,
                    quantity=1,
                )

    def test_create_purchase_rejects_unpublished_event(self):
        with self.assertRaises(ValidationError):
            create_purchase(
                attendee=self.attendee,
                event_id=self.draft_event.pk,
                quantity=1,
            )

    def test_create_purchase_rejects_cancelled_event(self):
        with self.assertRaises(ValidationError):
            create_purchase(
                attendee=self.attendee,
                event_id=self.cancelled_event.pk,
                quantity=1,
            )

    def test_ended_event_cannot_be_purchased_or_paid(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        now = timezone.now()
        self.published_event.starts_at = now - timedelta(hours=5)
        self.published_event.ends_at = now - timedelta(hours=1)
        self.published_event.save(update_fields=["starts_at", "ends_at"])

        with self.assertRaises(ValidationError):
            create_purchase(
                attendee=self.attendee,
                event_id=self.published_event.pk,
                quantity=1,
            )
        with self.assertRaises(ValidationError):
            process_simulated_payment(
                attendee=self.attendee,
                purchase_id=purchase.pk,
            )
        self.assertFalse(Ticket.objects.filter(purchase=purchase).exists())

    def test_create_purchase_rejects_zero_negative_and_invalid_quantities(self):
        for bad_quantity in (0, -1, -5, True, "2"):
            with self.assertRaises(ValidationError):
                create_purchase(
                    attendee=self.attendee,
                    event_id=self.published_event.pk,
                    quantity=bad_quantity,
                )

    def test_create_purchase_rejects_exceeding_available_capacity(self):
        self._issue_tickets(self.published_event, 3)

        with self.assertRaises(ValidationError):
            create_purchase(
                attendee=self.attendee,
                event_id=self.published_event.pk,
                quantity=3,
            )

        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=2,
        )
        self.assertEqual(purchase.quantity, 2)

    def test_create_purchase_rejects_when_sold_out(self):
        self._issue_tickets(self.published_event, 5)

        with self.assertRaises(ValidationError):
            create_purchase(
                attendee=self.attendee,
                event_id=self.published_event.pk,
                quantity=1,
            )

    def test_pending_purchases_do_not_reserve_inventory(self):
        first = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=4,
        )
        second = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=4,
        )

        self.assertEqual(first.status, Purchase.Status.PENDING)
        self.assertEqual(second.status, Purchase.Status.PENDING)
        self.assertEqual(Ticket.objects.filter(event=self.published_event).count(), 0)

    def test_create_purchase_rejects_unauthenticated_user(self):
        with self.assertRaises(PermissionDenied):
            create_purchase(
                attendee=AnonymousUser(),
                event_id=self.published_event.pk,
                quantity=1,
            )

    def test_create_purchase_rejects_nonexistent_event(self):
        with self.assertRaises(ValidationError):
            create_purchase(
                attendee=self.attendee,
                event_id=999999,
                quantity=1,
            )

    def test_create_purchase_rejects_fractional_quantity(self):
        with self.assertRaises(ValidationError):
            create_purchase(
                attendee=self.attendee,
                event_id=self.published_event.pk,
                quantity=1.5,
            )


class PaymentServiceTests(TestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="pay_organizer",
            email="pay_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="pay_attendee",
            email="pay_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.other_attendee = User.objects.create_user(
            username="pay_other_attendee",
            email="pay_other_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.door_staff = User.objects.create_user(
            username="pay_doorstaff",
            email="pay_doorstaff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        self.event = Event.objects.create(
            organizer=self.organizer,
            title="Payment Test Event",
            slug="payment-test-event",
            description="Event for payment tests.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=10),
            ends_at=now + timedelta(days=10, hours=4),
            ticket_price=Decimal("400.00"),
            ticket_quantity=5,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )

    def test_simulated_payment_succeeds_and_issues_tickets_atomically(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=3,
        )

        attempt = process_simulated_payment(
            attendee=self.attendee,
            purchase_id=purchase.pk,
        )

        purchase.refresh_from_db()
        self.assertEqual(attempt.purchase, purchase)
        self.assertEqual(attempt.provider, "simulated")
        self.assertEqual(attempt.status, PaymentAttempt.Status.SUCCEEDED)
        self.assertIsNotNone(attempt.completed_at)
        self.assertTrue(attempt.transaction_reference.startswith("sim-"))

        self.assertEqual(purchase.status, Purchase.Status.SUCCEEDED)
        self.assertEqual(purchase.total_amount, Decimal("1200.00"))

        tickets = list(Ticket.objects.filter(purchase=purchase))
        self.assertEqual(len(tickets), 3)
        codes = {ticket.code for ticket in tickets}
        self.assertEqual(len(codes), 3)
        for ticket in tickets:
            self.assertEqual(ticket.event, self.event)
            self.assertEqual(ticket.attendee, self.attendee)
            self.assertIsNotNone(ticket.issued_at)

    def test_simulated_payment_failure_marks_purchase_failed_with_no_tickets(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=2,
        )

        attempt = process_simulated_payment(
            attendee=self.attendee,
            purchase_id=purchase.pk,
            outcome=PaymentAttempt.Status.FAILED,
            transaction_reference="sim-failed-001",
        )

        purchase.refresh_from_db()
        self.assertEqual(attempt.status, PaymentAttempt.Status.FAILED)
        self.assertEqual(attempt.transaction_reference, "sim-failed-001")
        self.assertIsNotNone(attempt.completed_at)
        self.assertEqual(purchase.status, Purchase.Status.FAILED)
        self.assertEqual(Ticket.objects.filter(purchase=purchase).count(), 0)

    def test_payment_rejects_non_attendee_and_unauthenticated_users(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=1,
        )

        for user in (AnonymousUser(), self.organizer, self.door_staff):
            with self.assertRaises(PermissionDenied):
                process_simulated_payment(
                    attendee=user,
                    purchase_id=purchase.pk,
                )

    def test_payment_rejects_another_attendees_purchase(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=1,
        )

        with self.assertRaises(PermissionDenied):
            process_simulated_payment(
                attendee=self.other_attendee,
                purchase_id=purchase.pk,
            )

    def test_payment_rejects_non_pending_or_missing_purchase(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=1,
        )
        process_simulated_payment(
            attendee=self.attendee,
            purchase_id=purchase.pk,
        )

        with self.assertRaises(ValidationError):
            process_simulated_payment(
                attendee=self.attendee,
                purchase_id=purchase.pk,
            )

        with self.assertRaises(ValidationError):
            process_simulated_payment(
                attendee=self.attendee,
                purchase_id=999999,
            )

    def test_payment_rejects_invalid_outcome_and_duplicate_reference(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=1,
        )
        process_simulated_payment(
            attendee=self.attendee,
            purchase_id=purchase.pk,
            transaction_reference="dup-ref-1",
        )

        second_purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=1,
        )
        with self.assertRaises(ValidationError):
            process_simulated_payment(
                attendee=self.attendee,
                purchase_id=second_purchase.pk,
                outcome="pending",
            )

        with self.assertRaises(ValidationError):
            process_simulated_payment(
                attendee=self.attendee,
                purchase_id=second_purchase.pk,
                transaction_reference="dup-ref-1",
            )

    def test_payment_enforces_capacity_when_multiple_pending_purchases_exist(self):
        first = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=4,
        )
        second = create_purchase(
            attendee=self.other_attendee,
            event_id=self.event.pk,
            quantity=4,
        )

        process_simulated_payment(
            attendee=self.attendee,
            purchase_id=first.pk,
        )

        with self.assertRaises(ValidationError):
            process_simulated_payment(
                attendee=self.other_attendee,
                purchase_id=second.pk,
            )

        second.refresh_from_db()
        self.assertEqual(second.status, Purchase.Status.PENDING)
        self.assertEqual(Ticket.objects.filter(event=self.event).count(), 4)
        self.assertEqual(Ticket.objects.filter(purchase=second).count(), 0)
        self.assertEqual(second.payment_attempts.count(), 0)

    def test_payment_rejects_if_event_becomes_cancelled(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=1,
        )
        self.event.status = Event.Status.CANCELLED
        self.event.save(update_fields=["status"])

        with self.assertRaises(ValidationError):
            process_simulated_payment(
                attendee=self.attendee,
                purchase_id=purchase.pk,
            )

        purchase.refresh_from_db()
        self.assertEqual(purchase.status, Purchase.Status.PENDING)
        self.assertEqual(Ticket.objects.filter(purchase=purchase).count(), 0)

    def test_payment_rolls_back_if_ticket_issuance_fails(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.event.pk,
            quantity=2,
        )

        with patch(
            "apps.tickets.services.payment_service.Ticket.objects.bulk_create",
            side_effect=RuntimeError("Simulated issuance failure"),
        ):
            with self.assertRaises(RuntimeError):
                process_simulated_payment(
                    attendee=self.attendee,
                    purchase_id=purchase.pk,
                )

        purchase.refresh_from_db()
        self.assertEqual(purchase.status, Purchase.Status.PENDING)
        self.assertEqual(PaymentAttempt.objects.filter(purchase=purchase).count(), 0)
        self.assertEqual(Ticket.objects.filter(purchase=purchase).count(), 0)


class PaymentConcurrencyTests(TransactionTestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="conc_organizer",
            email="conc_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee1 = User.objects.create_user(
            username="conc_attendee1",
            email="conc_attendee1@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.attendee2 = User.objects.create_user(
            username="conc_attendee2",
            email="conc_attendee2@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        now = timezone.now()
        self.event = Event.objects.create(
            organizer=self.organizer,
            title="Concurrent Payment Event",
            slug="concurrent-payment-event",
            description="Event for concurrency test.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=10),
            ends_at=now + timedelta(days=10, hours=4),
            ticket_price=Decimal("300.00"),
            ticket_quantity=5,
            status=Event.Status.PUBLISHED,
            published_at=now,
        )
        self.purchase1 = create_purchase(
            attendee=self.attendee1,
            event_id=self.event.pk,
            quantity=4,
        )
        self.purchase2 = create_purchase(
            attendee=self.attendee2,
            event_id=self.event.pk,
            quantity=4,
        )

    def test_concurrent_payments_for_remaining_inventory_serialize_correctly(self):
        barrier = threading.Barrier(2)
        successes = []
        validation_errors = []
        unexpected_errors = []
        lock = threading.Lock()

        def worker(attendee, purchase_id):
            try:
                barrier.wait(timeout=5)
                attempt = process_simulated_payment(
                    attendee=attendee,
                    purchase_id=purchase_id,
                )
                with lock:
                    successes.append(attempt.pk)
            except ValidationError as exc:
                with lock:
                    validation_errors.append(exc)
            except Exception as exc:  # pragma: no cover - diagnostic safety
                with lock:
                    unexpected_errors.append(exc)
            finally:
                connection.close()

        t1 = threading.Thread(
            target=worker,
            args=(self.attendee1, self.purchase1.pk),
        )
        t2 = threading.Thread(
            target=worker,
            args=(self.attendee2, self.purchase2.pk),
        )
        t1.start()
        t2.start()
        t1.join(timeout=10)
        t2.join(timeout=10)
        self.assertFalse(t1.is_alive(), "First payment thread did not finish.")
        self.assertFalse(t2.is_alive(), "Second payment thread did not finish.")

        self.assertEqual(unexpected_errors, [])
        self.assertEqual(len(successes), 1)
        self.assertEqual(len(validation_errors), 1)
        self.assertEqual(Ticket.objects.filter(event=self.event).count(), 4)
        self.assertEqual(
            Purchase.objects.filter(status=Purchase.Status.SUCCEEDED).count(),
            1,
        )
        self.assertEqual(
            Purchase.objects.filter(status=Purchase.Status.PENDING).count(),
            1,
        )
        self.assertEqual(PaymentAttempt.objects.count(), 1)


class TicketAPITests(APITestCase):
    def setUp(self):
        self.organizer = User.objects.create_user(
            username="api_tkt_organizer",
            email="api_tkt_organizer@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
        )
        self.attendee = User.objects.create_user(
            username="api_tkt_attendee",
            email="api_tkt_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.other_attendee = User.objects.create_user(
            username="api_tkt_other_attendee",
            email="api_tkt_other_attendee@example.com",
            password="StrongPassword123!",
            role=User.Role.ATTENDEE,
        )
        self.door_staff = User.objects.create_user(
            username="api_tkt_doorstaff",
            email="api_tkt_doorstaff@example.com",
            password="StrongPassword123!",
            role=User.Role.DOOR_STAFF,
        )
        now = timezone.now()
        self.published_event = Event.objects.create(
            organizer=self.organizer,
            title="Ticket API Concert",
            slug="ticket-api-concert",
            description="Concert for API tests.",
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
            title="Draft API Concert",
            slug="draft-api-concert",
            description="Draft event.",
            venue_name="Addis Arena",
            venue_address="Addis Ababa, Ethiopia",
            starts_at=now + timedelta(days=12),
            ends_at=now + timedelta(days=12, hours=4),
            ticket_price=Decimal("200.00"),
            ticket_quantity=10,
            status=Event.Status.DRAFT,
        )
        self.purchase_url = reverse("tickets:purchase-create")
        self.my_tickets_url = reverse("tickets:ticket-mine")

    def _authenticate(self, user):
        if user is None:
            self.client.credentials()
            return
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_anonymous_requests_are_rejected(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        pay_url = reverse(
            "tickets:purchase-pay",
            kwargs={"purchase_id": purchase.pk},
        )

        self.assertEqual(
            self.client.post(
                self.purchase_url,
                data={"event_id": self.published_event.pk, "quantity": 1},
                format="json",
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            self.client.post(
                pay_url,
                data={"outcome": "succeeded"},
                format="json",
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            self.client.get(self.my_tickets_url).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_organizer_and_door_staff_are_restricted(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        pay_url = reverse(
            "tickets:purchase-pay",
            kwargs={"purchase_id": purchase.pk},
        )

        for user in (self.organizer, self.door_staff):
            self._authenticate(user)
            self.assertEqual(
                self.client.post(
                    self.purchase_url,
                    data={"event_id": self.published_event.pk, "quantity": 1},
                    format="json",
                ).status_code,
                status.HTTP_403_FORBIDDEN,
            )
            self.assertEqual(
                self.client.post(
                    pay_url,
                    data={"outcome": "succeeded"},
                    format="json",
                ).status_code,
                status.HTTP_403_FORBIDDEN,
            )
            self.assertEqual(
                self.client.get(self.my_tickets_url).status_code,
                status.HTTP_403_FORBIDDEN,
            )

    def test_attendee_can_create_purchase_ignoring_protected_fields(self):
        self._authenticate(self.attendee)
        response = self.client.post(
            self.purchase_url,
            data={
                "event_id": self.published_event.pk,
                "quantity": 2,
                "attendee": self.other_attendee.pk,
                "unit_price": "1.00",
                "total_amount": "2.00",
                "status": Purchase.Status.SUCCEEDED,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["quantity"], 2)
        self.assertEqual(Decimal(response.data["unit_price"]), Decimal("300.00"))
        self.assertEqual(Decimal(response.data["total_amount"]), Decimal("600.00"))
        self.assertEqual(response.data["status"], Purchase.Status.PENDING)
        self.assertEqual(response.data["event"]["slug"], self.published_event.slug)
        self.assertIn("created_at", response.data)
        self.assertIn("updated_at", response.data)

        created = Purchase.objects.get(pk=response.data["id"])
        self.assertEqual(created.attendee, self.attendee)

    def test_purchase_rejects_invalid_event_and_quantity(self):
        self._authenticate(self.attendee)

        bad_cases = [
            {"event_id": 999999, "quantity": 1},
            {"event_id": self.draft_event.pk, "quantity": 1},
            {"event_id": self.published_event.pk, "quantity": 0},
            {"event_id": self.published_event.pk, "quantity": -2},
            {"event_id": self.published_event.pk, "quantity": 11},
        ]
        for payload in bad_cases:
            resp = self.client.post(
                self.purchase_url,
                data=payload,
                format="json",
            )
            self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_attendee_can_complete_simulated_payment_and_receive_tickets(self):
        self._authenticate(self.attendee)
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=2,
        )
        pay_url = reverse(
            "tickets:purchase-pay",
            kwargs={"purchase_id": purchase.pk},
        )

        response = self.client.post(
            pay_url,
            data={"outcome": "succeeded", "provider": "stripe"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["purchase_id"], purchase.pk)
        self.assertEqual(
            response.data["purchase_status"],
            Purchase.Status.SUCCEEDED,
        )
        self.assertEqual(response.data["status"], PaymentAttempt.Status.SUCCEEDED)
        self.assertEqual(response.data["provider"], "simulated")
        self.assertEqual(Ticket.objects.filter(purchase=purchase).count(), 2)

    def test_attendee_can_submit_failed_simulated_payment(self):
        self._authenticate(self.attendee)
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=2,
        )
        pay_url = reverse(
            "tickets:purchase-pay",
            kwargs={"purchase_id": purchase.pk},
        )

        response = self.client.post(
            pay_url,
            data={"outcome": "failed"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["purchase_status"],
            Purchase.Status.FAILED,
        )
        self.assertEqual(response.data["status"], PaymentAttempt.Status.FAILED)
        self.assertEqual(Ticket.objects.filter(purchase=purchase).count(), 0)

    def test_payment_requires_explicit_valid_outcome(self):
        self._authenticate(self.attendee)
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        pay_url = reverse(
            "tickets:purchase-pay",
            kwargs={"purchase_id": purchase.pk},
        )

        for payload in ({}, {"provider": "simulated"}, {"outcome": "pending"}):
            response = self.client.post(
                pay_url,
                data=payload,
                format="json",
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertIn("outcome", response.data)

    def test_payment_on_another_attendees_or_nonexistent_purchase_returns_404(
        self,
    ):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        other_pay_url = reverse(
            "tickets:purchase-pay",
            kwargs={"purchase_id": purchase.pk},
        )
        missing_pay_url = reverse(
            "tickets:purchase-pay",
            kwargs={"purchase_id": 999999},
        )

        self._authenticate(self.other_attendee)
        other_resp = self.client.post(
            other_pay_url,
            data={"outcome": "succeeded"},
            format="json",
        )
        missing_resp = self.client.post(
            missing_pay_url,
            data={"outcome": "succeeded"},
            format="json",
        )

        self.assertEqual(other_resp.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(missing_resp.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(other_resp.data, missing_resp.data)

    def test_payment_of_already_completed_purchase_is_rejected(self):
        purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        process_simulated_payment(
            attendee=self.attendee,
            purchase_id=purchase.pk,
        )

        self._authenticate(self.attendee)
        pay_url = reverse(
            "tickets:purchase-pay",
            kwargs={"purchase_id": purchase.pk},
        )
        response = self.client.post(
            pay_url,
            data={"outcome": "succeeded"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_my_tickets_returns_only_own_tickets_with_qr_and_event_data(self):
        own_purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=2,
        )
        process_simulated_payment(
            attendee=self.attendee,
            purchase_id=own_purchase.pk,
        )
        other_purchase = create_purchase(
            attendee=self.other_attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        process_simulated_payment(
            attendee=self.other_attendee,
            purchase_id=other_purchase.pk,
        )

        checked_in_ticket = Ticket.objects.filter(purchase=own_purchase).first()
        CheckIn.objects.create(
            ticket=checked_in_ticket,
            checked_in_by=self.door_staff,
        )

        self._authenticate(self.attendee)
        response = self.client.get(self.my_tickets_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 2)

        returned_codes = {item["code"] for item in response.data["results"]}
        expected_codes = {
            str(t.code) for t in Ticket.objects.filter(attendee=self.attendee)
        }
        self.assertEqual(returned_codes, expected_codes)

        by_code = {item["code"]: item for item in response.data["results"]}
        first_item = by_code[str(checked_in_ticket.code)]
        self.assertEqual(uuid.UUID(first_item["code"]), checked_in_ticket.code)
        self.assertEqual(first_item["event_title"], self.published_event.title)
        self.assertEqual(first_item["event_slug"], self.published_event.slug)
        self.assertEqual(first_item["venue_name"], self.published_event.venue_name)
        self.assertEqual(
            first_item["venue_address"],
            self.published_event.venue_address,
        )
        self.assertIn("starts_at", first_item)
        self.assertIn("ends_at", first_item)
        self.assertIn("issued_at", first_item)
        self.assertTrue(first_item["is_checked_in"])
        self.assertIsNotNone(first_item["checked_in_at"])

        other_own = [
            item
            for item in response.data["results"]
            if item["code"] != str(checked_in_ticket.code)
        ][0]
        self.assertFalse(other_own["is_checked_in"])
        self.assertIsNone(other_own["checked_in_at"])

    def test_system_admin_can_list_and_delete_pending_purchases_and_unchecked_tickets(
        self,
    ):
        admin = User.objects.create_user(
            username="ticket_admin",
            email="ticket_admin@example.com",
            password="StrongPassword123!",
            role=User.Role.ORGANIZER,
            is_staff=True,
        )
        pending_purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        paid_purchase = create_purchase(
            attendee=self.attendee,
            event_id=self.published_event.pk,
            quantity=1,
        )
        process_simulated_payment(
            attendee=self.attendee,
            purchase_id=paid_purchase.pk,
            outcome=PaymentAttempt.Status.SUCCEEDED,
        )
        ticket = Ticket.objects.get(purchase=paid_purchase)

        # Non-admin organizer is forbidden
        self._authenticate(self.organizer)
        self.assertEqual(
            self.client.get(reverse("tickets:admin-purchase-list")).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin can list all purchases
        self._authenticate(admin)
        list_resp = self.client.get(reverse("tickets:admin-purchase-list"))
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_resp.data["results"]), 2)

        # Admin cannot delete succeeded purchase, can delete pending purchase
        self.assertEqual(
            self.client.delete(
                reverse(
                    "tickets:admin-purchase-detail",
                    kwargs={"pk": paid_purchase.pk},
                )
            ).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            self.client.delete(
                reverse(
                    "tickets:admin-purchase-detail",
                    kwargs={"pk": pending_purchase.pk},
                )
            ).status_code,
            status.HTTP_204_NO_CONTENT,
        )

        # Admin can delete unchecked ticket
        self.assertEqual(
            self.client.delete(
                reverse(
                    "tickets:admin-ticket-detail",
                    kwargs={"pk": ticket.pk},
                )
            ).status_code,
            status.HTTP_204_NO_CONTENT,
        )
