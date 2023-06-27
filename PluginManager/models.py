from django.db import models

from SoraSharp import TYPES


class PluginInfo(models.Model):
    name = models.CharField(max_length=100)
    author = models.CharField(max_length=100)
    version = models.CharField(max_length=20)
    description = models.TextField()

    def __str__(self):
        return self.name


class Plugin(models.Model):
    app_name = models.CharField(max_length=100, default='', unique=True)
    information = models.ForeignKey(PluginInfo, on_delete=models.CASCADE)
    is_enable = models.BooleanField(default=False)
    is_migrated = models.BooleanField(default=False)
    type = models.CharField(max_length=255, choices=TYPES)
    python_path = models.CharField(max_length=100)

    # Add any additional fields to store plugin instance specific data
    # Example: settings, configuration, status, etc.

    def __str__(self):
        return self.information.name
