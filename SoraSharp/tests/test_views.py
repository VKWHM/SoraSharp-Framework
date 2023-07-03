import random

from django.test import Client, TestCase
from django.urls import reverse

from ..models import User


class TestViewsWithAnonymousUser(TestCase):
    def setUp(self):
        self.client = Client()

    def test_index_page(self):
        response = self.client.get(reverse("main:dashboard_page"))
        self.assertEqual(response.status_code, 302)
        expected_url = reverse("main:login_page") + '?next=' + reverse("main:dashboard_page")
        self.assertEqual(response.url, expected_url)

        if response.status_code == 302:
            redirect_response = self.client.get(reverse("main:dashboard_page"), follow=True)
            self.assertEqual(redirect_response.status_code, 200)
            self.assertTemplateUsed(redirect_response, "login.html")

    def test_user_register_page(self):
        response = self.client.get(reverse("main:user_register_page"))
        self.assertEqual(response.status_code, 302)
        expected_url = reverse("main:login_page") + '?next=' + reverse("main:user_register_page")
        self.assertEqual(response.url, expected_url)

        if response.status_code == 302:
            redirect_response = self.client.get(reverse("main:user_register_page"), follow=True)
            self.assertEqual(redirect_response.status_code, 200)
            self.assertTemplateUsed(redirect_response, "login.html")

    def test_password_reset_page(self):
        response = self.client.get(reverse("main:password_reset_page"))
        self.assertEqual(response.status_code, 302)
        expected_url = reverse("main:login_page") + '?next=' + reverse("main:password_reset_page")
        self.assertEqual(response.url, expected_url)

        if response.status_code == 302:
            redirect_response = self.client.get(reverse("main:password_reset_page"), follow=True)
            self.assertEqual(redirect_response.status_code, 200)
            self.assertTemplateUsed(redirect_response, "login.html")

    def test_logout_page(self):
        response = self.client.get(reverse("main:logout_page"))
        self.assertEqual(response.status_code, 302)
        expected_url = reverse("main:login_page")
        self.assertEqual(response.url, expected_url)

        if response.status_code == 302:
            redirect_response = self.client.get(reverse("main:logout_page"), follow=True)
            self.assertEqual(redirect_response.status_code, 200)
            self.assertTemplateUsed(redirect_response, "login.html")


class TestViewsWithSuperUser(TestCase):
    def setUp(self):
        super_user = {
            "username": "test_super_user_" + str(random.random()),
            "password": "SuperSecretPassword_" + str(random.random()),
        }
        User.objects.create_superuser(**super_user)
        self.client = Client()
        self.client.login(**super_user)

    def test_dashboard_page(self):
        response = self.client.get(reverse("main:dashboard_page"))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, "dashboard.html")

    def test_user_register_page(self):
        url = reverse("main:user_register_page")
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, "user/register.html")

    def test_password_reset_page(self):
        response = self.client.get(reverse("main:password_reset_page"))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, "user/password_reset.html")

    def test_logout_page(self):
        response = self.client.get(reverse("main:logout_page"))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(response.headers['Location'], reverse('main:login_page'))

    def test_user_register_page_POST_valid_user(self):
        url = reverse("main:user_register_page")
        test_user = {
            "username": "test_user_" + str(random.random()),
            "nick_name": "Test User " + str(random.random()),
            "password": "secret_password_" + str(random.random()),
        }
        post_response = self.client.post(url, follow=True, data=test_user)
        self.assertEqual(post_response.status_code, 200)
        self.assertTemplateUsed(post_response, "dashboard.html")
        self.assertInHTML(f"{test_user['username']} added successfuly.", post_response.content.decode())
        self.assertEqual(User.objects.filter(username=test_user['username']).count(), 1)

    def test_user_register_page_POST_invalid_user(self):
        url = reverse("main:user_register_page")
        test_user = {
            "username": "test_user_'<>\"" + str(random.random()),
            "nick_name": "Test User'<>\" " + str(random.random()),
            "password": "" + str(random.random()),
        }
        post_response = self.client.post(url, follow=True, data=test_user)
        self.assertEqual(post_response.status_code, 200)
        self.assertTemplateUsed(post_response, "user/register.html")
        self.assertEqual(User.objects.filter(username=test_user['username']).count(), 0)

    def test_password_reset_page_POST(self):
        test_user = {
            "username": "test_user_" + str(random.random()),
            "nick_name": "Test User " + str(random.random()),
            "password": "SecretPassword" + str(random.random()),
            "password_reset": 1,
        }
        self.client.post(reverse("main:user_register_page"), follow=True, data=test_user)
        self.assertNotEqual(User.objects.filter(username=test_user['username']).count(), 0)
        self.assertTrue(User.objects.filter(username=test_user['username'])[0].password_reset)
        user = Client()
        user.login(username=test_user['username'], password=test_user['password'])
        response = user.get(reverse("main:dashboard_page"), follow=True)
        self.assertEqual(response.redirect_chain[0][1], 302)
        self.assertEqual(response.redirect_chain[0][0], reverse("main:password_reset_page"))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, "user/password_reset.html")
        post_response = user.post(reverse("main:password_reset_page"), follow=True, data=dict(
            new_password1="QmJz7Jy3Yw5pwsD", new_password2="QmJz7Jy3Yw5pwsD"))
        self.assertEqual(post_response.status_code, 200)
        self.assertTemplateUsed(post_response, "login.html")
        self.assertFalse(User.objects.filter(username=test_user['username'])[0].password_reset)





