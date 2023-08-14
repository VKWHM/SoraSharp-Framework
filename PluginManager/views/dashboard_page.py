from django.http import HttpRequest
from django.template.loader import render_to_string
from django.urls import reverse_lazy

from SoraSharp.utils.context_processors import render_to

from ..models import Plugin


@render_to('tabs', reverse_lazy('main:dashboard_page'))
def dashboard_tab(request: HttpRequest) -> str:
    plugins = Plugin.objects.all()
    return render_to_string('dashboard_tab.html', {
        'plugins': plugins,
        'user': request.user
    })


@render_to('scripts', reverse_lazy('main:dashboard_page'))
def dashboard_tab_scripts(*args, **kwargs) -> str:
    return "PluginManager/js/dashboard_tab.js"
