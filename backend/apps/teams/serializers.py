from rest_framework import serializers
from apps.users.serializers import UserSerializer
from .models import Team, TeamMember


class TeamMemberSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = TeamMember
        fields = ['id', 'user', 'role', 'joined_at']


class TeamSerializer(serializers.ModelSerializer):
    member_count = serializers.SerializerMethodField()
    my_role = serializers.SerializerMethodField()

    class Meta:
        model = Team
        fields = ['id', 'name', 'description', 'avatar', 'invite_code',
                  'member_count', 'my_role', 'created_at']
        read_only_fields = ['id', 'invite_code', 'created_at']

    def get_member_count(self, obj):
        return obj.members.count()

    def get_my_role(self, obj):
        request = self.context.get('request')
        if request:
            member = obj.members.filter(user=request.user).first()
            return member.role if member else None
        return None

    def create(self, validated_data):
        team = Team.objects.create(created_by=self.context['request'].user, **validated_data)
        TeamMember.objects.create(team=team, user=self.context['request'].user, role='owner')
        return team


class InviteMemberSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=['admin', 'member'], default='member')
