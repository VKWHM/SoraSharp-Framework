import os

from django.apps import apps
from django.test import TestCase

from PluginManager.models import Plugin, PluginInfo
from PluginManager.serializers import PluginInfoSerializer, PluginSerializer
from SoraSharp import TYPE_AI_ALGORITHM

from .. import PLUGINS_DIR
from . import PluginTestManager


class PluginSerializerTest(PluginTestManager, TestCase):
    plugin_name = 'test_plugin'
    plugin_author = 'John Doe'
    plugin_version = '2.0'
    plugin_description = 'A test plugin'
    plugin_vehicle = "drone"
    plugin_type = TYPE_AI_ALGORITHM
    plugin_path = os.path.join(PLUGINS_DIR, plugin_name)

    def setUp(self):
        appconfig = apps.get_app_config("PluginManager")
        appconfig.ready()

        self.plugin_info_data = {
            'name': 'Test Plugin',
            'author': 'John Doe',
            'version': '1.0',
            'description': 'A test plugin',
        }
        self.plugin_info = PluginInfo.objects.create(**self.plugin_info_data)
        self.plugin_data = {
            'app_name': 'test_plugin',
            'information': self.plugin_info,
            'is_enable': False,
            'type': TYPE_AI_ALGORITHM,
            'vehicle': 'drone',
        }

    def test_plugin_info_serializer(self):
        serializer = PluginInfoSerializer(instance=self.plugin_info)
        expected_data = self.plugin_info_data
        self.assertEqual(serializer.data, expected_data)

    def test_plugin_serializer_create(self):
        serializer = PluginSerializer(data=self.plugin_data)
        self.assertFalse(serializer.is_valid())

    def test_plugin_serializer_update_enable(self):
        plugin = Plugin.objects.get(app_name=self.plugin_name)
        updated_data = {'is_enable': True}
        serializer = PluginSerializer(instance=plugin, data=updated_data, partial=True)
        self.assertTrue(serializer.is_valid())
        serializer.save()

        plugin.refresh_from_db()
        self.assertEqual(plugin.is_enable, True)

    def test_plugin_serializer_update_disable(self):
        plugin = Plugin.objects.get(app_name=self.plugin_name)
        updated_data = {'is_enable': False}
        serializer = PluginSerializer(instance=plugin, data=updated_data, partial=True)
        self.assertTrue(serializer.is_valid())
        serializer.save()

        plugin.refresh_from_db()
        self.assertEqual(plugin.is_enable, False)
