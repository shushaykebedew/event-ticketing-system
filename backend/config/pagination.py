from rest_framework.pagination import PageNumberPagination


class DefaultPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100

    def get_page_number(self, request, paginator):
        """Serve the last page when the requested one no longer exists."""
        number = str(super().get_page_number(request, paginator))
        if number.isdigit() and int(number) > paginator.num_pages:
            return paginator.num_pages
        return number
