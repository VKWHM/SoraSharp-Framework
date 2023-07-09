from django.contrib.auth import views as auth_views
from django.urls import path
from django.urls.base import reverse_lazy

from .forms import CustomAuthenticationForm
from .views import PasswordResetView, UserRegister, dashboard

app_name = 'main'

urlpatterns = [
    path("", dashboard, name='dashboard_page'),
    path("user/register", UserRegister.as_view(), name="user_register_page"),
    path("user/password_reset", PasswordResetView.as_view(), name="password_reset_page"),
    path("login", auth_views.LoginView.as_view(authentication_form=CustomAuthenticationForm, next_page='/', redirect_authenticated_user=True, template_name='login.html'), name='login_page'),
    path("logout", auth_views.LogoutView.as_view(next_page=reverse_lazy("main:login_page")), name='logout_page'),
]
