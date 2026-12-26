from django.conf import settings
from rest_framework.throttling import SimpleRateThrottle


class LoginRateThrottle(SimpleRateThrottle):
    """Limit sign-in attempts per client address, to slow password guessing.

    Every attempt counts, including successful ones.
    """

    scope = "login"

    def get_rate(self):
        return settings.LOGIN_RATE_LIMIT

    def get_cache_key(self, request, view):
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }
