from django.db import models
from django.urls import include, reverse

from SoraSharp import TYPES


class PluginInfo(models.Model):
    name = models.CharField(max_length=100)
    author = models.CharField(max_length=100)
    version = models.CharField(max_length=20)
    description = models.TextField()

    def __str__(self):
        return self.name


class Plugin(models.Model):
    app_name = models.SlugField(max_length=100, default='', unique=True)
    information = models.ForeignKey(PluginInfo, on_delete=models.CASCADE)
    is_enable = models.BooleanField(default=False)
    is_migrated = models.BooleanField(default=False)
    type = models.CharField(max_length=255, choices=TYPES)
    python_path = models.CharField(max_length=100)

    def include_urls(self):
        urls = False
        try:
            # Standart For All Plugins. 'urls.py' file.
            urls = include(f"{self.python_path}.urls")
        except ModuleNotFoundError:
            pass
        return urls

    def enable_url(self):
        return reverse("plugins:enable_plugin", kwargs={'app_name': self.app_name})

    def disable_url(self):
        return reverse("plugins:disable_plugin", kwargs={'app_name': self.app_name})

    def get_module(self):
        return __import__(self.python_path)

    def __str__(self):
        return self.information.name
