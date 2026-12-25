from rest_framework.permissions import BasePermission


class IsOrganizer(BasePermission):
    """Allow access to authenticated Organizers and System Admins."""

    message = "Only organizers can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (
                getattr(user, "role", None) == "organizer"
                or user.is_staff
                or user.is_superuser
            )
        )


class IsEventOwner(BasePermission):
    """Allow access to the owning organizer or a System Admin."""

    message = "You do not have permission to modify this event."

    def has_object_permission(self, request, view, obj):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (
                obj.organizer_id == user.id
                or user.is_staff
                or user.is_superuser
            )
        )
