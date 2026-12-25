from django.contrib.auth import get_user_model
from rest_framework.permissions import BasePermission

User = get_user_model()


class IsSystemAdmin(BasePermission):
    """Allow access only to authenticated staff/superuser administrators."""

    message = "Only system administrators can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.is_staff or user.is_superuser)
        )


class IsAdminOrOrganizer(BasePermission):
    """Allow access to system administrators or organizers."""

    message = "Only administrators or organizers can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (
                user.is_staff
                or user.is_superuser
                or getattr(user, "role", None) == User.Role.ORGANIZER
            )
        )
