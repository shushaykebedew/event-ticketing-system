import shutil
import tempfile
from datetime import timedelta
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APITestCase

from apps.events.models import Event

User = get_user_model()
MEDIA = tempfile.mkdtemp()


def photo(image_format="PNG", name="photo.png"):
    buffer = BytesIO()
    Image.new("RGB", (8, 8), "red").save(buffer, image_format)
    return SimpleUploadedFile(name, buffer.getvalue())


@override_settings(MEDIA_ROOT=MEDIA)
class CoverImageTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def setUp(self):
        organizer = User.objects.create_user(
            username="owner", password="pass-12345", role=User.Role.ORGANIZER
        )
        self.client.force_authenticate(organizer)
        start = timezone.now() + timedelta(days=3)
        self.event = Event.objects.create(
            organizer=organizer,
            title="Show",
            slug="show",
            description="A show.",
            venue_name="Hall",
            venue_address="Road",
            starts_at=start,
            ends_at=start + timedelta(hours=2),
            ticket_price="10.00",
            ticket_quantity=5,
        )
        self.url = f"/api/events/{self.event.slug}/"

    def upload(self, file):
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.patch(
                self.url, {"cover_image": file}, format="multipart"
            )

    def test_upload_returns_an_absolute_url_and_publish_keeps_it(self):
        response = self.upload(photo())
        self.assertEqual(response.status_code, 200, response.data)
        self.assertTrue(response.data["cover_image"].startswith("http://"))

        published = self.client.post(f"{self.url}publish/")
        self.assertEqual(
            published.data["cover_image"], response.data["cover_image"]
        )

    def test_replacing_and_removing_delete_the_old_file(self):
        self.upload(photo())
        self.event.refresh_from_db()
        storage, first = self.event.cover_image.storage, self.event.cover_image.name

        self.upload(photo(name="second.png"))
        self.event.refresh_from_db()
        second = self.event.cover_image.name
        self.assertFalse(storage.exists(first))
        self.assertTrue(storage.exists(second))

        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.patch(
                self.url, {"cover_image": None}, format="json"
            )
        self.assertIsNone(response.data["cover_image"])
        self.assertFalse(storage.exists(second))

    def test_other_edits_keep_the_photo(self):
        uploaded = self.upload(photo()).data["cover_image"]
        response = self.client.patch(self.url, {"title": "New"}, format="json")
        self.assertEqual(response.data["cover_image"], uploaded)

    def test_rejects_files_that_are_not_supported_photos(self):
        for file in (
            SimpleUploadedFile("fake.png", b"not an image"),
            photo("GIF", "moving.gif"),
        ):
            response = self.upload(file)
            self.assertEqual(response.status_code, 400)
            self.assertIn("cover_image", str(response.data))
