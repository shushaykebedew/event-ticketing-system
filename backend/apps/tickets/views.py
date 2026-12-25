from django.core.exceptions import (
    ObjectDoesNotExist,
    PermissionDenied as DjangoPermissionDenied,
    ValidationError as DjangoValidationError,
)
from django.db import transaction
from django.db.models import Count, ProtectedError
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsSystemAdmin
from apps.tickets.models import Purchase, Ticket
from apps.tickets.permissions import IsAttendee
from apps.tickets.serializers import (
    AdminPurchaseSerializer,
    PaymentAttemptSerializer,
    PaymentProcessSerializer,
    PurchaseCreateSerializer,
    PurchaseSerializer,
    TicketSerializer,
)
from apps.tickets.services.payment_service import process_simulated_payment
from apps.tickets.services.purchase_service import create_purchase


def _validation_error_payload(exc: DjangoValidationError):
    if hasattr(exc, "message_dict"):
        return exc.message_dict
    return {"detail": exc.messages[0] if len(exc.messages) == 1 else exc.messages}


class PurchaseCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAttendee]
    serializer_class = PurchaseCreateSerializer

    def post(self, request):
        serializer = PurchaseCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            purchase = create_purchase(
                attendee=request.user,
                event_id=serializer.validated_data["event_id"],
                quantity=serializer.validated_data["quantity"],
            )
        except DjangoPermissionDenied as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_403_FORBIDDEN,
            )
        except DjangoValidationError as exc:
            return Response(
                _validation_error_payload(exc),
                status=status.HTTP_400_BAD_REQUEST,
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

        try:
            attempt = process_simulated_payment(
                attendee=request.user,
                purchase_id=purchase_id,
                outcome=serializer.validated_data["outcome"],
            )
        except DjangoPermissionDenied:
            return Response(
                {"detail": "Purchase not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        except DjangoValidationError as exc:
            payload = _validation_error_payload(exc)
            if isinstance(payload, dict) and "purchase" in payload:
                return Response(
                    {"detail": "Purchase not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            return Response(payload, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            PaymentAttemptSerializer(attempt).data,
            status=status.HTTP_200_OK,
        )


class MyTicketListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAttendee]
    serializer_class = TicketSerializer

    def get_queryset(self):
        return (
            Ticket.objects.filter(attendee=self.request.user)
            .select_related("event", "checkin")
        )


class AdminPurchaseListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    serializer_class = AdminPurchaseSerializer

    def get_queryset(self):
        queryset = (
            Purchase.objects.select_related("attendee", "event")
            .annotate(tickets_count=Count("tickets", distinct=True))
            .order_by("-created_at")
        )
        event_slug = self.request.query_params.get("event")
        if event_slug:
            queryset = queryset.filter(event__slug=event_slug)
        return queryset


class AdminPurchaseDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    serializer_class = AdminPurchaseSerializer
    http_method_names = ["get", "delete", "head", "options"]

    def get_queryset(self):
        return Purchase.objects.select_related("attendee", "event").annotate(
            tickets_count=Count("tickets", distinct=True)
        )

    def destroy(self, request, *args, **kwargs):
        with transaction.atomic():
            purchase = self.get_object()
            if (
                purchase.status == Purchase.Status.SUCCEEDED
                or purchase.tickets.exists()
            ):
                return Response(
                    {
                        "detail": (
                            "Cannot delete a succeeded purchase or a purchase "
                            "with issued tickets."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            purchase.payment_attempts.all().delete()
            purchase.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminTicketDetailView(generics.DestroyAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    queryset = Ticket.objects.select_related("checkin")
    http_method_names = ["delete", "head", "options"]

    def destroy(self, request, *args, **kwargs):
        ticket = self.get_object()
        try:
            has_checkin = ticket.checkin is not None
        except ObjectDoesNotExist:
            has_checkin = False
        if has_checkin:
            return Response(
                {
                    "detail": (
                        "Cannot delete a ticket that has already been checked in. "
                        "Revoke the check-in first."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            ticket.delete()
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "Cannot delete a ticket that is referenced by an active check-in."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
