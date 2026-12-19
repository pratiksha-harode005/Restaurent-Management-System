from datetime import timedelta
import random
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import PasswordResetOTP, StaffBootstrapSource, StaffMember
from .serializers import StaffMemberSerializer


ATTENDANCE_STATUSES = {'On Duty', 'On Leave', 'Off Duty'}


def _staff_defaults(item):
    incoming_status = str(item.get('status') or 'Active').strip()
    attendance_status = str(item.get('attendanceStatus') or item.get('attendance_status') or '').strip()
    if incoming_status in ATTENDANCE_STATUSES:
        attendance_status = attendance_status or incoming_status
        active_status = 'Active'
    else:
        active_status = incoming_status if incoming_status in {'Active', 'Inactive'} else 'Active'
        attendance_status = attendance_status or ('Off Duty' if active_status == 'Inactive' else 'On Duty')

    raw_id = str(item.get('id') or '').strip()
    employee_id = str(item.get('employeeId') or item.get('employee_id') or '').strip()
    if not employee_id and raw_id.upper().startswith('EMP-'):
        employee_id = raw_id

    email = str(item.get('email') or '').strip().lower()
    if not email:
        return None

    return {
        'name': str(item.get('name') or '').strip() or email.split('@', 1)[0],
        'employee_id': employee_id,
        'email': email,
        'role': str(item.get('role') or 'kitchen').strip().lower(),
        'department': str(item.get('department') or 'Kitchen').strip(),
        'phone': str(item.get('phone') or item.get('contact') or '').strip(),
        'shift': str(item.get('shift') or item.get('shiftName') or '').strip(),
        'shift_time': str(item.get('shiftTime') or item.get('shift_time') or '').strip(),
        'status': active_status,
        'attendance_status': attendance_status,
        'salary': str(item.get('salary') or '').strip(),
        'joined': str(item.get('joined') or item.get('joiningDate') or '').strip(),
        'station': str(item.get('station') or '').strip(),
        'designation': str(item.get('designation') or '').strip(),
        'experience_tenure': str(item.get('experienceTenure') or item.get('experience') or '').strip(),
        'specialty': str(item.get('specialty') or '').strip(),
    }


