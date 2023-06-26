import re

from django.contrib.auth.base_user import AbstractBaseUser
from django.contrib.auth.models import PermissionsMixin, UserManager
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.core import validators
from django.db import models
from django.utils.deconstruct import deconstructible
from django.utils.translation import gettext_lazy as _


@deconstructible
class ASCIINicknameValidator(validators.RegexValidator):
    regex = r"^[a-zA-Z0-9@\.\+\-_ ]+\Z"
    message = _(
        "Enter a valid nickname. This value may contain only unaccented lowercase a-z, "
        "uppercase A-Z, numbers, and @/./+/-/_/space characters."
    )
    flags = re.ASCII


class CustomUserManager(UserManager):

    def _create_user(self, username, password, **extra_fields):
        if not username:
            raise ValueError("The given username must be set")
        username = self.model.normalize_username(username)
        user = self.model(username=username, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, username, password=None, **extra_fields):
        extra_fields.setdefault("is_active", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(username, password, **extra_fields)

    def create_superuser(self, username, password=None, **extra_fields):
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("password_reset", False)

        if extra_fields.get("is_active") is not True:
            raise ValueError("Superuser must have is_active=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self._create_user(username, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    username_validator = UnicodeUsernameValidator()
    nick_name_validator = ASCIINicknameValidator()

    username = models.CharField(
        _("username"),
        max_length=150,
        unique=True,
        help_text=_(
            "Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only."
        ),
        validators=[username_validator],
        error_messages={
            "unique": _("A user with that username already exists."),
        },
    )
    nick_name = models.CharField(
        _("nick name"),
        max_length=150,
        blank=False,
        default="Guest",
        help_text=_(
            "Required. 150 characters or fewer. Lowercase a-z, uppercase A-Z, numbers, and @/./+/-/_/space characters"
        ),
        validators=[nick_name_validator],
    )

    password_reset = models.BooleanField(
        _("password reset"),
        default=False,
        help_text=_(
            "If the password reset value is True, the user will have to set the password again at the first login."
        ),
    )

    is_active = models.BooleanField(
        _("active"),
        default=True,
        help_text=_(
            "Designates whether this user should be treated as active. "
            "Unselect this instead of deleting accounts."
        ),
    )

    objects = CustomUserManager()

    USERNAME_FIELD = "username"

    class Meta:
        verbose_name = _("user")
        verbose_name_plural = _("users")

    def get_name(self):
        if self.is_superuser:
            return "Administrator"
        return self.nick_name
