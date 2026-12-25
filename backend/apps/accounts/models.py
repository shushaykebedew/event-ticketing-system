from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        ORGANIZER = "organizer", "Organizer"
        ATTENDEE = "attendee", "Attendee"
        DOOR_STAFF = "door_staff", "Door Staff"

    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.ATTENDEE,
    )

    @property
    def is_system_admin(self) -> bool:
        return self.is_staff or self.is_superuser

    def __str__(self):
        return f"{self.username} ({self.role})"
