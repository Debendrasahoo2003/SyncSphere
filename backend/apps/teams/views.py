from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from core.permissions import IsTeamAdmin
from .models import Team, TeamMember
from .serializers import TeamSerializer, TeamMemberSerializer, InviteMemberSerializer

User = get_user_model()


class TeamListCreateView(generics.ListCreateAPIView):
    serializer_class = TeamSerializer

    def get_queryset(self):
        return Team.objects.filter(members__user=self.request.user).distinct().prefetch_related('members')


class TeamDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TeamSerializer

    def get_queryset(self):
        return Team.objects.filter(members__user=self.request.user).distinct().prefetch_related('members')


class TeamMembersView(generics.ListAPIView):
    serializer_class = TeamMemberSerializer

    def get_queryset(self):
        team = get_object_or_404(Team, id=self.kwargs['team_id'], members__user=self.request.user)
        return team.members.select_related('user')


@api_view(['POST'])
def invite_member(request, team_id):
    team = get_object_or_404(Team, id=team_id)
    if not TeamMember.objects.filter(team=team, user=request.user, role__in=['owner', 'admin']).exists():
        return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    serializer = InviteMemberSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = get_object_or_404(User, email=serializer.validated_data['email'])
    member, created = TeamMember.objects.get_or_create(
        team=team, user=user,
        defaults={'role': serializer.validated_data['role']}
    )
    if not created:
        return Response({'detail': 'User is already a member.'}, status=status.HTTP_400_BAD_REQUEST)
    return Response(TeamMemberSerializer(member).data, status=status.HTTP_201_CREATED)


@api_view(['POST'])
def join_via_invite(request, invite_code):
    team = get_object_or_404(Team, invite_code=invite_code)
    member, created = TeamMember.objects.get_or_create(team=team, user=request.user)
    if not created:
        return Response({'detail': 'Already a member.'}, status=status.HTTP_400_BAD_REQUEST)
    return Response(TeamSerializer(team, context={'request': request}).data)


@api_view(['PATCH'])
def update_member_role(request, team_id, user_id):
    team = get_object_or_404(Team, id=team_id)
    if not TeamMember.objects.filter(team=team, user=request.user, role__in=['owner', 'admin']).exists():
        return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
    member = get_object_or_404(TeamMember, team=team, user_id=user_id)
    role = request.data.get('role')
    if role not in ['admin', 'member']:
        return Response({'detail': 'Invalid role.'}, status=status.HTTP_400_BAD_REQUEST)
    member.role = role
    member.save()
    return Response(TeamMemberSerializer(member).data)
