from functools import wraps
from typing import Callable

from django.contrib.auth.decorators import user_passes_test
from django.contrib.auth.mixins import UserPassesTestMixin

# from ..types import PagePart
# from .context_processors import CONTEXTS
from .middleware import PUBLICLY_ACCESSIBLE_FUNCTIONS


class SuperuserRequiredMixin(UserPassesTestMixin):
    def test_func(self):
        return self.request.user.is_superuser


def superuser_required(view_func):
    return user_passes_test(lambda user: user.is_superuser)(view_func)


def check_superuser(view_func):
    @wraps(view_func)
    def _view_wraps(request, *args, **kwargs):
        if request.user.is_superuser:
            return view_func(request, *args, **kwargs)
        return ''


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
