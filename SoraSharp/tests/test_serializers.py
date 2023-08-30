from django.test import TestCase

from SoraSharp.models import User
from SoraSharp.serializers import SelfUserSerializer, UserSerializer


class UserSerializerTest(TestCase):
    def test_create_user(self):
        serializer = UserSerializer(data={
            'username': 'testuser',
            'password': 'testpassword',
            'nick_name': 'Test User',
            'is_active': True
        })
        self.assertTrue(serializer.is_valid())
        user = serializer.save()
        self.assertEqual(user.username, 'testuser')
        self.assertTrue(user.check_password('testpassword'))
        self.assertEqual(user.nick_name, 'Test User')
        self.assertTrue(user.is_active)

    def test_update_user(self):
        user = User.objects.create_user(
            username='testuser',
            password='testpassword',
            nick_name='Test User',
            is_active=True
        )
        serializer = UserSerializer(instance=user, data={
            'nick_name': 'Updated User',
            'is_active': False
        }, partial=True)
        self.assertTrue(serializer.is_valid())
        updated_user = serializer.save()
        self.assertEqual(updated_user.nick_name, 'Updated User')
        self.assertFalse(updated_user.is_active)


class SelfUserSerializerTest(TestCase):
    def test_update_self_user(self):
        user = User.objects.create_user(
            username='testuser',
            password='testpassword',
            nick_name='Test User',
            is_active=True
        )
        serializer = SelfUserSerializer(instance=user, data={
            'nick_name': 'Updated User',
            'password': 'newpassword'
        }, partial=True)
        self.assertTrue(serializer.is_valid())
        updated_user = serializer.save()
        self.assertEqual(updated_user.nick_name, 'Updated User')
        self.assertTrue(updated_user.check_password('newpassword'))
