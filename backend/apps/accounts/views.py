from django.contrib.auth import get_user_model
from django.db.models import ProtectedError
from rest_framework import generics, status
from rest_framework.exceptions import Throttled, ValidationError
from rest_framework.filters import SearchFilter
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from apps.accounts.permissions import IsOrganizer, IsSystemAdmin
from apps.accounts.serializers import (
    AdminUserCreateSerializer,
    AdminUserSerializer,
    AttendeeRegistrationSerializer,
    CurrentUserSerializer,
    ProfileUpdateSerializer,
)
from apps.accounts.throttles import LoginRateThrottle

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    serializer_class = AttendeeRegistrationSerializer
    permission_classes = [AllowAny]


class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]

    def throttled(self, request, wait):
        seconds = int(wait or 0) + 1
        error = Throttled(
            detail=f"Too many sign-in attempts. Try again in {seconds} seconds."
        )
        # Set afterwards: passing it in appends DRF's own wording to the message,
        # but it is still needed for the Retry-After header.
        error.wait = wait
        raise error


class RefreshTokenView(TokenRefreshView):
    permission_classes = [AllowAny]


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CurrentUserSerializer

    def get(self, request):
        serializer = CurrentUserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            request.user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            CurrentUserSerializer(request.user).data,
            status=status.HTTP_200_OK,
        )


class UserManagementListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsOrganizer]
    filter_backends = [SearchFilter]
    search_fields = ["username", "email", "first_name", "last_name"]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AdminUserCreateSerializer
        return AdminUserSerializer

    def get_queryset(self):
        user = self.request.user
        base_qs = User.objects.order_by("-date_joined", "-id")
        role = self.request.query_params.get("role")
        if role:
            base_qs = base_qs.filter(role=role)
        if user.is_system_admin:
            return base_qs
        return base_qs.filter(role=User.Role.DOOR_STAFF)


class UserManagementDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsOrganizer]
    serializer_class = AdminUserSerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        if user.is_system_admin:
            return User.objects.all()
        return User.objects.filter(role=User.Role.DOOR_STAFF)

    def perform_destroy(self, instance):
        if instance.pk == self.request.user.pk:
            raise ValidationError(
                {"detail": "You cannot delete your own account."}
            )
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {
                    "detail": (
                        "Cannot delete user with existing events, purchases, "
                        "tickets, or check-in records. Deactivate the account "
                        "instead."
                    )
                }
            ) from exc
