from rest_framework import serializers
from .models import Channel


class ChannelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Channel
        fields = ['id', 'team', 'name', 'description', 'is_private', 'created_at']
        read_only_fields = ['id', 'created_at']

    def create(self, validated_data):
        channel = Channel.objects.create(
            created_by=self.context['request'].user, **validated_data
        )
        from .models import ChannelMember
        ChannelMember.objects.create(channel=channel, user=self.context['request'].user)
        return channel
