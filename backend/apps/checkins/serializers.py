from rest_framework import serializers

from apps.checkins.models import CheckIn


class CheckInRequestSerializer(serializers.Serializer):
    ticket_code = serializers.UUIDField()
    event_id = serializers.IntegerField(min_value=1)


class CheckInListSerializer(serializers.ModelSerializer):
    ticket_id = serializers.IntegerField(source="ticket.id", read_only=True)
    ticket_code = serializers.UUIDField(source="ticket.code", read_only=True)
    event_id = serializers.IntegerField(source="ticket.event.id", read_only=True)
    event_title = serializers.CharField(
        source="ticket.event.title",
        read_only=True,
    )
    event_slug = serializers.CharField(
        source="ticket.event.slug",
        read_only=True,
    )
    attendee_username = serializers.CharField(
        source="ticket.attendee.username",
        read_only=True,
    )
    attendee_email = serializers.EmailField(
        source="ticket.attendee.email",
        read_only=True,
    )
    checked_in_by_username = serializers.CharField(
        source="checked_in_by.username",
        read_only=True,
    )

    class Meta:
        model = CheckIn
        fields = [
            "id",
            "ticket_id",
            "ticket_code",
            "event_id",
            "event_title",
            "event_slug",
            "attendee_username",
            "attendee_email",
            "checked_in_by_username",
            "checked_in_at",
        ]
