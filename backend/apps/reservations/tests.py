from django.test import TestCase
from rest_framework.test import APIClient
from .models import Reservation, ReservationHistory


class ReservationWorkflowAPITestCase(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_full_reservation_lifecycle_and_double_booking_prevention(self):
        # 1. Customer creates reservation -> starts Pending for staff review & Pending for final food payment
        create_res = self.client.post(
            '/api/reservations/',
            {
                'id': 'RES-TEST-001',
                'bookingRef': 'LNR99001',
                'customerName': 'Sophia Montgomery',
                'email': 'sophia@example.com',
                'contactNumber': '9876543210',
                'date': 'Tue, Dec 8, 2026',
                'time': '07:30 PM',
                'table': 'T06',
                'guests': '4 People',
                'paymentMethod': 'Card',
                'paymentStatus': 'Pending',
                'paidAmount': 200,
                'createdByPortal': 'Customer',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, 201)
        data = create_res.data['reservation']
        self.assertEqual(data['status'], 'Pending')
        self.assertEqual(data['paymentStatus'], 'Pending')
        self.assertEqual(len(data['history']), 1)

        # 1b. Reception/Admin/Manager clicks Confirm -> Confirmed + QR Active
        confirm_res = self.client.post(
            '/api/reservations/RES-TEST-001/confirm/',
            {'actorPortal': 'Manager'},
            format='json',
        )
        self.assertEqual(confirm_res.status_code, 200)
        self.assertEqual(confirm_res.data['reservation']['status'], 'Confirmed')
        self.assertEqual(confirm_res.data['reservation']['qrStatus'], 'Active')

        # 1c. Customer pays food order -> paymentStatus becomes Paid
        pay_res = self.client.patch(
            '/api/reservations/RES-TEST-001/',
            {'paymentStatus': 'Paid', 'actorPortal': 'Customer'},
            format='json',
        )
        self.assertEqual(pay_res.status_code, 200)
        self.assertEqual(pay_res.data['reservation']['paymentStatus'], 'Paid')

        # 2. Prevent double booking on same table, date (different format), and overlapping time
        dup_res = self.client.post(
            '/api/reservations/',
            {
                'customerName': 'Another Guest',
                'date': '2026-12-08',
                'time': '08:00 PM',
                'table': 'Table T06',
                'paymentStatus': 'Paid',
                'createdByPortal': 'Reception',
            },
            format='json',
        )
        self.assertEqual(dup_res.status_code, 409)
        self.assertEqual(dup_res.data['code'], 'DOUBLE_BOOKING')

        # 3. Availability endpoint shows T06 as booked
        avail_res = self.client.get('/api/reservations/availability/?date=2026-12-08&time=07:30%20PM')
        self.assertEqual(avail_res.status_code, 200)
        self.assertIn('T06', avail_res.data['bookedTables'])

        # 4. Admin/Manager reschedules reservation to T07 @ 09:00 PM -> QR schedule & history updated
        resched_res = self.client.post(
            '/api/reservations/RES-TEST-001/reschedule/',
            {
                'date': '2026-12-09',
                'time': '09:00 PM',
                'durationMinutes': 60,
                'table': 'T07',
                'actorPortal': 'Admin',
            },
            format='json',
        )
        self.assertEqual(resched_res.status_code, 200)
        resched_data = resched_res.data['reservation']
        self.assertEqual(resched_data['status'], 'Rescheduled')
        self.assertEqual(resched_data['table'], 'T07')
        self.assertEqual(resched_data['qrStatus'], 'Active')
        self.assertEqual(len(resched_data['history']), 4)

        # 5. Old slot (T06 on 2026-12-08 @ 07:30 PM) is now available again
        rebook_old = self.client.post(
            '/api/reservations/',
            {
                'id': 'RES-TEST-002',
                'customerName': 'Priya Sharma',
                'date': '2026-12-08',
                'time': '07:30 PM',
                'table': 'T06',
                'paymentStatus': 'Paid',
                'createdByPortal': 'Manager',
            },
            format='json',
        )
        self.assertEqual(rebook_old.status_code, 201)

        # 6. Cancel reservation -> QR Cancelled + slot released
        cancel_res = self.client.post(
            '/api/reservations/RES-TEST-002/cancel/',
            {'actorPortal': 'Reception', 'reason': 'Guest requested cancel'},
            format='json',
        )
        self.assertEqual(cancel_res.status_code, 200)
        self.assertEqual(cancel_res.data['reservation']['status'], 'Cancelled')
        self.assertEqual(cancel_res.data['reservation']['qrStatus'], 'Cancelled')

        avail_after_cancel = self.client.get('/api/reservations/availability/?date=2026-12-08&time=07:30%20PM')
        self.assertNotIn('T06', avail_after_cancel.data['bookedTables'])
        self.assertEqual(ReservationHistory.objects.filter(reservation_id='RES-TEST-001').count(), 4)

    def test_custom_duration_blocks_overlaps_and_releases_table_at_end(self):
        create_res = self.client.post(
            '/api/reservations/',
            {
                'id': 'RES-DURATION-001',
                'customerName': 'Long Stay Guest',
                'date': '2026-12-10',
                'time': '06:00 PM',
                'durationMinutes': 180,
                'table': 'T05',
                'createdByPortal': 'Customer',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, 201)
        self.assertEqual(create_res.data['reservation']['durationMinutes'], 180)

        overlapping_availability = self.client.get(
            '/api/reservations/availability/?date=2026-12-10&time=08:30%20PM&durationMinutes=30'
        )
        self.assertIn('T05', overlapping_availability.data['bookedTables'])

        availability_after_end = self.client.get(
            '/api/reservations/availability/?date=2026-12-10&time=09:00%20PM&durationMinutes=60'
        )
        self.assertNotIn('T05', availability_after_end.data['bookedTables'])

        overlapping_res = self.client.post(
            '/api/reservations/',
            {
                'id': 'RES-DURATION-002',
                'customerName': 'Overlap Guest',
                'date': '2026-12-10',
                'time': '08:30 PM',
                'durationMinutes': 30,
                'table': 'T05',
                'createdByPortal': 'Customer',
            },
            format='json',
        )
        self.assertEqual(overlapping_res.status_code, 409)

        back_to_back_res = self.client.post(
            '/api/reservations/',
            {
                'id': 'RES-DURATION-003',
                'customerName': 'Next Guest',
                'date': '2026-12-10',
                'time': '09:00 PM',
                'durationMinutes': 60,
                'table': 'T05',
                'createdByPortal': 'Customer',
            },
            format='json',
        )
        self.assertEqual(back_to_back_res.status_code, 201)

