from django.db import models

# Create your models here.
import time
from django.db import models
from django.contrib.auth.models import User

def generate_task_id():
    
    return f"TSK-{str(int(time.time() * 1000))[-5:]}"

class StudentProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    student_id = models.CharField(max_length=30, unique=True)
    blc_ical_url = models.URLField(blank=True, null=True, help_text="BLC Calendar Export URL")
    telegram_chat_id = models.CharField(max_length=50, blank=True, null=True)
    last_synced_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return f"{self.user.username} ({self.student_id})"

class Task(models.Model):
    PRIORITY_CHOICES = [
        ('High', 'High'),
        ('Medium', 'Medium'),
        ('Low', 'Low'),
    ]
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Completed', 'Completed'),
    ]
    SOURCE_CHOICES = [
        ('Manual', 'Manual'),
        ('BLC', 'BLC Auto-Sync'),
    ]

    id = models.CharField(max_length=20, primary_key=True, default=generate_task_id, editable=False)
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='tasks', null=True, blank=True)
    title = models.CharField(max_length=255)
    course = models.CharField(max_length=50)  # যেমন: SE-235, SE-253
    description = models.TextField(blank=True, default="")
    due_date = models.DateField()
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='Medium')
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='Pending')
    
    
    source = models.CharField(max_length=10, choices=SOURCE_CHOICES, default='Manual')
    blc_event_uid = models.CharField(max_length=255, blank=True, null=True, unique=True)
    reminder_sent_24h = models.BooleanField(default=False)
    reminder_sent_1h = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['due_date', '-priority']

    def __str__(self):
        return f"[{self.course}] {self.title} ({self.status})"