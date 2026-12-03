from rest_framework import serializers
from .models import Task

class TaskSerializer(serializers.ModelSerializer):
    # JSON এর 'dueDate' কে Django এর 'due_date' এর সাথে ম্যাপ করা হলো
    dueDate = serializers.DateField(source='due_date')

    class Meta:
        model = Task
        fields = [
            'id', 
            'title', 
            'course', 
            'description', 
            'dueDate', 
            'priority', 
            'status', 
            'source'
        ]
        read_only_fields = ['id', 'source']