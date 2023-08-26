from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.forms import SetPasswordForm
from django.contrib.auth.mixins import LoginRequiredMixin
from django.contrib.auth.views import LoginView, LogoutView
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import redirect, render, reverse
from django.views import View
from django.views.decorators.csrf import requires_csrf_token
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from PluginManager.models import Plugin

from .forms import CustomUserCreationForm
from .models import User
from .utils.decorators import PubliclyAccessibleMixin, SuperuserRequiredMixin, publicly_accessible


def dashboard(request: HttpRequest):
    plugins = Plugin.objects.all()
    users = User.objects.all()
    context = {
        "users": users,
        "plugins": plugins
    }
    return render(request, 'dashboard.html', context)


@publicly_accessible
def get_csrf_token(request: HttpRequest) -> JsonResponse:
    return JsonResponse({"csrftoken": get_token(request)})


class SignIn(PubliclyAccessibleMixin, APIView):
    @staticmethod
    @requires_csrf_token
    def post(request, *args, **kwargs):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return Response({"message": "Login successful"}, status=status.HTTP_200_OK)
        else:
            return Response({"message": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)


class SignOut(PubliclyAccessibleMixin, APIView):
    @staticmethod
    @requires_csrf_token
    def get(request: Request, *args, **kwargs):
        logout(request)
        return Response({"success": True}, status=status.HTTP_200_OK)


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
