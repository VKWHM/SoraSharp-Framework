from json import JSONDecodeError
from typing import Union

from asgiref.sync import sync_to_async
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from SoraSharp.models import User
from VehicleManager.models import VehicleModel


class DroneStatusConsumer(AsyncJsonWebsocketConsumer):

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
                await self.channel_layer.group_add(self.controller.group_name, self.channel_name)
                await self.accept()
                return

        await self.close()

    async def disconnect(self, close_code):
        if self.controller is not None:
            await self.channel_layer.group_discard(self.controller.group_name, self.channel_name)

    async def receive(self, text_data=None, *args, **kwargs):
        try:
            content = await self.decode_json(text_data)
        except JSONDecodeError:
            return
        match content:
            case {"get": "modes"}:
                modes = self.controller.available_modes
                if modes is not None:
                    await self.send_json({
                        "type": "modes",
                        "payload": modes,
                    })

    async def send_ready_state(self, event):
        await self.send_json(content={
            "type": "ready_state",
            "payload": event['text'],
        })

    async def send_mission_status(self, event):
        await self.send_json(content={
            "type": "mission",
            "payload": event['text'],
        })

    async def send_modes(self, event):
        print(event['text'])
        await self.send_json(content={
            "type": "modes",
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
