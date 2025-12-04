import secrets

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, first_name, password=None, **extra_fields):
        if not email:
            raise ValueError("Email обязателен")
        email = self.normalize_email(email)
        user = self.model(email=email, first_name=first_name, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, first_name, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Суперпользователь должен иметь is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Суперпользователь должен иметь is_superuser=True.")

        return self.create_user(email, first_name, password, **extra_fields)


class User(AbstractUser):
    username = None  # отключаем username
    first_name = models.CharField(
        "Имя", max_length=255
    )  # вместо default 30-символьного
    email = models.EmailField("Email", unique=True)
    tg_username = models.CharField("Telegram", max_length=255, null=True, blank=True)
    auth_token = models.CharField(
        "Токен", max_length=128, unique=True, null=True, blank=True  # было 64
    )

    objects = UserManager()  # type: ignore

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name"]

    class Meta:
        verbose_name = "Пользователь"
        verbose_name_plural = "Пользователи"

    def set_password(self, raw_password):
        super().set_password(raw_password)

    def generate_token(self):
        self.auth_token = secrets.token_urlsafe(64)
        self.save(update_fields=["auth_token"])
        return self.auth_token

    def __str__(self):
        return self.email
