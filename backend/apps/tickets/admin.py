from django.contrib import admin

from apps.tickets.models import PaymentAttempt, Purchase, Ticket


@admin.register(Purchase)
class PurchaseAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "attendee",
        "event",
        "quantity",
        "unit_price",
        "total_amount",
        "status",
        "created_at",
    )
    list_filter = ("status",)
    search_fields = ("attendee__username", "attendee__email", "event__title")
    ordering = ("-created_at",)


@admin.register(PaymentAttempt)
class PaymentAttemptAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "purchase",
        "provider",
        "transaction_reference",
        "status",
        "created_at",
        "completed_at",
    )
    list_filter = ("status", "provider")
    search_fields = ("transaction_reference", "purchase__attendee__username")
    ordering = ("-created_at",)


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "code",
        "event",
        "attendee",
        "purchase",
        "issued_at",
    )
    list_filter = ("event",)
    search_fields = ("code", "attendee__username", "attendee__email", "event__title")
    ordering = ("-issued_at",)
