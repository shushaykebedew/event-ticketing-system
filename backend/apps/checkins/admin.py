from django.contrib import admin

from apps.checkins.models import CheckIn


@admin.register(CheckIn)
class CheckInAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "ticket",
        "checked_in_by",
        "checked_in_at",
    )
    search_fields = ("ticket__code", "checked_in_by__username")
    ordering = ("-checked_in_at",)
