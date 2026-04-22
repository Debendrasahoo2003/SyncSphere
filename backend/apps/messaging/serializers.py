from rest_framework import serializers
from apps.users.serializers import UserSerializer
from .models import Message, MessageFile, MessageReaction, DirectConversation


class MessageFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = MessageFile
        fields = ['id', 'file', 'filename', 'file_size', 'content_type', 'uploaded_at']


class MessageReactionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = MessageReaction
        fields = ['id', 'user', 'emoji']


class MessageSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)
    files = MessageFileSerializer(many=True, read_only=True)
    reactions = MessageReactionSerializer(many=True, read_only=True)
    read_by = serializers.SerializerMethodField()
    reply_count = serializers.SerializerMethodField()
    parent_id = serializers.UUIDField(required=False, allow_null=True, write_only=True)

    class Meta:
        model = Message
        fields = ['id', 'sender', 'content', 'files', 'reactions', 'read_by',
                  'is_edited', 'is_pinned', 'parent_id', 'reply_count',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'sender', 'is_edited', 'is_pinned', 'created_at', 'updated_at']

    def get_read_by(self, obj):
        return list(obj.read_receipts.values_list('user_id', flat=True))

    def get_reply_count(self, obj):
        return obj.replies.count()


class DirectConversationSerializer(serializers.ModelSerializer):
    participants = UserSerializer(many=True, read_only=True)
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = DirectConversation
        fields = ['id', 'participants', 'last_message', 'created_at']

    def get_last_message(self, obj):
        msg = obj.messages.last()
        return MessageSerializer(msg).data if msg else None
