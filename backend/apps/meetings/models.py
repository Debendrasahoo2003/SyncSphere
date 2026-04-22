import uuid
from django.db import models
from django.conf import settings


class Meeting(models.Model):
    STATUS_CHOICES = [('scheduled', 'Scheduled'), ('active', 'Active'), ('ended', 'Ended')]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    team = models.ForeignKey('teams.Team', on_delete=models.CASCADE,
                             null=True, blank=True, related_name='meetings')
    host = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
                             null=True, related_name='hosted_meetings')
    room_id = models.CharField(max_length=100, unique=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    scheduled_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.room_id:
            import secrets
            self.room_id = secrets.token_urlsafe(16)
        super().save(*args, **kwargs)


class MeetingParticipant(models.Model):
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='participants')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    joined_at = models.DateTimeField(auto_now_add=True)
    left_at = models.DateTimeField(null=True, blank=True)
    is_muted = models.BooleanField(default=False)
    video_enabled = models.BooleanField(default=True)

    class Meta:
        unique_together = ('meeting', 'user')
