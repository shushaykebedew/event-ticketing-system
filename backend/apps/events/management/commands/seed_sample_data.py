from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.files import File
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.checkins.services.checkin_service import check_in_ticket
from apps.events.models import Event
from apps.tickets.models import Purchase
from apps.tickets.services.payment_service import process_simulated_payment
from apps.tickets.services.purchase_service import create_purchase

User = get_user_model()

# One photo per sample event, named after its slug.
SEED_IMAGES = Path(__file__).resolve().parents[2] / "seed_images"

DEMO_USERS = (
    {
        "username": "demo_organizer",
        "email": "organizer.demo@ets.local",
        "first_name": "Selam",
        "last_name": "Tesfaye",
        "role": User.Role.ORGANIZER,
    },
    {
        "username": "demo_attendee",
        "email": "attendee.demo@ets.local",
        "first_name": "Dawit",
        "last_name": "Bekele",
        "role": User.Role.ATTENDEE,
    },
    {
        "username": "demo_door_staff",
        "email": "doorstaff.demo@ets.local",
        "first_name": "Hanna",
        "last_name": "Girma",
        "role": User.Role.DOOR_STAFF,
    },
    {
        "username": "demo_admin",
        "email": "admin.demo@ets.local",
        "first_name": "System",
        "last_name": "Admin",
        "role": User.Role.ORGANIZER,
        "is_staff": True,
        "is_superuser": True,
    },
)


def _sample_events(today):
    return (
        {
            "title": "Addis Acoustic & Jazz Evening",
            "slug": "addis-acoustic-jazz-evening",
            "description": (
                "An intimate live performance blending Ethio-jazz ensembles "
                "with contemporary acoustic arrangements inside Millennium Hall."
            ),
            "venue_name": "Millennium Hall",
            "venue_address": "Bole Road, Addis Ababa, Ethiopia",
            "starts_at": today + timedelta(days=7, hours=19),
            "ends_at": today + timedelta(days=7, hours=22),
            "ticket_price": Decimal("650.00"),
            "currency": "ETB",
            "ticket_quantity": 250,
            "status": Event.Status.PUBLISHED,
            "published_at": today - timedelta(days=2),
        },
        {
            "title": "East Africa Product & Systems Summit",
            "slug": "east-africa-product-systems-summit",
            "description": (
                "A full-day engineering and product design conference covering "
                "distributed systems, resilient payments, and civic tech."
            ),
            "venue_name": "Skylight Convention Center",
            "venue_address": "Bole International Airport Area, Addis Ababa",
            "starts_at": today + timedelta(days=14, hours=9),
            "ends_at": today + timedelta(days=14, hours=17),
            "ticket_price": Decimal("1200.00"),
            "currency": "ETB",
            "ticket_quantity": 400,
            "status": Event.Status.PUBLISHED,
            "published_at": today - timedelta(days=3),
        },
        {
            "title": "Modern Architecture & Urbanism Forum",
            "slug": "modern-architecture-urbanism-forum",
            "description": (
                "Keynotes and panel discussions on sustainable timber, "
                "adaptive reuse, and public transit-oriented neighborhoods."
            ),
            "venue_name": "Addis Ababa Museum Hall",
            "venue_address": "Meskel Square, Addis Ababa, Ethiopia",
            "starts_at": today + timedelta(days=21, hours=10),
            "ends_at": today + timedelta(days=21, hours=16),
            "ticket_price": Decimal("450.00"),
            "currency": "ETB",
            "ticket_quantity": 180,
            "status": Event.Status.PUBLISHED,
            "published_at": today - timedelta(days=1),
        },
        {
            "title": "Independent Cinema & Director Q&A",
            "slug": "independent-cinema-director-qa",
            "description": (
                "Restored archival screening followed by a live conversation "
                "with independent filmmakers and sound designers."
            ),
            "venue_name": "Vamdas Cinema",
            "venue_address": "Kazanchis, Addis Ababa, Ethiopia",
            "starts_at": today + timedelta(days=25, hours=18),
            "ends_at": today + timedelta(days=25, hours=21),
            "ticket_price": Decimal("300.00"),
            "currency": "ETB",
            "ticket_quantity": 120,
            "status": Event.Status.PUBLISHED,
            "published_at": today - timedelta(hours=18),
        },
        {
            "title": "Specialty Coffee Roasting & Tasting Workshop",
            "slug": "specialty-coffee-roasting-workshop",
            "description": (
                "Guided cupping session and small-batch roasting workshop "
                "highlighting single-origin lots from Yirgacheffe and Guji."
            ),
            "venue_name": "Tomoca Roastery Studio",
            "venue_address": "Piazza, Addis Ababa, Ethiopia",
            "starts_at": today + timedelta(days=30, hours=14),
            "ends_at": today + timedelta(days=30, hours=17),
            "ticket_price": Decimal("550.00"),
            "currency": "ETB",
            "ticket_quantity": 40,
            "status": Event.Status.PUBLISHED,
            "published_at": today - timedelta(hours=12),
        },
        {
            "title": "Open Source Community Meetup",
            "slug": "open-source-community-meetup",
            "description": (
                "Lightning talks, project demos, and networking for local "
                "software engineers, designers, and students."
            ),
            "venue_name": "iceaddis Innovation Hub",
            "venue_address": "Lideta, Addis Ababa, Ethiopia",
            "starts_at": today + timedelta(days=35, hours=17),
            "ends_at": today + timedelta(days=35, hours=20),
            "ticket_price": Decimal("0.00"),
            "currency": "ETB",
            "ticket_quantity": 100,
            "status": Event.Status.PUBLISHED,
            "published_at": today - timedelta(hours=6),
        },
        {
            "title": "Upcoming Winter Gala (Draft)",
            "slug": "upcoming-winter-gala-draft",
            "description": (
                "Sample draft event visible only to its owning organizer."
            ),
            "venue_name": "Sheraton Ballroom",
            "venue_address": "Taitu Street, Addis Ababa, Ethiopia",
            "starts_at": today + timedelta(days=45, hours=19),
            "ends_at": today + timedelta(days=45, hours=23),
            "ticket_price": Decimal("1500.00"),
            "currency": "ETB",
            "ticket_quantity": 150,
            "status": Event.Status.DRAFT,
            "published_at": None,
        },
    )


