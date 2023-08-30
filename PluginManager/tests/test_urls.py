from django.test import TestCase
from django.urls import resolve

from PluginManager.views import plugins_list_view, plugins_update_view


class PluginManagerUrlsTest(TestCase):
    def test_plugins_list_view_url(self):
        match = resolve('/api/plugins/')
        self.assertEqual(match.func, plugins_list_view)
        self.assertEqual(match.url_name, 'list-plugins')

    def test_plugins_update_view_url(self):
        match = resolve('/api/plugins/1')  # Replace with the actual plugin ID you want to test
        self.assertEqual(match.func, plugins_update_view)
        self.assertEqual(match.url_name, 'update-plugin')
