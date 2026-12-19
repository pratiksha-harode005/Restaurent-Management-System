from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import StaffBootstrapSource, StaffMember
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
