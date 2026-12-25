from django.urls import path

from apps.checkins.views import CheckInDetailView, CheckInView

app_name = "checkins"

urlpatterns = [
    path("", CheckInView.as_view(), name="checkin-create"),
    path("<int:pk>/", CheckInDetailView.as_view(), name="checkin-detail"),
]
