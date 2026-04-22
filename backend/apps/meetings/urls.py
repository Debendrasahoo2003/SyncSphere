from django.urls import path
from .views import MeetingListCreateView, MeetingDetailView, join_meeting, leave_meeting, toggle_media

urlpatterns = [
    path('', MeetingListCreateView.as_view(), name='meeting-list'),
    path('<str:room_id>/', MeetingDetailView.as_view(), name='meeting-detail'),
    path('<str:room_id>/join/', join_meeting, name='meeting-join'),
    path('<str:room_id>/leave/', leave_meeting, name='meeting-leave'),
    path('<str:room_id>/media/', toggle_media, name='meeting-media'),
]
