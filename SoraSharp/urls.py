from django.urls import re_path

from .views import (SelfUserGetUpdateView, SignIn, SignOut,
                    UserGetUpdateDeleteView, UsersListCreateView,
                    get_csrf_token)

app_name = 'main'

urlpatterns = [
    re_path(r"^get_csrf_token/?$", get_csrf_token, name="csrf_token"),
    re_path(r"^users/?$", UsersListCreateView.as_view(), name="list-create-user"),
    re_path(r"^users/self/?$", SelfUserGetUpdateView.as_view(), name="self-user"),
    re_path(r"^users/(?P<id>\d+)/?$", UserGetUpdateDeleteView.as_view(), name="get-update-delete-user"),
    re_path(r"^login/?$", SignIn.as_view(), name='login'),
    re_path(r"^logout/?$", SignOut.as_view(), name='logout'),
]
