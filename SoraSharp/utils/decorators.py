from functools import wraps
from typing import Callable

from django.contrib.auth.mixins import UserPassesTestMixin
from django.core.exceptions import PermissionDenied

# from ..types import PagePart
# from .context_processors import CONTEXTS
from .middleware import PUBLICLY_ACCESSIBLE_FUNCTIONS


class SuperuserRequiredMixin(UserPassesTestMixin):
    def test_func(self):
        return self.request.user.is_superuser

    def handle_no_permission(self):
        raise PermissionDenied()


def superuser_required(view_func: Callable) -> Callable:
    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        if not request.user.is_superuser:
            raise PermissionDenied()
        return view_func(request, *args, **kwargs)

    return _wrapped_view


# def check_superuser(view_func):
#     @wraps(view_func)
#     def _view_wraps(request, *args, **kwargs):
#         if request.user.is_superuser:
#             return view_func(request, *args, **kwargs)
#         return ''


def publicly_accessible(view_func):
    PUBLICLY_ACCESSIBLE_FUNCTIONS.append(view_func)
    return view_func


class PubliclyAccessibleMixin:
    publicly_accessible_endpoint = None

# def render_to(part: PagePart, uri: str) -> Callable:
#     def decorator(view_func):
#         contexts_uri = CONTEXTS.get(uri, {})
#         contexts_uri_parts = contexts_uri.get(part, [])
#         contexts_uri_parts.append(view_func)
#         contexts_uri[part] = contexts_uri_parts
#         CONTEXTS[uri] = contexts_uri
#
#     return decorator
