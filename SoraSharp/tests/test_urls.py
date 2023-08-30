from django.test import TestCase
from django.urls import resolve, reverse

from SoraSharp.views import (SelfUserGetUpdateView, SignIn, SignOut,
                             UserGetUpdateDeleteView, UsersListCreateView,
                             get_csrf_token)


class UrlsTest(TestCase):
    def test_csrf_token_url_resolves(self):
        url = reverse('main:csrf_token')
        self.assertEqual(resolve(url).func, get_csrf_token)

    def test_users_list_create_url_resolves(self):
        url = reverse('main:list-create-user')
        self.assertEqual(resolve(url).func.view_class, UsersListCreateView)

    def test_self_user_url_resolves(self):
        url = reverse('main:self-user')
        self.assertEqual(resolve(url).func.view_class, SelfUserGetUpdateView)

    def test_user_get_update_delete_url_resolves(self):
        url = reverse('main:get-update-delete-user', kwargs={'id': 1})  # Assuming user id is 1
        self.assertEqual(resolve(url).func.view_class, UserGetUpdateDeleteView)

    def test_login_url_resolves(self):
        url = reverse('main:login')
        self.assertEqual(resolve(url).func.view_class, SignIn)

    def test_logout_url_resolves(self):
        url = reverse('main:logout')
        self.assertEqual(resolve(url).func.view_class, SignOut)
