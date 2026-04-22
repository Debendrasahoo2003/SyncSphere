"""
Utility to send notifications via WebSocket and optionally email.
"""
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync


def send_notification(user, notification_type, title, body='', data=None, send_email=False):
    from .models import Notification
    notif = Notification.objects.create(
        recipient=user,
        notification_type=notification_type,
        title=title,
        body=body,
        data=data or {},
    )
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f'notifications_{user.id}',
        {
            'type': 'notification',
            'notification': {
                'id': str(notif.id),
                'notification_type': notif.notification_type,
                'title': notif.title,
                'body': notif.body,
                'data': notif.data,
                'created_at': notif.created_at.isoformat(),
            }
        }
    )
    # Send email if user is offline
    if send_email and not user.is_online and user.email:
        from .tasks import send_email_notification
        send_email_notification.delay(user.email, title, body)
    return notif


def notify_mentions(message, sender):
    """Parse @username mentions in message content and notify each mentioned user."""
    import re
    from django.contrib.auth import get_user_model
    User = get_user_model()

    usernames = re.findall(r'@(\w+)', message.content)
    if not usernames:
        return

    mentioned_users = User.objects.filter(username__in=usernames).exclude(id=sender.id)
    for user in mentioned_users:
        send_notification(
            user=user,
            notification_type='mention',
            title=f'{sender.full_name} mentioned you',
            body=message.content[:200],
            data={'message_id': str(message.id)},
            send_email=True,
        )
