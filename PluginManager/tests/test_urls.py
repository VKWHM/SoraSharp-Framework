from django.test import SimpleTestCase
from django.urls import reverse, resolve

from PluginManager.views import enable_plugin, disable_plugin


class TestPluginManagerUrls(SimpleTestCase):
    def test_enable_url_is_resolved(self):
        url = reverse("plugins:enable_plugin", kwargs={"app_name": "Test"})
        self.assertEqual(resolve(url).func, enable_plugin)

    def test_disable_url_is_resolved(self):
        url = reverse("plugins:disable_plugin", kwargs={"app_name": "Test"})
        self.assertEqual(resolve(url).func, disable_plugin)
