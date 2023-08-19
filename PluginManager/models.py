import importlib
import os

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
        if not self.is_enable:
            raise RuntimeError(f"The {self.information.name} plugin is not enabled.")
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
        if not self.is_enable:
            raise RuntimeError(f"The {self.information.name} plugin is not enabled.")
        module = importlib.import_module(self.python_path)
        module_path = os.path.dirname(module.__file__)
        module_names = []

        for root, dirs, files in os.walk(module_path):
            for file in files:
                if file.endswith(".py") and file != "__init__.py":
                    file_path = os.path.join(root, file)
                    module_name = ".".join(
                        os.path.relpath(file_path, module_path).split(os.path.sep)
                    ).replace(".py", "")
                    module_names.append(module_name)

        for module_name in module_names:
            importlib.import_module(f"{module.__name__}.{module_name}")
        return module

    def __str__(self):
        return self.information.name
