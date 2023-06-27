import os

from .. import PLUGINS_DIR
from ..models import Plugin


def plugins_path(return_as_module=False):
    plugins = []
    for path in os.listdir(PLUGINS_DIR):
        if os.path.isdir(os.path.join(PLUGINS_DIR, path)):
            plugins.append(path)
    if return_as_module:
        return list(map(lambda p: f"PluginManager.plugins.{p}", plugins))
    return plugins


def track_plugins():
    exist_plugins = list(map(lambda x: x[0], Plugin.objects.values_list('python_path')))
    all_plugins = plugins_path(True)
    result = {
        "register": list(set(all_plugins) - set(exist_plugins)),
        "delete":  list(set(exist_plugins) - set(all_plugins)),
    }
    return result
