from django.http import HttpRequest, HttpResponse
from django.shortcuts import render

from SoraSharp.utils.decorators import publicly_accessible


@publicly_accessible
def react_view(request: HttpRequest, *args, **kwargs) -> HttpResponse:
    return render(request, "index.html")
