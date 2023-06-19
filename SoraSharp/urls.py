from django.urls import path
from django.contrib.auth import views as auth_views
from .views import dashboard
from django.urls.base import reverse_lazy

app_name = 'main'

urlpatterns = [
    path("", dashboard, name='dashboard_page'),
    path("login", auth_views.LoginView.as_view(next_page='/', redirect_authenticated_user=True, template_name='login.html'), name='login_page'),
    path("logout", auth_views.LogoutView.as_view(next_page=reverse_lazy("main:login_page")), name='logout_page'),
]
