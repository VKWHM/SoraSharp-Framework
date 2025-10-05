from django.urls import re_path

from .views import serve_js

app_name = "flight_indicators"
urlpatterns = [
    re_path("^js/?$", serve_js, name="js")
]
