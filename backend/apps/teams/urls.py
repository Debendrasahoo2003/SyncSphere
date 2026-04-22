from django.urls import path
from .views import (TeamListCreateView, TeamDetailView, TeamMembersView,
                    invite_member, join_via_invite, update_member_role)

urlpatterns = [
    path('', TeamListCreateView.as_view(), name='team-list'),
    path('<uuid:pk>/', TeamDetailView.as_view(), name='team-detail'),
    path('<uuid:team_id>/members/', TeamMembersView.as_view(), name='team-members'),
    path('<uuid:team_id>/invite/', invite_member, name='team-invite'),
    path('<uuid:team_id>/members/<uuid:user_id>/role/', update_member_role, name='update-role'),
    path('join/<str:invite_code>/', join_via_invite, name='join-team'),
]
