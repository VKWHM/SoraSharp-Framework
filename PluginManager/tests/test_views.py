import os
import random

from django.apps import apps
from django.conf import settings
from django.test import Client, TestCase
from django.urls import reverse

from PluginManager import PLUGINS_DIR
from PluginManager.models import Plugin
from PluginManager.tests import PluginTestManager
from SoraSharp import TYPE_DRONE_MISSION_CONTROLLER
from SoraSharp.models import User


class TestPluginManagerViews(PluginTestManager, TestCase):
    plugin_name = "views_test_plugin"
    plugin_author = "TestCase"
    plugin_version = "1.0.0v"
    plugin_description = "This is Plugin For Test PluginManager Views"
    plugin_type = TYPE_DRONE_MISSION_CONTROLLER
    plugin_path = os.path.join(PLUGINS_DIR, plugin_name)

    def setUp(self):
        super_user = {
            "username": "test_super_user_" + str(random.random()),
            "password": "SuperSecretPassword_" + str(random.random()),
        }
        User.objects.create_superuser(**super_user)
        self.client = Client()
        self.client.login(**super_user)
        plugin_manager = apps.get_app_config("PluginManager")
        plugin_manager.ready()

    def test_enable_plugin_view(self):
        response = self.client.get(reverse("plugins:enable_plugin", kwargs={"app_name": self.plugin_name}))
        self.assertEqual(response.status_code, 204)
        plugin_instance = Plugin.objects.get(app_name=self.plugin_name)
        self.assertTrue(plugin_instance.is_enable)
        self.assertIn(plugin_instance.python_path, settings.INSTALLED_APPS)

        second_response = self.client.get(reverse("plugins:enable_plugin", kwargs={"app_name": self.plugin_name}))
        self.assertEqual(second_response.status_code, 409)

    def test_disable_plugin_view(self):
        plugin_instance = Plugin.objects.get(app_name=self.plugin_name)
        response = self.client.get(reverse("plugins:disable_plugin", kwargs={"app_name": self.plugin_name}))
        self.assertEqual(response.status_code, 409)

        self.client.get(reverse("plugins:enable_plugin", kwargs={"app_name": self.plugin_name}))
        second_response = self.client.get(reverse("plugins:disable_plugin", kwargs={"app_name": self.plugin_name}))
        plugin_instance.refresh_from_db()
        self.assertEqual(second_response.status_code, 204)
        self.assertFalse(plugin_instance.is_enable)
        self.assertNotIn(plugin_instance.python_path, settings.INSTALLED_APPS)
