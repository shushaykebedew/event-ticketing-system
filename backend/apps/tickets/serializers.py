from django.core.exceptions import ObjectDoesNotExist
from rest_framework import serializers

from apps.events.models import Event
from apps.tickets.models import PaymentAttempt, Purchase, Ticket


class PurchaseEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = [
            "id",
            "title",
            "slug",
            "venue_name",
            "venue_address",
            "starts_at",
            "ends_at",
            "currency",
        ]


class PurchaseCreateSerializer(serializers.Serializer):
    event_id = serializers.IntegerField(min_value=1, required=True)
    quantity = serializers.IntegerField(min_value=1, required=True)


class PurchaseSerializer(serializers.ModelSerializer):
    event = PurchaseEventSerializer(read_only=True)

    class Meta:
        model = Purchase
        fields = [
            "id",
            "event",
            "quantity",
            "unit_price",
            "total_amount",
            "status",
            "created_at",
            "updated_at",
        ]


class PaymentProcessSerializer(serializers.Serializer):
    outcome = serializers.ChoiceField(
        choices=[
            PaymentAttempt.Status.SUCCEEDED,
            PaymentAttempt.Status.FAILED,
        ],
        required=True,
    )


class PaymentAttemptSerializer(serializers.ModelSerializer):
    purchase_id = serializers.IntegerField(source="purchase.id", read_only=True)
    purchase_status = serializers.CharField(
        source="purchase.status",
        read_only=True,
    )

    class Meta:
        model = PaymentAttempt
        fields = [
            "id",
            "purchase_id",
            "purchase_status",
            "status",
            "provider",
            "transaction_reference",
            "created_at",
            "completed_at",
        ]


class TicketSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source="event.title", read_only=True)
    event_slug = serializers.CharField(source="event.slug", read_only=True)
    venue_name = serializers.CharField(
        source="event.venue_name",
        read_only=True,
    )
    venue_address = serializers.CharField(
        source="event.venue_address",
        read_only=True,
    )
    starts_at = serializers.DateTimeField(
        source="event.starts_at",
        read_only=True,
    )
    ends_at = serializers.DateTimeField(
        source="event.ends_at",
        read_only=True,
    )
    is_checked_in = serializers.SerializerMethodField()
    checked_in_at = serializers.SerializerMethodField()

    class Meta:
        model = Ticket
        fields = [
            "id",
            "code",
            "event_title",
            "event_slug",
            "venue_name",
            "venue_address",
            "starts_at",
            "ends_at",
            "issued_at",
            "is_checked_in",
            "checked_in_at",
        ]

    def get_is_checked_in(self, obj) -> bool:
        try:
            return obj.checkin is not None
        except ObjectDoesNotExist:
            return False

    def get_checked_in_at(self, obj):
        try:
            return obj.checkin.checked_in_at
        except ObjectDoesNotExist:
            return None


class AdminPurchaseSerializer(serializers.ModelSerializer):
    attendee_id = serializers.IntegerField(source="attendee.id", read_only=True)
    attendee_username = serializers.CharField(
        source="attendee.username",
        read_only=True,
    )
    attendee_email = serializers.EmailField(
        source="attendee.email",
        read_only=True,
    )
    event_id = serializers.IntegerField(source="event.id", read_only=True)
    event_title = serializers.CharField(source="event.title", read_only=True)
    event_slug = serializers.CharField(source="event.slug", read_only=True)
    event_currency = serializers.CharField(source="event.currency", read_only=True)
    tickets_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Purchase
        fields = [
            "id",
            "attendee_id",
            "attendee_username",
            "attendee_email",
            "event_id",
            "event_title",
            "event_slug",
            "event_currency",
            "quantity",
            "unit_price",
            "total_amount",
            "status",
            "tickets_count",
            "created_at",
            "updated_at",
        ]
