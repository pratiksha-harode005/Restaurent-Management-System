from django.db import models


class StaffMember(models.Model):
    name = models.CharField(max_length=150)
    employee_id = models.CharField(max_length=40, blank=True, default='', db_index=True)
    email = models.EmailField(max_length=254, unique=True)
    role = models.CharField(max_length=80, default='kitchen', db_index=True)
    department = models.CharField(max_length=100, blank=True, default='Kitchen')
    phone = models.CharField(max_length=40, blank=True, default='')
    shift = models.CharField(max_length=100, blank=True, default='General')
    shift_time = models.CharField(max_length=100, blank=True, default='')
    status = models.CharField(max_length=32, default='Active', db_index=True)
    attendance_status = models.CharField(max_length=32, default='On Duty', db_index=True)
    salary = models.CharField(max_length=40, blank=True, default='')
    joined = models.CharField(max_length=40, blank=True, default='')
    station = models.CharField(max_length=120, blank=True, default='')
    designation = models.CharField(max_length=120, blank=True, default='')
    experience_tenure = models.CharField(max_length=100, blank=True, default='')
    specialty = models.CharField(max_length=200, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True, db_index=True)

    class Meta:
        db_table = 'django_staff_members'
        ordering = ['name', 'id']

    def save(self, *args, **kwargs):
        self.email = (self.email or '').strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.name} ({self.employee_id or self.pk})'


class StaffBootstrapSource(models.Model):
    source = models.CharField(max_length=50, unique=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'django_staff_bootstrap_sources'

    def __str__(self):
        return self.source


class PasswordResetOTP(models.Model):
    email = models.EmailField(max_length=254, db_index=True)
    otp_code = models.CharField(max_length=6)
    is_verified = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'django_password_reset_otps'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.email} ({self.otp_code})'
