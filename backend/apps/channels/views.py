from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db import models
from apps.teams.models import TeamMember
from .models import Channel, ChannelMember
from .serializers import ChannelSerializer


class ChannelListCreateView(generics.ListCreateAPIView):
    serializer_class = ChannelSerializer

    def get_queryset(self):
        team_id = self.kwargs['team_id']
        return Channel.objects.filter(team_id=team_id).filter(
            models.Q(is_private=False) |
            models.Q(members__user=self.request.user)
        ).distinct()

    def perform_create(self, serializer):
        team_id = self.kwargs['team_id']
        get_object_or_404(TeamMember, team_id=team_id, user=self.request.user)
        serializer.save(team_id=team_id)


class ChannelDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ChannelSerializer

    def get_queryset(self):
        return Channel.objects.filter(members__user=self.request.user)


@api_view(['POST'])
def join_channel(request, channel_id):
    channel = get_object_or_404(Channel, id=channel_id)
    if channel.is_private:
        return Response({'detail': 'Cannot join private channel directly.'}, status=403)
    ChannelMember.objects.get_or_create(channel=channel, user=request.user)
    return Response({'detail': 'Joined channel.'})
