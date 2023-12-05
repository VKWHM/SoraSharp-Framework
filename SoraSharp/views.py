# from django.contrib import messages
# from django.contrib.auth.forms import SetPasswordForm
# from django.contrib.auth.mixins import LoginRequiredMixin
# from django.shortcuts import redirect, render
# from django.views import View
# from .forms import CustomUserCreationForm
from django.contrib.auth import authenticate, login, logout
from django.http import HttpRequest, JsonResponse
from django.middleware.csrf import get_token
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.reverse import reverse
from rest_framework.views import APIView

from .models import User
from .serializers import SelfUserSerializer, UserSerializer
from .utils.decorators import (PubliclyAccessibleMixin, SuperuserRequiredMixin,
                               publicly_accessible)


@publicly_accessible
def get_csrf_token(request: HttpRequest) -> JsonResponse:
    return JsonResponse({"csrftoken": get_token(request)})


class SignIn(PubliclyAccessibleMixin, APIView):
    @staticmethod
    def post(request, *args, **kwargs):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return Response({"message": "Login successful", }, status=status.HTTP_200_OK)
        else:
            return Response({"message": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)


class SignOut(PubliclyAccessibleMixin, APIView):
    @staticmethod
    def get(request: Request, *args, **kwargs) -> Response:
        logout(request)
        return Response({"success": True}, status=status.HTTP_200_OK)


class UsersListCreateView(SuperuserRequiredMixin, APIView):
    @staticmethod
    def get(request: Request) -> Response:
        users = User.objects.all()
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)

    @staticmethod
    def post(request: Request) -> Response:
        serializer = UserSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            headers = {
                "Location": reverse("main:get-update-delete-user", kwargs={"id": user.id}, request=request)
            }
            return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserGetUpdateDeleteView(SuperuserRequiredMixin, APIView):

    @staticmethod
    def get_user(id_: int) -> User:
        try:
            return User.objects.get(id=id_)
        except User.DoesNotExist:
            raise NotFound("User not found.")

    def get(self, request: Request, id: int) -> Response:
        user = self.get_user(id)
        return Response(UserSerializer(user).data)

    def put(self, request: Request, id: int) -> Response:
        user = self.get_user(id)
        serializer = UserSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request: Request, id: int) -> Response:
        user = self.get_user(id)
        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SelfUserGetUpdateView(APIView):
    @staticmethod
    def get(request: Request) -> Response:
        serializer = SelfUserSerializer(instance=request.user)
        return Response(serializer.data)

    @staticmethod
    def put(request: Request) -> Response:
        serializer = SelfUserSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# class UserRegister(SuperuserRequiredMixin, View):
#     def get(self, request: HttpRequest):
#         form = CustomUserCreationForm()
#         return render(request, "user/register.html", {
#             'form': form,
#         })
#
#     def post(self, request: HttpRequest):
#         form = CustomUserCreationForm(request.POST)
#         if form.is_valid():
#             user = form.save()
#             messages.success(request, f"{user.username} added successfuly.")
#             return None
#         return render(request, "user/register.html", {'form': form})
#
#
# class PasswordResetView(LoginRequiredMixin, View):
#     def get(self, request: HttpRequest):
#         form = SetPasswordForm(request.user)
#         return render(request, 'user/password_reset.html', {'form': form})
#
#     def post(self, request: HttpRequest):
#         form = SetPasswordForm(request.user, request.POST)
#         if form.is_valid():
#             user = form.save(commit=False)
#             user.reset_password = False
#             user.save()
#             messages.success(request, "Password Change Succuessfuly.")
#             return None
#         return render(request, 'user/password_reset.html', {'form': form})
