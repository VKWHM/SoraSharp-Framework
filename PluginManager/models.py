import importlib
import os
import shutil
from datetime import datetime

from django.db import models
from django.urls import include

from PluginManager import PLUGINS_DIR
from SoraSharp import TYPES
from VehicleManager.models import VehicleTypes


class PluginInfo(models.Model):
    name = models.CharField(max_length=100)
    author = models.CharField(max_length=100)
    version = models.CharField(max_length=20)
    description = models.TextField()

    def __str__(self):
        return self.name


def upload_to(instance, filename):
    date_prefix = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    name, ext = os.path.splitext(os.path.basename(filename))
    filename = f"{name}_{date_prefix}{ext}"

    return f'plugins/{filename}'


class Plugin(models.Model):
    app_name = models.SlugField(max_length=100, default='', unique=True)
    information = models.ForeignKey(PluginInfo, on_delete=models.CASCADE)
    is_enable = models.BooleanField(default=False)
    is_migrated = models.BooleanField(default=False)
    type = models.CharField(max_length=255, choices=TYPES)
    vehicle = models.ForeignKey(VehicleTypes, on_delete=models.DO_NOTHING, null=True)
    python_path = models.CharField(max_length=100)
    file = models.FileField(
        upload_to=upload_to,
        null=True,
    )

    def delete(self, force=True, using=None, keep_parents=False):
        if not force and self.is_enable:
            raise RuntimeError(f"The {self.information.name} plugin is enabled. Please disable it first.")
        self.information.delete()
        result = super().delete(using, keep_parents)
        if not self.file.name:
            raise FileNotFoundError(f"The {self.information.name} plugin is local. Please delete it manually.")
        self.file.delete()
        if os.path.exists(os.path.join(PLUGINS_DIR, self.app_name)):
            shutil.rmtree(os.path.join(PLUGINS_DIR, self.app_name))
        return result

    def include_urls(self):
        urls = False
        try:
            # Standart For All Plugins. 'urls.py' file.
            urls = include(f"{self.python_path}.urls")
        except ModuleNotFoundError:
            pass
        return urls

    def get_path(self):
        return os.path.join(PLUGINS_DIR, self.app_name)

    def files_valid(self) -> tuple[bool, str]:
        match self.type:
            case "control_helper":
                try:
                    js_asset = importlib.import_module(self.python_path).JS_ASSET
                except AttributeError:
                    is_valid = False
                    msg = f"Attribute 'JS_ASSET' not found in {self.app_name} plugin."
                else:
                    is_valid = os.path.exists(os.path.join(self.get_path(), js_asset))
                    msg = "" if is_valid else f"File '{js_asset}' not found in {self.app_name} plugin."
            case "mission_controller":
                is_valid = os.path.exists(os.path.join(self.get_path(), "mission.py"))
                msg = "" if is_valid else f"File 'mission.py' not found in {self.app_name} plugin."
            case _:
                is_valid = True
                msg = ""

        return is_valid, msg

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
