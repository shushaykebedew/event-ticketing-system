from django.core.exceptions import ObjectDoesNotExist, ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.events.models import Event
from apps.events.services.event_service import create_event, update_event
from apps.tickets.models import Ticket


def _validate_non_blank(value: str, field_label: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise serializers.ValidationError(f"{field_label} cannot be blank.")
    return stripped


class EventSerializer(serializers.ModelSerializer):
    organizer_username = serializers.CharField(
        source="organizer.username",
        read_only=True,
    )

    class Meta:
        model = Event
        fields = [
            "id",
            "organizer",
            "organizer_username",
            "title",
            "slug",
            "description",
            "venue_name",
            "venue_address",
            "starts_at",
            "ends_at",
            "ticket_price",
            "currency",
            "ticket_quantity",
            "status",
            "published_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "organizer",
            "organizer_username",
            "status",
            "published_at",
            "created_at",
            "updated_at",
        ]

    def validate_title(self, value: str) -> str:
        return _validate_non_blank(value, "Title")

    def validate_description(self, value: str) -> str:
        return _validate_non_blank(value, "Description")

    def validate_venue_name(self, value: str) -> str:
        return _validate_non_blank(value, "Venue name")

    def validate_venue_address(self, value: str) -> str:
        return _validate_non_blank(value, "Venue address")

    def validate_currency(self, value: str) -> str:
        normalized = value.strip().upper()
        if len(normalized) != 3 or not normalized.isalpha():
            raise serializers.ValidationError(
                "Currency must be a 3-letter alphabetic code."
            )
        return normalized

    def validate_ticket_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Ticket price cannot be negative.")
        return value

    def validate_ticket_quantity(self, value: int) -> int:
        if value <= 0:
            raise serializers.ValidationError(
                "Ticket quantity must be greater than zero."
            )
        return value

    def validate(self, attrs):
        starts_at = attrs.get(
            "starts_at",
            getattr(self.instance, "starts_at", None),
        )
        ends_at = attrs.get(
            "ends_at",
            getattr(self.instance, "ends_at", None),
        )

        if starts_at is not None and ends_at is not None and ends_at <= starts_at:
            raise serializers.ValidationError(
                {"ends_at": "End date must be later than start date."}
            )

        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        return create_event(
            organizer=request.user,
            validated_data=validated_data,
        )

    def update(self, instance, validated_data):
        try:
            return update_event(
                event=instance,
                validated_data=validated_data,
            )
        except DjangoValidationError as exc:
            if hasattr(exc, "message_dict"):
                raise serializers.ValidationError(exc.message_dict) from exc
            raise serializers.ValidationError(exc.messages) from exc


class OrganizerEventSerializer(EventSerializer):
    tickets_sold = serializers.IntegerField(read_only=True)
    checked_in_count = serializers.IntegerField(read_only=True)

    class Meta(EventSerializer.Meta):
        fields = EventSerializer.Meta.fields + [
            "tickets_sold",
            "checked_in_count",
        ]
        read_only_fields = EventSerializer.Meta.read_only_fields + [
            "tickets_sold",
            "checked_in_count",
        ]


class OrganizerTicketSerializer(serializers.ModelSerializer):
    event_id = serializers.IntegerField(source="event.id", read_only=True)
    event_title = serializers.CharField(source="event.title", read_only=True)
    event_slug = serializers.CharField(source="event.slug", read_only=True)
    attendee_id = serializers.IntegerField(source="attendee.id", read_only=True)
    attendee_username = serializers.CharField(
        source="attendee.username",
        read_only=True,
    )
    attendee_email = serializers.EmailField(
        source="attendee.email",
        read_only=True,
    )
    attendee_first_name = serializers.CharField(
        source="attendee.first_name",
        read_only=True,
    )
    attendee_last_name = serializers.CharField(
        source="attendee.last_name",
        read_only=True,
    )
    purchase_id = serializers.IntegerField(source="purchase.id", read_only=True)
    unit_price = serializers.DecimalField(
        source="purchase.unit_price",
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    currency = serializers.CharField(source="event.currency", read_only=True)
    is_checked_in = serializers.SerializerMethodField()
    checked_in_at = serializers.SerializerMethodField()
    checked_in_by_username = serializers.SerializerMethodField()

    class Meta:
        model = Ticket
        fields = [
            "id",
            "code",
            "event_id",
            "event_title",
            "event_slug",
            "attendee_id",
            "attendee_username",
            "attendee_email",
            "attendee_first_name",
            "attendee_last_name",
            "purchase_id",
            "unit_price",
            "currency",
            "issued_at",
            "is_checked_in",
            "checked_in_at",
            "checked_in_by_username",
        ]
        read_only_fields = fields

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

    def get_checked_in_by_username(self, obj):
        try:
            return obj.checkin.checked_in_by.username
        except ObjectDoesNotExist:
            return None
