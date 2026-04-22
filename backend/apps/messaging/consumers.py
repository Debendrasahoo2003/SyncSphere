"""
WebSocket consumer for real-time chat.
Handles channel messages, DMs, typing indicators, and read receipts.
"""
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        if isinstance(self.scope['user'], AnonymousUser):
            await self.close()
            return

        self.user = self.scope['user']
        self.room_type = self.scope['url_route']['kwargs']['room_type']
        self.room_id = self.scope['url_route']['kwargs']['room_id']
        self.room_group = f'chat_{self.room_type}_{self.room_id}'

        # Verify access
        if not await self.has_access():
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        if hasattr(self, 'room_group'):
            await self.channel_layer.group_discard(self.room_group, self.channel_name)
            await self.broadcast_typing(False)

    async def receive(self, text_data=None, bytes_data=None):
        data = json.loads(text_data)
        msg_type = data.get('type')

        handlers = {
            'message': self.handle_message,
            'typing': self.handle_typing,
            'read': self.handle_read,
        }
        handler = handlers.get(msg_type)
        if handler:
            await handler(data)

    async def handle_message(self, data):
        content = data.get('content', '').strip()
        if not content:
            return

        message = await self.save_message(content)
        await self.channel_layer.group_send(self.room_group, {
            'type': 'chat_message',
            'message': message,
        })
        # Process @mentions async
        await self.process_mentions(message['id'])

    async def handle_typing(self, data):
        is_typing = data.get('is_typing', False)
        await self.broadcast_typing(is_typing)

    async def handle_read(self, data):
        message_id = data.get('message_id')
        if message_id:
            await self.mark_message_read(message_id)
            await self.channel_layer.group_send(self.room_group, {
                'type': 'read_receipt',
                'message_id': message_id,
                'user_id': str(self.user.id),
            })

    async def broadcast_typing(self, is_typing):
        await self.channel_layer.group_send(self.room_group, {
            'type': 'typing_indicator',
            'user_id': str(self.user.id),
            'username': self.user.username,
            'is_typing': is_typing,
        })

    # --- Channel layer event handlers ---

    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message',
            'message': event['message'],
        }))

    async def typing_indicator(self, event):
        if event['user_id'] != str(self.user.id):
            await self.send(text_data=json.dumps({
                'type': 'typing',
                'user_id': event['user_id'],
                'username': event['username'],
                'is_typing': event['is_typing'],
            }))

    async def read_receipt(self, event):
        await self.send(text_data=json.dumps({
            'type': 'read',
            'message_id': event['message_id'],
            'user_id': event['user_id'],
        }))

    # --- DB helpers ---

    @database_sync_to_async
    def has_access(self):
        if self.room_type == 'channel':
            from apps.channels.models import ChannelMember
            return ChannelMember.objects.filter(
                channel_id=self.room_id, user=self.user
            ).exists()
        else:  # dm
            from apps.messaging.models import DirectConversation
            return DirectConversation.objects.filter(
                id=self.room_id, participants=self.user
            ).exists()

    @database_sync_to_async
    def save_message(self, content):
        from apps.messaging.models import Message
        from apps.messaging.serializers import MessageSerializer

        kwargs = {'sender': self.user, 'content': content}
        if self.room_type == 'channel':
            kwargs['channel_id'] = self.room_id
        else:
            kwargs['conversation_id'] = self.room_id

        message = Message.objects.create(**kwargs)
        return MessageSerializer(message).data

    @database_sync_to_async
    def mark_message_read(self, message_id):
        from apps.messaging.models import Message, MessageReadReceipt
        try:
            message = Message.objects.get(id=message_id)
            MessageReadReceipt.objects.get_or_create(message=message, user=self.user)
        except Message.DoesNotExist:
            pass

    @database_sync_to_async
    def process_mentions(self, message_id):
        from apps.messaging.models import Message
        from apps.notifications.utils import notify_mentions
        try:
            message = Message.objects.get(id=message_id)
            notify_mentions(message, self.user)
        except Message.DoesNotExist:
            pass
