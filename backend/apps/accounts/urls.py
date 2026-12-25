from django.urls import path

from apps.accounts.views import (
    CurrentUserView,
    LoginView,
    RefreshTokenView,
    RegisterView,
    UserManagementDetailView,
    UserManagementListCreateView,
)

app_name = "accounts"

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("token/refresh/", RefreshTokenView.as_view(), name="token-refresh"),
    path("me/", CurrentUserView.as_view(), name="me"),
    path("users/", UserManagementListCreateView.as_view(), name="user-list-create"),
    path(
        "users/<int:pk>/",
        UserManagementDetailView.as_view(),
        name="user-detail",
    ),
]
