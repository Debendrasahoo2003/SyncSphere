from django.urls import path
from .views import ChannelListCreateView, ChannelDetailView, join_channel

urlpatterns = [
    path('teams/<uuid:team_id>/channels/', ChannelListCreateView.as_view(), name='channel-list'),
    path('<uuid:pk>/', ChannelDetailView.as_view(), name='channel-detail'),
    path('<uuid:channel_id>/join/', join_channel, name='channel-join'),
]
