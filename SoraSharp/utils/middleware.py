from typing import Callable, List

from django.conf import settings
from django.http import (HttpRequest, HttpResponse, HttpResponseForbidden,
                         HttpResponseRedirect)
from django.shortcuts import redirect, reverse
from django.utils.deprecation import MiddlewareMixin


class PasswordResetMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request: HttpRequest, *args, **kwargs) -> HttpResponseRedirect | HttpResponse:
        if request.user.is_authenticated and request.user.password_reset:
            if request.path not in [reverse('logout'), reverse("main:password_reset_page")]:
                return redirect(reverse("main:password_reset_page"))
        return self.get_response(request)


PUBLICLY_ACCESSIBLE_FUNCTIONS: List = []


class ForceAuthenticationMiddleware(MiddlewareMixin):
    @staticmethod
    def process_view(request: HttpRequest, view_func: Callable, view_args,
                     view_kwargs) -> HttpResponseForbidden | None:
        if request.user.is_authenticated:
            return None
        else:
            if hasattr(view_func, 'view_class'):
                if hasattr(view_func.view_class, 'publicly_accessible_endpoint'):
                    return None
            else:
                if view_func in PUBLICLY_ACCESSIBLE_FUNCTIONS:
                    return None
            return HttpResponseForbidden()
