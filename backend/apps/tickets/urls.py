from django.urls import path

from apps.tickets.views import (
    AdminPurchaseDetailView,
    AdminPurchaseListView,
    AdminTicketDetailView,
    MyTicketDetailView,
    MyTicketListView,
    PurchaseCreateView,
    PurchasePayView,
)

app_name = "tickets"

urlpatterns = [
    path("purchases/", PurchaseCreateView.as_view(), name="purchase-create"),
    path(
        "purchases/<int:purchase_id>/pay/",
        PurchasePayView.as_view(),
        name="purchase-pay",
    ),
    path("tickets/mine/", MyTicketListView.as_view(), name="ticket-mine"),
    path(
        "tickets/mine/<uuid:code>/",
        MyTicketDetailView.as_view(),
        name="ticket-mine-detail",
    ),
    path(
        "tickets/admin/purchases/",
        AdminPurchaseListView.as_view(),
        name="admin-purchase-list",
    ),
    path(
        "tickets/admin/purchases/<int:pk>/",
        AdminPurchaseDetailView.as_view(),
        name="admin-purchase-detail",
    ),
    path(
        "tickets/admin/tickets/<int:pk>/",
        AdminTicketDetailView.as_view(),
        name="admin-ticket-detail",
    ),
]
