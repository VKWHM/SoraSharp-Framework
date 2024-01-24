from django.http import HttpRequest, HttpResponse
from django.shortcuts import redirect

from SoraSharp.utils.decorators import publicly_accessible


@publicly_accessible
def react_view(request: HttpRequest, *args, **kwargs) -> HttpResponse:
    return redirect("/static/index.html")
