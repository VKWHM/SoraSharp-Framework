from .middleware import PUBLICLY_ACCESSIBLE_FUNCTIONS
from functools import wraps

from django.contrib.auth.decorators import user_passes_test
from django.contrib.auth.mixins import UserPassesTestMixin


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
    publicly_accessible_endpoit = None
