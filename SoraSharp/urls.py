from django.contrib.auth import views as auth_views
from django.urls import re_path
from django.urls.base import reverse_lazy

from .forms import CustomAuthenticationForm
from .views import PasswordResetView, SignIn, SignOut, UserRegister, dashboard, get_csrf_token

app_name = 'main'

urlpatterns = [
    re_path("^get_csrf_token/?$", get_csrf_token, name="csrf_token"),
    re_path(r"^user/register/?$", UserRegister.as_view(), name="user_register_page"),
    re_path(r"^user/password_reset/?$", PasswordResetView.as_view(), name="password_reset_page"),
    re_path(r"^login/?$", SignIn.as_view(), name='login_page'),
    re_path(r"^logout/?$", SignOut.as_view(), name='logout_page'),
]
