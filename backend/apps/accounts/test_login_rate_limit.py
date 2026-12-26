from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


@override_settings(LOGIN_RATE_LIMIT="3/min")
class LoginRateLimitTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        User.objects.create_user(username="abebe", password="CorrectPass123!")

    def sign_in(self, password, **extra):
        return self.client.post(
            reverse("accounts:login"),
            {"username": "abebe", "password": password},
            format="json",
            **extra,
        )

    def use_up_the_limit(self):
        for _ in range(3):
            response = self.sign_in("wrong")
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_blocks_further_attempts_even_with_the_right_password(self):
        self.use_up_the_limit()

        response = self.sign_in("CorrectPass123!")

        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertRegex(
            response.data["detail"],
            r"^Too many sign-in attempts\. Try again in \d+ seconds\.$",
        )
        self.assertIn("Retry-After", response.headers)

    def test_forged_forwarding_header_does_not_reset_the_limit(self):
        self.use_up_the_limit()

        response = self.sign_in("wrong", HTTP_X_FORWARDED_FOR="203.0.113.9")

        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    def test_other_addresses_are_not_affected(self):
        self.use_up_the_limit()

        response = self.sign_in("CorrectPass123!", REMOTE_ADDR="198.51.100.7")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
