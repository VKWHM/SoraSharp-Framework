import os

from django.apps import apps
from django.test import TestCase
from django.urls import reverse

from PluginManager.models import Plugin
from SoraSharp import TYPE_DRONE_MISSION_CONTROLLER

from .. import PLUGINS_DIR
from . import PluginTestManager


class PluginModelTest(PluginTestManager, TestCase):
    plugin_name = "test_plugin"
    plugin_author = "Test Author"
    plugin_description = "Test Description"
    plugin_version = "1.0.0"
    plugin_type = TYPE_DRONE_MISSION_CONTROLLER
    plugin_path = os.path.join(PLUGINS_DIR, plugin_name)

    def setUp(self):
        plugin_manager = apps.get_app_config("PluginManager")
        plugin_manager.ready()
        self.plugin = Plugin.objects.get(app_name=self.plugin_name)
        self.plugin.is_enable = True
        self.plugin.save()

    def test_include_urls(self):
        urls = self.plugin.include_urls()
        self.assertTrue(urls)

    def test_enable_url(self):
        expected_url = reverse('plugins:enable_plugin', kwargs={'app_name': self.plugin.app_name})
        self.assertEqual(self.plugin.enable_url(), expected_url)

    def test_disable_url(self):
        expected_url = reverse('plugins:disable_plugin', kwargs={'app_name': self.plugin.app_name})
        self.assertEqual(self.plugin.disable_url(), expected_url)

    def test_get_module(self):
        module = self.plugin.get_module()
        self.assertIsNotNone(module)

    def test_str_representation(self):
        expected_str = self.plugin.information.name
        self.assertEqual(str(self.plugin), expected_str)
