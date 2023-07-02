from django.contrib.auth.views import LoginView, LogoutView
from django.test import SimpleTestCase
from django.urls import resolve, reverse

from ..views import PasswordResetView, UserRegister, dashboard


class TestUrls(SimpleTestCase):

    def test_dashboard_url_is_resolved(self):
        url = reverse('main:dashboard_page')
        self.assertEquals(resolve(url).func, dashboard)

    def test_user_register_url_is_resolved(self):
        url = reverse('main:user_register_page')
        self.assertEquals(resolve(url).func.view_class, UserRegister)

    def test_user_password_reset_url_is_resolved(self):
        url = reverse('main:password_reset_page')
        self.assertEquals(resolve(url).func.view_class, PasswordResetView)

    def test_login_url_is_resolved(self):
        url = reverse('main:login_page')
        self.assertEquals(resolve(url).func.view_class, LoginView)

    def test_logout_url_is_resolved(self):
        url = reverse('main:logout_page')
        self.assertEquals(resolve(url).func.view_class, LogoutView)
