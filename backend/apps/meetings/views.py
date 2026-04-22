from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import Meeting, MeetingParticipant
from .serializers import MeetingSerializer


class MeetingListCreateView(generics.ListCreateAPIView):
    serializer_class = MeetingSerializer

    def get_queryset(self):
        return Meeting.objects.filter(team__members__user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(host=self.request.user)


class MeetingDetailView(generics.RetrieveAPIView):
    serializer_class = MeetingSerializer
    lookup_field = 'room_id'
    queryset = Meeting.objects.all()


@api_view(['POST'])
def join_meeting(request, room_id):
    meeting = get_object_or_404(Meeting, room_id=room_id)
    if meeting.status == 'ended':
        return Response({'detail': 'Meeting has ended.'}, status=400)

    if meeting.status == 'scheduled':
        meeting.status = 'active'
        meeting.started_at = timezone.now()
        meeting.save()

    participant, _ = MeetingParticipant.objects.get_or_create(meeting=meeting, user=request.user)
    participant.left_at = None
    participant.save()
    return Response(MeetingSerializer(meeting).data)


@api_view(['POST'])
def leave_meeting(request, room_id):
    meeting = get_object_or_404(Meeting, room_id=room_id)
    MeetingParticipant.objects.filter(meeting=meeting, user=request.user).update(
        left_at=timezone.now()
    )
    # End meeting if host leaves
    if meeting.host == request.user:
        meeting.status = 'ended'
        meeting.ended_at = timezone.now()
        meeting.save()
    return Response({'detail': 'Left meeting.'})


@api_view(['PATCH'])
def toggle_media(request, room_id):
    meeting = get_object_or_404(Meeting, room_id=room_id)
    participant = get_object_or_404(MeetingParticipant, meeting=meeting, user=request.user)
    if 'is_muted' in request.data:
        participant.is_muted = request.data['is_muted']
    if 'video_enabled' in request.data:
        participant.video_enabled = request.data['video_enabled']
    participant.save()
    return Response({'is_muted': participant.is_muted, 'video_enabled': participant.video_enabled})
