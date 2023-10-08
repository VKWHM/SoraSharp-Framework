from django.urls import re_path

from VehicleManager.views import (VehicleConnectionCreateDeleteView,
                                  VehicleGetUpdateDeleteView,
                                  VehicleListCreateView, vehicle_controlling)

app_name = "vehicles"

urlpatterns = [
    re_path(r'^$', VehicleListCreateView.as_view(), name="list-create-vehicle"),
    re_path(r'^(?P<id>\d+)/?$', VehicleGetUpdateDeleteView.as_view(), name="get-update-delete-vehicle"),
    re_path(r'^(?P<id>\d+)/connection/?$', VehicleConnectionCreateDeleteView.as_view(), name="connect-vehicle"),
    re_path(r'^(?P<id>\d+)/command/?$', vehicle_controlling, name="connect-vehicle"),
]
