import requests
from icalendar import Calendar
from datetime import datetime
from .models import Task, StudentProfile

def sync_blc_tasks():
    profiles = StudentProfile.objects.exclude(blc_ical_url__isnull=True).exclude(blc_ical_url='')
    
    for profile in profiles:
        try:
            response = requests.get(profile.blc_ical_url, timeout=15)
            cal = Calendar.from_ical(response.content)
            
            for component in cal.walk():
                if component.name == "VEVENT":
                    uid = str(component.get('uid'))
                    title = str(component.get('summary'))
                    description = str(component.get('description', ''))
                    course = str(component.get('categories', 'BLC-Course'))
                    dtend = component.get('dtend').dt
                    
                    due_date = dtend.date() if isinstance(dtend, datetime) else dtend
                    
                    # ডুপ্লিকেট এড়াতে update_or_create ব্যবহার করা হলো
                    Task.objects.update_or_create(
                        blc_event_uid=uid,
                        defaults={
                            'student': profile.user,
                            'title': title,
                            'course': course,
                            'description': description,
                            'due_date': due_date,
                            'priority': 'High',
                            'source': 'BLC'
                        }
                    )
        except Exception as e:
            print(f"BLC Sync Error for {profile.student_id}: {e}")