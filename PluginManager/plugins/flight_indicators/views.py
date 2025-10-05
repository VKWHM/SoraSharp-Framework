import os

from django.http import Http404, HttpRequest, HttpResponse

from SoraSharp.utils.decorators import publicly_accessible

from . import JS_ASSET


@publicly_accessible
def serve_js(request: HttpRequest) -> HttpResponse | Http404:
    if os.path.exists(JS_ASSET):
        with open(JS_ASSET, "r") as f:
            return HttpResponse(f.read(), content_type="application/javascript")
    return Http404()
