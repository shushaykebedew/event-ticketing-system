from django.contrib.auth import get_user_model
from rest_framework.permissions import BasePermission

User = get_user_model()


class IsSystemAdmin(BasePermission):
    """Allow access only to system administrators."""

    message = "Only system administrators can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return user.is_authenticated and user.is_system_admin


class IsOrganizer(BasePermission):
    """Allow access to organizers and system administrators."""

    message = "Only organizers can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return user.is_authenticated and (
            user.role == User.Role.ORGANIZER or user.is_system_admin
        )


class IsAttendee(BasePermission):
    """Allow access only to attendees."""

    message = "Only attendees can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return user.is_authenticated and user.role == User.Role.ATTENDEE


class IsDoorStaff(BasePermission):
    """Allow access only to door staff."""

    message = "Only door staff can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return user.is_authenticated and user.role == User.Role.DOOR_STAFF
