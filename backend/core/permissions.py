from rest_framework.permissions import BasePermission
from apps.teams.models import TeamMember


class IsTeamMember(BasePermission):
    def has_object_permission(self, request, view, obj):
        team = getattr(obj, 'team', obj)
        return TeamMember.objects.filter(team=team, user=request.user).exists()


class IsTeamAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        team = getattr(obj, 'team', obj)
        return TeamMember.objects.filter(
            team=team, user=request.user, role__in=['owner', 'admin']
        ).exists()
