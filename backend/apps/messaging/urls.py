from django.urls import path
from .views import (
    ChannelMessagesView, DMConversationListView, DMMessagesView,
    get_or_create_dm, mark_read, toggle_reaction, toggle_pin,
    pinned_messages, edit_message, delete_message, thread_replies,
    reply_to_message, channel_unread_count, mark_channel_read,
)

urlpatterns = [
    path('channels/<uuid:channel_id>/messages/', ChannelMessagesView.as_view(), name='channel-messages'),
    path('channels/<uuid:channel_id>/unread/', channel_unread_count, name='channel-unread'),
    path('channels/<uuid:channel_id>/read/', mark_channel_read, name='channel-read'),
    path('channels/<uuid:channel_id>/pinned/', pinned_messages, name='pinned-messages'),
    path('dm/', DMConversationListView.as_view(), name='dm-list'),
    path('dm/get-or-create/', get_or_create_dm, name='dm-get-or-create'),
    path('dm/<uuid:conv_id>/messages/', DMMessagesView.as_view(), name='dm-messages'),
    path('messages/<uuid:message_id>/read/', mark_read, name='mark-read'),
    path('messages/<uuid:message_id>/react/', toggle_reaction, name='toggle-reaction'),
    path('messages/<uuid:message_id>/pin/', toggle_pin, name='toggle-pin'),
    path('messages/<uuid:message_id>/edit/', edit_message, name='edit-message'),
    path('messages/<uuid:message_id>/delete/', delete_message, name='delete-message'),
    path('messages/<uuid:message_id>/replies/', thread_replies, name='thread-replies'),
    path('messages/<uuid:message_id>/reply/', reply_to_message, name='reply-to-message'),
]
