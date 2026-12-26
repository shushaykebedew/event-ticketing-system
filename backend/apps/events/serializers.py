from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.events.models import Event
from apps.events.services.event_service import create_event, update_event
from apps.tickets.models import Ticket

User = get_user_model()


def _validate_non_blank(value: str, field_label: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise serializers.ValidationError(f"{field_label} cannot be blank.")
    return stripped


MAX_COVER_IMAGE_BYTES = 5 * 1024 * 1024
COVER_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


class EventSerializer(serializers.ModelSerializer):
    cover_image = serializers.ImageField(required=False, allow_null=True)
    organizer_username = serializers.CharField(
        source="organizer.username",
        read_only=True,
    )
    tickets_available = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            "id",
            "organizer",
            "organizer_username",
            "title",
            "slug",
            "description",
            "cover_image",
            "venue_name",
            "venue_address",
            "starts_at",
            "ends_at",
            "ticket_price",
            "currency",
            "ticket_quantity",
            "tickets_available",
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

    def get_tickets_available(self, event) -> int:
        # List querysets annotate the count; freshly written events do not.
        sold = getattr(event, "tickets_sold", None)
        if sold is None:
            sold = event.tickets.count()
        return event.ticket_quantity - sold

    def validate_cover_image(self, value):
        if value is None:
            return ""
        if value.size > MAX_COVER_IMAGE_BYTES:
            raise serializers.ValidationError("Photo must be 5 MB or smaller.")
        # Set by ImageField after Pillow has opened the file.
        if value.image.format not in COVER_IMAGE_FORMATS:
            raise serializers.ValidationError("Photo must be a JPG, PNG or WebP.")
        return value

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
        return create_event(
            organizer=self.context["request"].user,
            validated_data=validated_data,
        )

    def update(self, instance, validated_data):
        return update_event(event=instance, validated_data=validated_data)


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
    is_checked_in = serializers.BooleanField(read_only=True)
    checked_in_at = serializers.DateTimeField(
        source="checkin.checked_in_at",
        read_only=True,
    )
    checked_in_by_username = serializers.CharField(
        source="checkin.checked_in_by.username",
        read_only=True,
    )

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


class DoorStaffAssignmentSerializer(serializers.Serializer):
    door_staff = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=User.objects.filter(role=User.Role.DOOR_STAFF, is_active=True),
    )


class EventSummarySerializer(serializers.Serializer):
    total_events = serializers.IntegerField()
    published = serializers.IntegerField()
    draft = serializers.IntegerField()
    cancelled = serializers.IntegerField()
    capacity = serializers.IntegerField()
    tickets_sold = serializers.IntegerField()
    checked_in = serializers.IntegerField()
