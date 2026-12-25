from django.contrib.auth import get_user_model
from django.db.models import ProtectedError
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from apps.accounts.permissions import IsAdminOrOrganizer, IsSystemAdmin
from apps.accounts.serializers import (
    AdminUserCreateSerializer,
    AdminUserSerializer,
    AttendeeRegistrationSerializer,
    CurrentUserSerializer,
    ProfileUpdateSerializer,
)

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    serializer_class = AttendeeRegistrationSerializer
    permission_classes = [AllowAny]


class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]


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
    permission_classes = [IsAuthenticated, IsAdminOrOrganizer]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AdminUserCreateSerializer
        return AdminUserSerializer

    def get_queryset(self):
        user = self.request.user
        base_qs = User.objects.order_by("-date_joined")
        if user.is_staff or user.is_superuser:
            return base_qs
        return base_qs.filter(role=User.Role.DOOR_STAFF)


class UserManagementDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsSystemAdmin]
    serializer_class = AdminUserSerializer
    queryset = User.objects.all()
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.pk == request.user.pk:
            return Response(
                {"detail": "You cannot delete your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            instance.delete()
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "Cannot delete user with existing events, purchases, "
                        "tickets, or check-in records. Deactivate the account instead."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
