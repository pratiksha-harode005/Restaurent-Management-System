from rest_framework import serializers

from .models import StaffMember


class StaffMemberSerializer(serializers.ModelSerializer):
    employeeId = serializers.CharField(source='employee_id', required=False, allow_blank=True)
    shiftTime = serializers.CharField(source='shift_time', required=False, allow_blank=True)
    attendanceStatus = serializers.CharField(source='attendance_status', required=False, allow_blank=True)
    experienceTenure = serializers.CharField(source='experience_tenure', required=False, allow_blank=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = StaffMember
        fields = [
            'id',
            'name',
            'employeeId',
            'email',
            'role',
            'department',
            'phone',
            'shift',
            'shiftTime',
            'status',
            'attendanceStatus',
            'salary',
            'joined',
            'station',
            'designation',
            'experienceTenure',
            'specialty',
            'createdAt',
            'updatedAt',
        ]
        read_only_fields = ['id', 'createdAt', 'updatedAt']

    def validate_email(self, value):
        return value.strip().lower()

    def create(self, validated_data):
        staff = super().create(validated_data)
        if not staff.employee_id:
            staff.employee_id = f'EMP-{1000 + staff.pk}'
            staff.save(update_fields=['employee_id', 'updated_at'])
        return staff
