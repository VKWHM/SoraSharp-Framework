import logging
import os.path

import yaml
from django.apps import AppConfig
from django.db.utils import OperationalError

from SoraSharp import TYPE_AI_ALGORITHM, TYPE_CONTROL_HELPER
from . import PLUGINS_DIR
from .utils.app_installer import (check_migrations, delete_migrations,
                                  install_app)

logger = logging.getLogger("PluginManager.apps")


class PluginmanagerConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'PluginManager'

    def ready(self):
        is_migrated = check_migrations(self.name)
        if not is_migrated:
            return None
        try:
            from VehicleManager.models import VehicleTypes

            from .models import Plugin, PluginInfo
            from .utils.plugin_utils import track_plugins, urls_loader
            urls_loader()
            plugin_status = track_plugins()
            if len(plugin_status['delete']) != 0:
                plugins = Plugin.objects.filter(python_path__in=plugin_status['delete'])
                plugin_infos = plugins.values_list('information', flat=True)
                PluginInfo.objects.filter(id__in=plugin_infos).delete()
                plugins.delete()
                logger.info(f"Plugins {', '.join(plugin_status['delete'])} files is deleted")

            for plugin_python_path in plugin_status['register']:
                try:
                    with open(os.path.join(PLUGINS_DIR, plugin_python_path.split(".")[-1], "plugin_details.yaml")) as f:
                        plugin_detail = yaml.safe_load(f.read())
                    plugin_info = PluginInfo(**plugin_detail['information'])
                    plugin_vehicle = VehicleTypes.objects.get(name=plugin_detail['vehicle'])
                    plugin = Plugin(
                        information=plugin_info,
                        type=plugin_detail['type'],
                        vehicle=plugin_vehicle,
                        python_path=plugin_python_path,
                        app_name=plugin_detail['app_name']
                    )
                    plugin_info.save()
                    plugin.save()
                except Exception as e:
                    logger.error(f"Error: {e}. {plugin_python_path} is not registered")
                    continue

            install_plugins = Plugin.objects.filter(is_enable=True)
            if len(install_plugins):
                install_app(install_plugins)

        except OperationalError:
            return None