def _sell_sample_tickets(users):
    """Give the demo attendee tickets, one already used, so no screen starts empty."""
    attendee = users["demo_attendee"]
    event = Event.objects.get(slug="addis-acoustic-jazz-evening")
    if (
        Purchase.objects.filter(attendee=attendee, event=event).exists()
        or event.status != Event.Status.PUBLISHED
        or event.has_ended
    ):
        return

    purchase = create_purchase(attendee=attendee, event_id=event.pk, quantity=3)
    process_simulated_payment(attendee=attendee, purchase_id=purchase.pk)
    check_in_ticket(
        staff=users["demo_door_staff"],
        ticket_code=purchase.tickets.order_by("pk").first().code,
        event_id=event.pk,
    )


class Command(BaseCommand):
    help = "Seed deterministic demo accounts and sample events for local development."

    @transaction.atomic
    def handle(self, *args, **options):
        created_users = 0
        users = {}

        for spec in DEMO_USERS:
            user, created = User.objects.get_or_create(
                username=spec["username"],
                defaults={
                    "email": spec["email"],
                    "first_name": spec["first_name"],
                    "last_name": spec["last_name"],
                    "role": spec["role"],
                    "is_staff": spec.get("is_staff", False),
                    "is_superuser": spec.get("is_superuser", False),
                },
            )
            if created:
                user.set_password("DemoPass123!")
                user.save(update_fields=["password"])
                created_users += 1
            users[spec["username"]] = user

        organizer = users["demo_organizer"]
        # Offsets below are clock times, so count them from local midnight.
        today = timezone.localtime().replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        created_events = 0

        for event_data in _sample_events(today):
            event, created = Event.objects.get_or_create(
                slug=event_data["slug"],
                defaults={
                    "organizer": organizer,
                    **event_data,
                },
            )
            if created:
                created_events += 1
            event.door_staff.add(users["demo_door_staff"])

            photo = SEED_IMAGES / f"{event.slug}.jpg"
            if not event.cover_image and photo.exists():
                with photo.open("rb") as handle:
                    event.cover_image.save(photo.name, File(handle))

        _sell_sample_tickets(users)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete: {created_users} demo user(s) and {created_events} sample event(s) created."
            )
        )
