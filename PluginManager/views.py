from django.http import HttpResponse
from django.shortcuts import render

from PluginManager.models import Plugin
from PluginManager.utils.app_installer import install_app, uninstall_app
from SoraSharp.utils import superuser_required
from django.shortcuts import get_object_or_404


@superuser_required
def enable_plugin(request, app_name):
    plugin = get_object_or_404(Plugin, app_name=app_name)
    if not plugin.is_enable:
        install_app(plugin)
        plugin.is_enable = True
        plugin.save()
        return HttpResponse("Plugin has been enabled successful", status=204)
    else:
        return HttpResponse("The plugin already enabled", status=409)


@superuser_required
def disable_plugin(request, app_name):
    plugin = get_object_or_404(Plugin, app_name=app_name)
    if plugin.is_enable:
        uninstall_app(plugin)
        plugin.is_enable = False
        plugin.save()
        return HttpResponse("Plugin has been disabled successful", status=204)
    else:
        return HttpResponse("The plugin already disabled", status=409)
