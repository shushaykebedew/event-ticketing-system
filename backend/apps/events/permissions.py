from rest_framework.permissions import BasePermission


class IsEventOwner(BasePermission):
    """Allow access to the owning organizer or a system administrator."""

    message = "You do not have permission to modify this event."

    def has_object_permission(self, request, view, obj):
        user = request.user
        return obj.organizer_id == user.id or user.is_system_admin