@api_view(['GET', 'POST'])
def staff_list_create(request):
    if request.method == 'GET':
        staff = StaffMember.objects.all().order_by('-created_at', '-id')
        return Response(StaffMemberSerializer(staff, many=True).data)

    serializer = StaffMemberSerializer(data=request.data)
    if serializer.is_valid():
        try:
            member = serializer.save()
        except IntegrityError:
            return Response(
                {'email': ['A staff member with this email already exists.']},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(StaffMemberSerializer(member).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PUT', 'PATCH'])
def staff_detail_update(request, pk):
    member = get_object_or_404(StaffMember, pk=pk)
    serializer = StaffMemberSerializer(member, data=request.data, partial=request.method == 'PATCH')
    if serializer.is_valid():
        try:
            member = serializer.save()
        except IntegrityError:
            return Response(
                {'email': ['A staff member with this email already exists.']},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(StaffMemberSerializer(member).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def bootstrap_staff(request):
    source = str(request.data.get('source') or '').strip()
    staff_rows = request.data.get('staff')
    if not source or not isinstance(staff_rows, list):
        return Response(
            {'detail': 'A source and staff list are required.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        with transaction.atomic():
            bootstrap, _ = StaffBootstrapSource.objects.get_or_create(source=source)
            bootstrap = StaffBootstrapSource.objects.select_for_update().get(pk=bootstrap.pk)
            if not bootstrap.completed_at:
                for item in staff_rows:
                    if not isinstance(item, dict):
                        continue
                    defaults = _staff_defaults(item)
                    if not defaults:
                        continue
                    StaffMember.objects.get_or_create(email=defaults['email'], defaults=defaults)
                bootstrap.completed_at = timezone.now()
                bootstrap.save(update_fields=['completed_at'])
    except IntegrityError:
        return Response(
            {'detail': 'Staff bootstrap conflicted with another update. Retry the request.'},
            status=status.HTTP_409_CONFLICT,
        )

    staff = StaffMember.objects.all().order_by('name', 'id')
    return Response(
        {'staff': StaffMemberSerializer(staff, many=True).data},
        status=status.HTTP_200_OK,
    )


@api_view(['POST'])
def forgot_password_send_otp(request):
    email = str((request.data or {}).get('email') or '').strip().lower()
    if not email:
        return Response({'error': 'Email address is required.'}, status=status.HTTP_400_BAD_REQUEST)
    try:
        validate_email(email)
    except ValidationError:
        return Response({'error': 'Please enter a valid email address.'}, status=status.HTTP_400_BAD_REQUEST)

    otp_code = f'{random.SystemRandom().randint(100000, 999999)}'
    expires_at = timezone.now() + timedelta(minutes=10)

    PasswordResetOTP.objects.filter(email=email).delete()
    PasswordResetOTP.objects.create(email=email, otp_code=otp_code, expires_at=expires_at)

    smtp_configured = bool(getattr(settings, 'EMAIL_HOST_USER', '') and getattr(settings, 'EMAIL_HOST_PASSWORD', ''))
    if not smtp_configured:
        PasswordResetOTP.objects.filter(email=email).delete()
        return Response(
            {
                'error': (
                    'Email service is not configured on the server. '
                    'Please set EMAIL_HOST_USER and EMAIL_HOST_PASSWORD in the backend environment variables.'
                )
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    try:
        send_mail(
            subject='Lunar Dining - Password Reset OTP',
            message=(
                f'Your 6-digit password reset OTP is: {otp_code}\n\n'
                'This code is valid for 10 minutes. If you did not request this, please ignore this email.'
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email],
            fail_silently=False,
        )
    except Exception:
        PasswordResetOTP.objects.filter(email=email).delete()
        return Response(
            {'error': 'Failed to send OTP email. Please check the server email configuration and try again.'},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    return Response(
        {
            'ok': True,
            'emailSent': True,
            'message': f'A 6-digit OTP has been sent to {email}.',
        },
        status=status.HTTP_200_OK,
    )


@api_view(['POST'])
def forgot_password_verify_otp(request):
    data = request.data or {}
    email = str(data.get('email') or '').strip().lower()
    otp = str(data.get('otp') or '').strip()

    if not email or not otp:
        return Response({'error': 'Email and 6-digit OTP are required.'}, status=status.HTTP_400_BAD_REQUEST)

    record = PasswordResetOTP.objects.filter(email=email, otp_code=otp).order_by('-created_at').first()
    if not record:
        return Response({'error': 'Invalid OTP code. Please check and try again.'}, status=status.HTTP_400_BAD_REQUEST)
    if record.expires_at < timezone.now():
        return Response({'error': 'OTP has expired. Please request a new OTP.'}, status=status.HTTP_400_BAD_REQUEST)

    record.is_verified = True
    record.save(update_fields=['is_verified'])
    return Response({'ok': True, 'message': 'OTP verified. You can now set a new password.'}, status=status.HTTP_200_OK)


@api_view(['POST'])
def forgot_password_reset_password(request):
    data = request.data or {}
    email = str(data.get('email') or '').strip().lower()
    otp = str(data.get('otp') or '').strip()
    new_password = str(data.get('newPassword') or '')

    if not email or not otp or not new_password:
        return Response({'error': 'Email, OTP, and new password are required.'}, status=status.HTTP_400_BAD_REQUEST)
    if len(new_password) < 6:
        return Response({'error': 'Password must be at least 6 characters.'}, status=status.HTTP_400_BAD_REQUEST)

    record = PasswordResetOTP.objects.filter(email=email, otp_code=otp).order_by('-created_at').first()
    if not record:
        return Response({'error': 'Invalid OTP code. Please check and try again.'}, status=status.HTTP_400_BAD_REQUEST)
    if record.expires_at < timezone.now():
        return Response({'error': 'OTP has expired. Please request a new OTP.'}, status=status.HTTP_400_BAD_REQUEST)

    UserModel = get_user_model()
    user = UserModel.objects.filter(email__iexact=email).first()
    if user:
        user.set_password(new_password)
        user.save(update_fields=['password'])

    PasswordResetOTP.objects.filter(email=email).delete()
    return Response({'ok': True, 'message': 'Password changed successfully. Please log in with your new password.'}, status=status.HTTP_200_OK)
