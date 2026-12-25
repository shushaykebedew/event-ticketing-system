from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.events.test_door_staff_and_listing import make_event, make_user
from apps.tickets.models import Ticket
from apps.tickets.services.payment_service import process_simulated_payment
from apps.tickets.services.purchase_service import create_purchase


class MyTicketDetailTests(APITestCase):
    def test_only_the_owner_can_read_a_ticket(self):
        event = make_event(make_user("detail_org", "organizer"), "detail-event")
        owner = make_user("detail_att", "attendee")
        purchase = create_purchase(attendee=owner, event_id=event.pk, quantity=1)
        process_simulated_payment(attendee=owner, purchase_id=purchase.pk)
        url = reverse("tickets:ticket-mine-detail", args=[Ticket.objects.get().code])

        self.client.force_authenticate(owner)
        self.assertEqual(self.client.get(url).data["event_slug"], event.slug)

        self.client.force_authenticate(make_user("nosy_att", "attendee"))
        self.assertEqual(
            self.client.get(url).status_code, status.HTTP_404_NOT_FOUND
        )
