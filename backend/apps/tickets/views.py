from django.db.models import Count, ProtectedError
from rest_framework import generics, status
from rest_framework.filters import SearchFilter
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAttendee, IsSystemAdmin
from apps.tickets.models import Purchase, Ticket
from apps.tickets.serializers import (
    AdminPurchaseSerializer,
    PaymentAttemptSerializer,
    PaymentProcessSerializer,
    PurchaseCreateSerializer,
    PurchaseSerializer,
    TicketSerializer,
)
from apps.tickets.services.payment_service import process_simulated_payment
from apps.tickets.services.purchase_service import (
    create_purchase,
    delete_unpaid_purchase,
)


class PurchaseCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAttendee]
    serializer_class = PurchaseCreateSerializer

    def post(self, request):
        serializer = PurchaseCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        purchase = create_purchase(
            attendee=request.user,
            **serializer.validated_data,
        )
        return Response(
            PurchaseSerializer(purchase).data,
            status=status.HTTP_201_CREATED,
        )


class PurchasePayView(APIView):
    permission_classes = [IsAuthenticated, IsAttendee]
    serializer_class = PaymentProcessSerializer

    def post(self, request, purchase_id):
        serializer = PaymentProcessSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Someone else's purchase must be indistinguishable from a missing one.
        if not Purchase.objects.filter(
            pk=purchase_id, attendee=request.user
        ).exists():
            raise NotFound("Purchase not found.")

        attempt = process_simulated_payment(
            attendee=request.user,
            purchase_id=purchase_id,
            outcome=serializer.validated_data["outcome"],
        )
        return Response(PaymentAttemptSerializer(attempt).data)


class MyTicketListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAttendee]
    serializer_class = TicketSerializer

    def get_queryset(self):
        return (
            Ticket.objects.filter(attendee=self.request.user)
            .select_related("event", "checkin")
            .order_by("-issued_at", "-id")
        )


class MyTicketDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated, IsAttendee]
    serializer_class = TicketSerializer
    lookup_field = "code"

    def get_queryset(self):
        return Ticket.objects.filter(attendee=self.request.user).select_related(
            "event", "checkin"
        )


class AdminPurchaseListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    serializer_class = AdminPurchaseSerializer
    filter_backends = [SearchFilter]
    search_fields = [
        "id",
        "status",
        "attendee__username",
        "attendee__email",
        "event__title",
    ]

    def get_queryset(self):
        queryset = (
            Purchase.objects.select_related("attendee", "event")
            .annotate(tickets_count=Count("tickets"))
            .order_by("-created_at", "-id")
        )
        event_slug = self.request.query_params.get("event")
        if event_slug:
            queryset = queryset.filter(event__slug=event_slug)
        return queryset


class AdminPurchaseDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    serializer_class = AdminPurchaseSerializer
    queryset = Purchase.objects.select_related("attendee", "event").annotate(
        tickets_count=Count("tickets")
    )

    def perform_destroy(self, instance):
        delete_unpaid_purchase(purchase=instance)


class AdminTicketDetailView(generics.DestroyAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    serializer_class = TicketSerializer
    queryset = Ticket.objects.all()

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {
                    "detail": (
                        "Cannot delete a ticket that has already been checked "
                        "in. Revoke the check-in first."
                    )
                }
            ) from exc
