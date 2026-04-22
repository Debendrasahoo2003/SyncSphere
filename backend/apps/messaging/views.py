from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.pagination import CursorPagination
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.db.models import Q
from apps.channels.models import Channel
from .models import Message, MessageFile, MessageReaction, DirectConversation, MessageReadReceipt, ChannelReadStatus
from .serializers import MessageSerializer, DirectConversationSerializer

User = get_user_model()


class MessageCursorPagination(CursorPagination):
    ordering = 'created_at'
    page_size = 50


class ChannelMessagesView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    pagination_class = MessageCursorPagination

    def get_queryset(self):
        channel = get_object_or_404(Channel, id=self.kwargs['channel_id'],
                                    members__user=self.request.user)
        qs = channel.messages.filter(parent=None).select_related('sender').prefetch_related(
            'files', 'read_receipts', 'reactions__user', 'replies')
        # Search support
        q = self.request.query_params.get('q')
        if q:
            qs = qs.filter(content__icontains=q)
        return qs

    def perform_create(self, serializer):
        channel = get_object_or_404(Channel, id=self.kwargs['channel_id'],
                                    members__user=self.request.user)
        message = serializer.save(sender=self.request.user, channel=channel)
        self._handle_files(message)
        # Update read status for sender
        ChannelReadStatus.objects.update_or_create(channel=channel, user=self.request.user)

    def _handle_files(self, message):
        for f in self.request.FILES.getlist('files'):
            MessageFile.objects.create(
                message=message, file=f, filename=f.name,
                file_size=f.size, content_type=f.content_type
            )


@api_view(['GET'])
def channel_unread_count(request, channel_id):
    channel = get_object_or_404(Channel, id=channel_id, members__user=request.user)
    status_obj = ChannelReadStatus.objects.filter(channel=channel, user=request.user).first()
    if not status_obj:
        count = channel.messages.count()
    else:
        count = channel.messages.filter(created_at__gt=status_obj.last_read_at).count()
    return Response({'unread': count})


@api_view(['POST'])
def mark_channel_read(request, channel_id):
    channel = get_object_or_404(Channel, id=channel_id, members__user=request.user)
    ChannelReadStatus.objects.update_or_create(channel=channel, user=request.user)
    return Response({'detail': 'Marked as read.'})


@api_view(['GET'])
def thread_replies(request, message_id):
    message = get_object_or_404(Message, id=message_id)
    replies = message.replies.select_related('sender').prefetch_related('files', 'reactions__user')
    return Response(MessageSerializer(replies, many=True).data)


@api_view(['POST'])
def reply_to_message(request, message_id):
    parent = get_object_or_404(Message, id=message_id)
    content = request.data.get('content', '').strip()
    if not content:
        return Response({'detail': 'Content required.'}, status=400)
    reply = Message.objects.create(
        sender=request.user, content=content, parent=parent,
        channel=parent.channel, conversation=parent.conversation
    )
    return Response(MessageSerializer(reply).data, status=201)


@api_view(['PATCH'])
def edit_message(request, message_id):
    message = get_object_or_404(Message, id=message_id, sender=request.user)
    content = request.data.get('content', '').strip()
    if not content:
        return Response({'detail': 'Content required.'}, status=400)
    message.content = content
    message.is_edited = True
    message.save()
    return Response(MessageSerializer(message).data)


@api_view(['DELETE'])
def delete_message(request, message_id):
    message = get_object_or_404(Message, id=message_id, sender=request.user)
    message.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
def toggle_reaction(request, message_id):
    message = get_object_or_404(Message, id=message_id)
    emoji = request.data.get('emoji', '').strip()
    if not emoji:
        return Response({'detail': 'Emoji required.'}, status=400)
    reaction, created = MessageReaction.objects.get_or_create(
        message=message, user=request.user, emoji=emoji
    )
    if not created:
        reaction.delete()
        return Response({'action': 'removed'})
    return Response({'action': 'added'}, status=201)


@api_view(['POST'])
def toggle_pin(request, message_id):
    message = get_object_or_404(Message, id=message_id)
    message.is_pinned = not message.is_pinned
    message.save()
    return Response({'is_pinned': message.is_pinned})


@api_view(['GET'])
def pinned_messages(request, channel_id):
    channel = get_object_or_404(Channel, id=channel_id, members__user=request.user)
    msgs = channel.messages.filter(is_pinned=True).select_related('sender')
    return Response(MessageSerializer(msgs, many=True).data)


class DMConversationListView(generics.ListAPIView):
    serializer_class = DirectConversationSerializer

    def get_queryset(self):
        return DirectConversation.objects.filter(participants=self.request.user)


@api_view(['POST'])
def get_or_create_dm(request):
    user_id = request.data.get('user_id')
    other_user = get_object_or_404(User, id=user_id)
    conv, _ = DirectConversation.get_or_create_dm(request.user, other_user)
    return Response(DirectConversationSerializer(conv).data)


class DMMessagesView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    pagination_class = MessageCursorPagination

    def get_queryset(self):
        conv = get_object_or_404(DirectConversation, id=self.kwargs['conv_id'],
                                 participants=self.request.user)
        return conv.messages.filter(parent=None).select_related('sender').prefetch_related(
            'files', 'read_receipts', 'reactions__user')

    def perform_create(self, serializer):
        conv = get_object_or_404(DirectConversation, id=self.kwargs['conv_id'],
                                 participants=self.request.user)
        message = serializer.save(sender=self.request.user, conversation=conv)
        for f in self.request.FILES.getlist('files'):
            MessageFile.objects.create(
                message=message, file=f, filename=f.name,
                file_size=f.size, content_type=f.content_type
            )


@api_view(['POST'])
def mark_read(request, message_id):
    message = get_object_or_404(Message, id=message_id)
    MessageReadReceipt.objects.get_or_create(message=message, user=request.user)
    return Response({'detail': 'Marked as read.'})
