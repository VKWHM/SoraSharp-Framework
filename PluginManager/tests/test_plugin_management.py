import os

from django.apps import apps
from django.conf import settings
from django.test import TestCase
from django.urls import path

from PluginManager import PLUGINS_DIR, urls
from PluginManager.models import Plugin
from PluginManager.tests import PluginTestManager
from PluginManager.utils.app_installer import install_app, uninstall_app
from SoraSharp import TYPE_CONTROL_HELPER


class TestPluginManagementFunctionality(PluginTestManager, TestCase):
    plugin_name = "management_functionality_test_plugin"
    plugin_author = "TestCase"
    plugin_version = "1.0.0v"
    plugin_description = "This Is For Test Plugin Management Functionality"
    plugin_vehicle = "drone"
    plugin_type = TYPE_CONTROL_HELPER
    plugin_path = os.path.join(PLUGINS_DIR, plugin_name)

    def setUp(self):
        plugin_manager = apps.get_app_config("PluginManager")
        plugin_manager.ready()

    def test_registering_plugin(self):
        query_set = Plugin.objects.filter(app_name=self.plugin_name)
        self.assertNotEqual(query_set.count(), 0)
        self.assertFalse(query_set[0].is_enable)

    def test_installing_and_uninstalling_plugin(self):
        plugin_instance = Plugin.objects.get(app_name=self.plugin_name)
        plugin_instance.is_enable = True
        plugin_instance.save()
        self.assertNotIn(plugin_instance.python_path, settings.INSTALLED_APPS,
                         "will not be inside INSTALLED_APPS before installing.")

        if not plugin_instance.python_path in settings.INSTALLED_APPS:
            os.mkdir(os.path.join(self.plugin_path, 'static'))
            install_app(plugin_instance)
            plugin_instance.refresh_from_db()
            self.assertIn(plugin_instance.python_path, settings.INSTALLED_APPS)
            self.assertIn((plugin_instance.app_name, os.path.join(self.plugin_path, 'static')),
                          settings.STATICFILES_DIRS)
            self.assertTrue(plugin_instance.is_migrated)
            plugin_urls = plugin_instance.include_urls()
            self.assertIn(
                str(path(plugin_instance.app_name.lower() + "/", plugin_urls, name=plugin_instance.app_name).pattern),
                list(map(lambda x: str(x.pattern), urls.urlpatterns)))
        uninstall_app(plugin_instance)
        self.assertNotIn(plugin_instance.python_path, settings.INSTALLED_APPS)
        self.assertNotIn((plugin_instance.app_name, os.path.join(self.plugin_path, 'static')),
                         settings.STATICFILES_DIRS)
        self.assertTrue(plugin_instance.is_migrated)
        plugin_urls = plugin_instance.include_urls()
        self.assertNotIn(
            str(path(plugin_instance.app_name.lower() + "/", plugin_urls, name=plugin_instance.app_name).pattern),
            list(map(lambda x: str(x.pattern), urls.urlpatterns)))
