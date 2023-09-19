from typing import Union

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from SoraSharp.models import User
from VehicleManager.models import VehicleModel


class DroneStatusConsumer(AsyncJsonWebsocketConsumer):
    GROUP_NAME = "vehicle_status_group_"

    def __init__(self, *args, **kwargs):
        super().__init__(args, kwargs)
        self.controller = None

    @database_sync_to_async
    def get_controller(self, id_):
        try:
            self.controller = VehicleModel.objects.get(id=id_).get_controller()
        except VehicleModel.DoesNotExist:
            pass

    async def connect(self):
        user: Union[User, None] = self.scope['user']
        vehicle_id = self.scope['url_route']['kwargs']['vehicle_id']
        await self.get_controller(vehicle_id)
        if user is not None and user.is_authenticated and self.controller is not None:
            if self.controller.connected:
                await self.channel_layer.group_add(self.GROUP_NAME + str(vehicle_id), self.channel_name)
                await self.accept()
                await self.send_json({
                    "type": "modes",
                    "payload": list(self.controller.vehicle._mode_mapping.keys()),
                })
                return

        await self.close()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.GROUP_NAME, self.channel_name)

    async def send_ready_state(self, event):
        await self.send_json(content={
            "type": "ready_state",
            "payload": event['text'],
        })

    async def send_log(self, event):
        await self.send_json(content={
            "type": "log",
            "payload": event['text'],
        })

    async def send_status(self, event):
        await self.send_json(content={
            "type": "status",
            "payload": event['text'],
        })

    async def terminate(self, *args, **kwargs):
        await self.close()
