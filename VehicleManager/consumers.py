from json import JSONDecodeError
from typing import Union

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from SoraSharp.models import User
from VehicleManager.models import VehicleModel


class VehicleStatusConsumer(AsyncJsonWebsocketConsumer):
    """
    VehicleStatusConsumer is a subclass of AsyncJsonWebsocketConsumer that provides methods for managing vehicle status.
    """
    def __init__(self, *args, **kwargs):
        """
        VehicleStatusConsumer is a subclass of AsyncJsonWebsocketConsumer that provides methods for managing vehicle status.
        """
        super().__init__(args, kwargs)
        self.controller = None

    @database_sync_to_async
    def _get_controller(self, id_):
        try:
            self.controller = VehicleModel.objects.get(id=id_).get_controller()
        except VehicleModel.DoesNotExist:
            pass

    async def connect(self) -> None:
        """
        Connect to the websocket. If the user is authenticated and the controller is connected, add the channel to the group and accept the connection.
        """
        user: Union[User, None] = self.scope['user']
        vehicle_id = self.scope['url_route']['kwargs']['vehicle_id']
        await self._get_controller(vehicle_id)
        if user is not None and user.is_authenticated and self.controller is not None:
            if self.controller.connected:
                await self.channel_layer.group_add(self.controller.group_name, self.channel_name)
                await self.accept()
                return

        await self.close()
        return None

    async def disconnect(self, close_code):
        """
        Disconnect from the websocket. If the controller is not None, discard the channel from the group.

        Args:
            close_code: The close code for the disconnection.
        """
        if self.controller is not None:
            await self.channel_layer.group_discard(self.controller.group_name, self.channel_name)

    async def receive(self, text_data=None, *args, **kwargs):
        """
        Receive a message from the websocket. If the message is a JSON object with a "get" key and a value of "modes", send the available modes.

        Args:
            text_data: The text data received from the websocket.
        """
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

    async def notifier(self, event):
        """
        Send a notification to the websocket.

        Args:
            event: The event to be sent.
        """
        await self.send_json(content=event['text'])

    async def terminate(self, *args, **kwargs):
        """
        Terminate the websocket connection.
        """
        await self.close()
