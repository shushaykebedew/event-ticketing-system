from django.contrib import admin

from apps.events.models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "slug",
        "organizer",
        "status",
        "ticket_price",
        "currency",
        "ticket_quantity",
        "starts_at",
    )
    list_filter = ("status", "currency")
    search_fields = ("title", "slug", "venue_name", "organizer__username")
    ordering = ("-created_at",)
    filter_horizontal = ("door_staff",)
