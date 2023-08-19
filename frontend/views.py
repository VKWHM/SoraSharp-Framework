from django.http import HttpRequest
from django.shortcuts import render

from SoraSharp.utils.decorators import publicly_accessible


@publicly_accessible
def react_view(request: HttpRequest):
    return render(request, "index.html")
