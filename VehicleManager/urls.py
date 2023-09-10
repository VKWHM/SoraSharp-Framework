from django.urls import re_path

from VehicleManager.views import (VehicleGetUpdateDeleteView,
                                  VehicleListCreateView, connect_to_vehicle)

app_name = "vehicles"

urlpatterns = [
    re_path(r'^$', VehicleListCreateView.as_view(), name="list-create-vehicle"),
    re_path(r'^(?P<id>\d+)/?$', VehicleGetUpdateDeleteView.as_view(), name="get-update-delete-vehicle"),
    re_path(r'^(?P<id>\d+)/connect/?$', connect_to_vehicle, name="connect-vehicle"),
]
