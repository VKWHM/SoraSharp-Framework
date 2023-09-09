import re
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from rest_framework.authtoken.models import Token


class DroneStatusConsumer(AsyncJsonWebsocketConsumer):
    GROUP_NAME = "vehicle_status_group_"

    async def connect(self):
        await self.authenticate(self.scope['query_string'].decode('utf-8'))
        vehicle_id = self.scope['url_route']['kwargs']['vehicle_id']
        if self.scope['user']:
            await self.channel_layer.group_add(self.GROUP_NAME + str(vehicle_id), self.channel_name)
            await self.accept()
        else:
            await self.close()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.GROUP_NAME, self.channel_name)

    async def send_status(self, event):
        await self.send_json(content=event['text'])

    @database_sync_to_async
    def authenticate(self, query_string):
        try:
            token_key = re.search(r"token=([a-z0-9]+)&?", query_string).group(1)
            token = Token.objects.get(key=token_key)
            self.scope['user'] = token.user
        except:
            self.scope['user'] = None
