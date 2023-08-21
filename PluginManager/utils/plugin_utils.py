import os
from typing import Dict, List

from django.urls import path

from .. import PLUGINS_DIR, urls
from ..models import Plugin
from ..views import disable_plugin, enable_plugin


def plugins_path(return_as_module=False) -> List[str]:
    plugins = []
    for path in os.listdir(PLUGINS_DIR):
        if os.path.isdir(os.path.join(PLUGINS_DIR, path)) and path != "__pycache__":
            plugins.append(path)
    if return_as_module:
        return list(map(lambda p: f"PluginManager.plugins.{p}", plugins))
    return plugins


def track_plugins() -> Dict:
    exist_plugins = list(map(lambda x: x[0], Plugin.objects.values_list('python_path')))
    all_plugins = plugins_path(True)
    result = {
        "register": list(set(all_plugins) - set(exist_plugins)),
        "delete": list(set(exist_plugins) - set(all_plugins)),
    }
    return result


def urls_loader() -> None:
    patterns = [
        path("enable/<slug:app_name>", enable_plugin, name="enable_plugin"),
        path("disable/<slug:app_name>", disable_plugin, name="disable_plugin")

    ]
    urls.urlpatterns += patterns
