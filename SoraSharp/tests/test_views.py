from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from SoraSharp.models import User


class AuthViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User(username='testuser')
        self.user.set_password('testpassword')
        self.user.save()

    def test_sign_in_valid_credentials(self):
        response = self.client.post(reverse('main:login'), {'username': 'testuser', 'password': 'testpassword'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_sign_in_invalid_credentials(self):
        response = self.client.post(reverse('main:login'), {'username': 'invaliduser', 'password': 'invalidpassword'})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_sign_out(self):
        self.client.login(username='testuser', password='testpassword')
        response = self.client.get(reverse('main:logout'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_self_user_get_update_view_get_authenticated(self):
        self.client.login(username='testuser', password='testpassword')
        response = self.client.get(reverse('main:self-user'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_self_user_get_update_view_get_unauthenticated(self):
        response = self.client.get(reverse('main:self-user'))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_get_csrf_token(self):
        response = self.client.get(reverse('main:csrf_token'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue('csrftoken' in response.json())


class RegularUserViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User(username="regularuser")
        self.user.set_password("regularpassword")
        self.user.save()

    def test_self_user_get_update_view_get(self):
        self.client.login(username='regularuser', password='regularpassword')
        response = self.client.get(reverse('main:self-user'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_self_user_get_update_view_put_valid_data(self):
        self.client.login(username='regularuser', password='regularpassword')
        response = self.client.put(reverse('main:self-user'), {'nick_name': 'Updated Nickname'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_self_user_get_update_view_put_invalid_data(self):
        self.client.login(username='regularuser', password='regularpassword')
        response = self.client.put(reverse('main:self-user'), {'nick_name': '<invalid data>'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_user_get_update_delete_view_get(self):
        self.client.login(username='regularuser', password='regularpassword')
        response = self.client.get(reverse('main:get-update-delete-user', kwargs={'id': self.user.id}))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # Add more regular user-specific test cases as needed


class SuperuserViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.superuser = User.objects.create_superuser(username='superuser', password='superpassword')
        self.user = User(username='testuser', password='testpassword')
        self.user.save()

    def test_users_list_create_view_get(self):
        self.client.login(username='superuser', password='superpassword')
        response = self.client.get(reverse('main:list-create-user'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_users_list_create_view_post_valid_data(self):
        self.client.login(username='superuser', password='superpassword')
        response = self.client.post(reverse('main:list-create-user'), {
            'username': 'newuser',
            'password': 'newpassword',
            'nick_name': 'New User',
            'is_active': True
        })
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_users_list_create_view_post_invalid_data(self):
        self.client.login(username='superuser', password='superpassword')
        response = self.client.post(reverse('main:list-create-user'), {
            'username': 'newuser',
            'nick_name': 'New User'
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_user_get_update_delete_view_get(self):
        self.client.login(username='superuser', password='superpassword')
        response = self.client.get(reverse('main:get-update-delete-user', kwargs={'id': self.user.id}))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_user_get_update_delete_view_put_valid_data(self):
        nickname = 'Updated Nickname'
        self.client.login(username='superuser', password='superpassword')
        response = self.client.put(reverse('main:get-update-delete-user', kwargs={'id': self.user.id}),
                                   {'nick_name': nickname})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(nickname, self.user.nick_name)

    def test_user_get_update_delete_view_delete(self):
        self.client.login(username='superuser', password='superpassword')
        response = self.client.delete(reverse('main:get-update-delete-user', kwargs={'id': self.user.id}))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
    # Add more superuser-specific test cases as needed
