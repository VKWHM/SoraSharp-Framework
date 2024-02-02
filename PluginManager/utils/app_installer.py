import logging
import os
from typing import List

from django.apps import apps
from django.conf import settings
from django.core.management import call_command
from django.db import connections
from django.db.migrations.executor import MigrationExecutor
from django.db.models import QuerySet
from django.urls import path

from PluginManager import urls
from SoraSharp import TYPE_MISSION_CONTROLLER

# from SoraSharp.utils.static_files_installer import (append_to_statics,
#                                                    remove_from_statics)

logger = logging.getLogger("PluginManager.utils.app_installer")


def create_and_apply_migrations(name: str) -> None:
    with open(os.devnull, "w") as null_device:
        call_command('makemigrations', name, interactive=False, stdout=null_device)
        call_command('migrate', name, interactive=False, stdout=null_device)
        logger.info(f"Migrations of {name} is applied.")


def delete_migrations(plugins: QuerySet | List) -> None:
    for plugin in plugins:
        if plugin.is_migrated and check_migrations(plugin.app_name):
            call_command('migrate', plugin.app_name, 'zero')


def check_migrations(name: str) -> bool:
    executor = MigrationExecutor(connections['default'])
    targets = executor.loader.graph.leaf_nodes()

    for target in targets:
        if target[0] == name:
            return True
    return False


def uninstall_app(objects) -> None:
    if not isinstance(objects, QuerySet):
        objects = [objects]

    for plugin in objects:
        if apps.is_installed(plugin.python_path):
            if plugin.type != TYPE_MISSION_CONTROLLER:
                # Deprecated
                # remove_from_statics(plugin.app_name)
                plugin_urls = plugin.include_urls()
                if plugin_urls:
                    plugin_urlpath = path(plugin.app_name.lower() + "/", plugin_urls, name=plugin.app_name)
                    for i, url_pattern in enumerate(urls.urlpatterns):
                        if str(plugin_urlpath.pattern) in str(url_pattern.pattern):
                            urls.urlpatterns.remove(urls.urlpatterns[i])
            settings.INSTALLED_APPS.remove(plugin.python_path)
            apps.app_configs.pop(plugin.app_name)
            logger.debug(f"{plugin.app_name} is uninstalled")


def install_app(objects: QuerySet | List) -> None:
    if not isinstance(objects, QuerySet):
        objects = [objects]
    apps.apps_ready = apps.models_ready = apps.loading = apps.ready = False
    temp_config, apps.app_configs = apps.app_configs, {}
    python_paths = [plugin.python_path for plugin in objects]
    apps.clear_cache()
    apps.populate(python_paths)
    apps.app_configs.update(temp_config)
    for plugin in objects:
        if plugin.python_path in settings.INSTALLED_APPS:
            continue
        try:
            if plugin.type != TYPE_MISSION_CONTROLLER:
                if not plugin.is_migrated:
                    create_and_apply_migrations(plugin.app_name)
                    plugin.is_migrated = True
                    plugin.save()

                # Deprecated
                # append_to_statics(plugin.app_name)
                plugin_urls = plugin.include_urls()
                if plugin_urls:
                    urls.urlpatterns.append(path(plugin.app_name.lower() + "/", plugin_urls, name=plugin.app_name))
            settings.INSTALLED_APPS.append(plugin.python_path)
            logger.debug(f"{plugin.app_name} is installed")
        except Exception as e:
            plugin.is_enable = False
            plugin.save()
            logger.error(f"Error: {e}. {plugin.app_name} is not installed")
            raise e
