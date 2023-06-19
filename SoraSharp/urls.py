from django.urls import path
from django.contrib.auth import views as auth_views
from .views import dashboard

app_name = 'main'

urlpatterns = [
    path("", dashboard, name='dashboard_page'),
    path("login", auth_views.LoginView.as_view(template_name='login.html'), name='login_page'),
]
