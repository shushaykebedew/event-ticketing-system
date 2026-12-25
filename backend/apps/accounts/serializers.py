from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

User = get_user_model()


class UniqueEmailMixin:
    """Normalize emails and enforce case-insensitive uniqueness."""

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        qs = User.objects.filter(email__iexact=normalized)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                "A user with this email already exists."
            )
        return normalized


class NewAccountSerializer(UniqueEmailMixin, serializers.ModelSerializer):
    """Shared password handling for every endpoint that creates an account."""

    password = serializers.CharField(
        write_only=True,
        required=True,
        style={"input_type": "password"},
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={"input_type": "password"},
    )

    def validate(self, attrs):
        password = attrs["password"]
        if password != attrs.pop("password_confirm"):
            raise serializers.ValidationError(
                {"password_confirm": "Passwords do not match."}
            )

        profile = {
            field: attrs.get(field, "")
            for field in ("username", "email", "first_name", "last_name")
        }
        try:
            validate_password(password, user=User(**profile))
        except DjangoValidationError as exc:
            raise serializers.ValidationError(
                {"password": list(exc.messages)}
            ) from exc

        return attrs

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class AttendeeRegistrationSerializer(NewAccountSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "password",
            "password_confirm",
        ]
        read_only_fields = ["id", "role"]

    def create(self, validated_data):
        return super().create({**validated_data, "role": User.Role.ATTENDEE})


class CurrentUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "is_staff",
        ]
        read_only_fields = fields


class ProfileUpdateSerializer(UniqueEmailMixin, serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "email",
            "first_name",
            "last_name",
        ]


class AdminUserSerializer(UniqueEmailMixin, serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "is_staff",
            "is_active",
            "date_joined",
        ]
        read_only_fields = ["id", "username", "date_joined"]

    def validate(self, attrs):
        request = self.context.get("request")
        if request and not request.user.is_system_admin:
            requested_role = attrs.get("role")
            if (
                requested_role is not None
                and requested_role != User.Role.DOOR_STAFF
            ) or attrs.get("is_staff") is True:
                raise PermissionDenied(
                    "Organizers can only manage non-admin Door Staff accounts."
                )

        if (
            request
            and self.instance is not None
            and self.instance.pk == request.user.pk
        ):
            if attrs.get("is_active") is False:
                raise serializers.ValidationError(
                    {"is_active": "You cannot deactivate your own account."}
                )
            if attrs.get("is_staff") is False:
                raise serializers.ValidationError(
                    {"is_staff": "You cannot remove your own admin status."}
                )
        return attrs


class AdminUserCreateSerializer(NewAccountSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "is_staff",
            "is_active",
            "date_joined",
            "password",
            "password_confirm",
        ]
        read_only_fields = ["id", "is_active", "date_joined"]

    def validate(self, attrs):
        actor = self.context["request"].user
        requested_role = attrs.get("role", User.Role.ATTENDEE)

        if not actor.is_system_admin and (
            requested_role != User.Role.DOOR_STAFF or attrs.get("is_staff")
        ):
            raise PermissionDenied(
                "Organizers can only create non-admin Door Staff accounts."
            )

        return super().validate(attrs)
