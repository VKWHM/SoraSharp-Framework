import os

from django.apps import apps
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from PluginManager.models import Plugin, PluginInfo
from SoraSharp import TYPE_AI_ALGORITHM
from SoraSharp.models import User

from .. import PLUGINS_DIR
from . import PluginTestManager


class PluginManagerViewsTest(PluginTestManager, TestCase):
    plugin_name = 'test_plugin'
    plugin_author = 'John Doe'
    plugin_version = '2.0'
    plugin_description = 'A test plugin'
    plugin_vehicle = "drone"
    plugin_type = TYPE_AI_ALGORITHM
    plugin_path = os.path.join(PLUGINS_DIR, plugin_name)

    def setUp(self):
        self.client = APIClient()
        appconfig = apps.get_app_config("PluginManager")
        appconfig.ready()

        self.superuser = User.objects.create_superuser(
            username='admin', password='admin123'
        )
        self.plugin = Plugin.objects.get(app_name=self.plugin_name)

    def test_plugins_list_view(self):
        self.client.force_login(self.superuser)
        url = reverse('plugins:list-plugins')
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotEqual(len(response.data), 0)

    def test_plugins_update_view(self):
        self.client.force_login(self.superuser)
        url = reverse('plugins:update-plugin', args=[self.plugin.id])
        updated_data = {'is_enable': "true"}  # Update plugin's is_enable field
        response = self.client.put(url, updated_data)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['is_enable'], True)

    def test_plugins_update_view_invalid_data(self):
        self.client.force_login(self.superuser)
        url = reverse('plugins:update-plugin', args=[self.plugin.id])
        invalid_data = {'is_enable': 'invalid_value'}  # Invalid value for is_enable
        response = self.client.put(url, invalid_data)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
