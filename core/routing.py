from django.urls import re_path

from VehicleManager import consumers

websocket_urlpatterns = [
    re_path(r'ws/vehicles/(?P<vehicle_id>\d+)/status/?$', consumers.VehicleStatusConsumer.as_asgi()),
]