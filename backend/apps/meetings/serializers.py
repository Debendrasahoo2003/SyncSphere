from rest_framework import serializers
from apps.users.serializers import UserSerializer
from .models import Meeting, MeetingParticipant


class MeetingParticipantSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = MeetingParticipant
        fields = ['id', 'user', 'joined_at', 'left_at', 'is_muted', 'video_enabled']


class MeetingSerializer(serializers.ModelSerializer):
    host = UserSerializer(read_only=True)
    participants = MeetingParticipantSerializer(many=True, read_only=True)

    class Meta:
        model = Meeting
        fields = ['id', 'title', 'team', 'host', 'room_id', 'status',
                  'scheduled_at', 'started_at', 'ended_at', 'participants', 'created_at']
        read_only_fields = ['id', 'host', 'room_id', 'status', 'started_at', 'ended_at', 'created_at']
