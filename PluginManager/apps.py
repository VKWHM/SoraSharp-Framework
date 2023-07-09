from importlib import import_module

from django.apps import AppConfig, apps
from django.db.utils import OperationalError

from .utils.app_installer import check_migrations, install_app


class PluginmanagerConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'PluginManager'

    def ready(self):
        is_migrated = check_migrations(self.name)
        if not is_migrated:
            return None
        try:
            from .models import Plugin, PluginInfo
            from .utils.plugin_utils import track_plugins, urls_loader
            urls_loader()
            plugin_status = track_plugins()
            if len(plugin_status['delete']) != 0:
                plugins = Plugin.objects.filter(python_path__in=plugin_status['delete'])
                plugin_infos = plugins.values_list('information', flat=True)
                PluginInfo.objects.filter(id__in=plugin_infos).delete()
                plugins.delete()

            for plugin_python_path in plugin_status['register']:
                try:
                    plugin_module = import_module(plugin_python_path)
                    plugin_info = PluginInfo(**plugin_module.INFORMATION)
                    plugin = Plugin(
                        information=plugin_info,
                        type=plugin_module.TYPE,
                        python_path=plugin_python_path,
                        app_name=plugin_module.APP_NAME
                    )
                    plugin_info.save()
                    plugin.save()
                except Exception as e:
                    print(f"Error: {e}. {plugin_python_path} is not registered")
                    continue

            install_plugins = Plugin.objects.filter(is_enable=True)
            if len(install_plugins):
                install_app(install_plugins)

        except OperationalError:
            return None
