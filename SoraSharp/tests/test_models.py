from django.test import TestCase
from django.contrib.auth import get_user_model


class UserModelTestCase(TestCase):

    def test_create_user(self):
        User = get_user_model()
        user = User.objects.create_user(username="testuser", password="testpassword")
        self.assertEqual(user.username, "testuser")
        self.assertFalse(user.is_superuser)
        self.assertFalse(user.is_active)
        self.assertFalse(user.password_reset)

    def test_create_superuser(self):
        User = get_user_model()
        superuser = User.objects.create_superuser(
            username="adminuser", password="adminpassword"
        )
        self.assertEqual(superuser.username, "adminuser")
        self.assertTrue(superuser.is_superuser)
        self.assertTrue(superuser.is_active)
        self.assertFalse(superuser.password_reset)

    def test_create_superuser_invalid_fields(self):
        User = get_user_model()
        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                username="adminuser", password="adminpassword", is_active=False
            )

        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                username="adminuser", password="adminpassword", is_superuser=False
            )
