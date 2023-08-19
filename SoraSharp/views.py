from django.contrib import messages
from django.contrib.auth.forms import SetPasswordForm
from django.contrib.auth.mixins import LoginRequiredMixin
from django.contrib.auth.views import LoginView, LogoutView
from django.http import HttpRequest
from django.shortcuts import redirect, render, reverse
from django.views import View

from PluginManager.models import Plugin

from .forms import CustomUserCreationForm
from .models import User
from .utils.decorators import PubliclyAccessibleMixin, SuperuserRequiredMixin


def dashboard(request: HttpRequest):
    plugins = Plugin.objects.all()
    users = User.objects.all()
    context = {
        "users": users,
        "plugins": plugins
    }
    return render(request, 'dashboard.html', context)


class SignIn(PubliclyAccessibleMixin, LoginView):
    pass


class SignOut(PubliclyAccessibleMixin, LogoutView):
    pass


class UserRegister(SuperuserRequiredMixin, View):
    def get(self, request: HttpRequest):
        form = CustomUserCreationForm()
        return render(request, "user/register.html", {
            'form': form,
        })

    def post(self, request: HttpRequest):
        form = CustomUserCreationForm(request.POST)
        if form.is_valid():
            user = form.save()
            messages.success(request, f"{user.username} added successfuly.")
            return redirect(reverse("main:dashboard_page"))
        return render(request, "user/register.html", {'form': form})


class PasswordResetView(LoginRequiredMixin, View):
    def get(self, request: HttpRequest):
        form = SetPasswordForm(request.user)
        return render(request, 'user/password_reset.html', {'form': form})

    def post(self, request: HttpRequest):
        form = SetPasswordForm(request.user, request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            user.password_reset = False
            user.save()
            messages.success(request, "Password Change Succuessfuly.")
            return redirect(reverse("main:dashboard_page"))
        return render(request, 'user/password_reset.html', {'form': form})
