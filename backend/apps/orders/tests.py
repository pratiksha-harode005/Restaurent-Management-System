from datetime import timedelta
from unittest.mock import patch
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.reservations.models import Reservation
from .models import Order, OrderItem, Payment, StatusAuditLog, TableQR


class FullDiningWorkflowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        now = timezone.localtime(timezone.now())
        self.res_date = now.strftime('%Y-%m-%d')
        self.res_time = now.strftime('%I:%M %p')

    def _create_customer_reservation(self, res_id='RES-WF-001', table='T06'):
        return self.client.post(
            '/api/reservations/',
            {
                'id': res_id,
                'bookingRef': f'LNR-{res_id[-3:]}',
                'customerName': 'Pratiksha',
                'email': 'pratiksha@example.com',
                'contactNumber': '9876543210',
                'date': self.res_date,
                'time': self.res_time,
                'table': table,
                'guests': '4 People',
                'paymentMethod': 'Card',
                'paymentStatus': 'Pending',
                'paidAmount': 200,
                'createdByPortal': 'Customer',
            },
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )

    def test_end_to_end_reservation_qr_menu_order_kitchen_waiter_payment(self):
        # 1. Customer creates reservation -> QR is inactive by default
        res_resp = self._create_customer_reservation()
        self.assertEqual(res_resp.status_code, 201)
        qr_obj = TableQR.objects.get(reservation_id='RES-WF-001')
        self.assertFalse(qr_obj.is_active)
        self.assertEqual(qr_obj.status, 'Inactive')

        # 2. Staff (Reception) confirms reservation -> QR becomes Active
        confirm_resp = self.client.post(
            '/api/reservations/RES-WF-001/confirm/',
            {'actorPortal': 'Reception'},
            format='json',
            HTTP_X_PORTAL_ROLE='Reception',
        )
        self.assertEqual(confirm_resp.status_code, 200)
        qr_obj.refresh_from_db()
        self.assertTrue(qr_obj.is_active)
        self.assertEqual(qr_obj.status, 'Active')

        # 3. Customer scans QR -> valid and redirects to Menu
        scan_resp = self.client.post(
            '/api/qr/validate/',
            {'tableNumber': 'T06', 'qrCode': qr_obj.qr_code},
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        self.assertEqual(scan_resp.status_code, 200)
        self.assertTrue(scan_resp.data['valid'])
        self.assertEqual(scan_resp.data['redirectUrl'], '/menu?qr=1&table=T06')

        # 4. Customer places order atomically -> Placed, Pending payment
        order_resp = self.client.post(
            '/api/orders/',
            {
                'reservationId': 'RES-WF-001',
                'sessionId': 'SES-100001',
                'tableNumber': 'T06',
                'placedBy': 'Customer (Pratiksha)',
                'idempotencyKey': 'order-idem-wf-001',
                'items': [
                    {'name': 'Truffle Risotto', 'category': 'Main Course', 'qty': 1, 'price': 420, 'customization': 'Less Spicy'},
                    {'name': 'Margherita Pizza', 'category': 'Main Course', 'qty': 2, 'price': 320},
                ],
            },
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        self.assertEqual(order_resp.status_code, 201)
        order_id = order_resp.data['order']['id']
        self.assertEqual(order_resp.data['order']['status'], 'Placed')
        self.assertEqual(order_resp.data['order']['paymentStatus'], 'Pending')
        self.assertEqual(OrderItem.objects.filter(order_id=order_id).count(), 2)

        # 5. Kitchen sets Placed -> Preparing -> Ready
        prep_resp = self.client.post(
            f'/api/orders/{order_id}/status/',
            {'status': 'Preparing'},
            format='json',
            HTTP_X_PORTAL_ROLE='Kitchen',
        )
        self.assertEqual(prep_resp.status_code, 200)
        self.assertEqual(prep_resp.data['order']['status'], 'Preparing')

        ready_resp = self.client.post(
            f'/api/orders/{order_id}/status/',
            {'status': 'Ready'},
            format='json',
            HTTP_X_PORTAL_ROLE='Kitchen',
        )
        self.assertEqual(ready_resp.status_code, 200)
        self.assertEqual(ready_resp.data['order']['status'], 'Ready')

        # 6. Waiter marks Ready -> Completed
        comp_resp = self.client.post(
            f'/api/orders/{order_id}/status/',
            {'status': 'Completed'},
            format='json',
            HTTP_X_PORTAL_ROLE='Waiter',
        )
        self.assertEqual(comp_resp.status_code, 200)
        self.assertEqual(comp_resp.data['order']['status'], 'Completed')

        # 7. Customer completes payment -> Payment Paid + Order & Reservation updated
        pay_resp = self.client.post(
            '/api/payments/',
            {
                'orderId': order_id,
                'bookingId': 'RES-WF-001',
                'tableNumber': 'T06',
                'amount': 860,
                'method': 'Card',
                'transactionId': 'TXN-WF-001',
                'gatewayReference': 'ORD-GW-001',
                'idempotencyKey': 'pay-idem-wf-001',
            },
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        self.assertEqual(pay_resp.status_code, 201)
        self.assertEqual(pay_resp.data['payment']['status'], 'Paid')

        order_obj = Order.objects.get(pk=order_id)
        res_obj = Reservation.objects.get(pk='RES-WF-001')
        self.assertEqual(order_obj.payment_status, 'Paid')
        self.assertEqual(res_obj.payment_status, 'Paid')
        self.assertGreaterEqual(StatusAuditLog.objects.filter(order_id=order_id).count(), 4)

    def test_negative_cases_qr_duplicates_transitions_and_rbac(self):
        self._create_customer_reservation(res_id='RES-NEG-001', table='T05')
        qr_obj = TableQR.objects.get(reservation_id='RES-NEG-001')

        # Negative 1: Inactive QR before staff confirms
        inactive_scan = self.client.post(
            '/api/qr/validate/',
            {'tableNumber': 'T05', 'qrCode': qr_obj.qr_code},
            format='json',
        )
        self.assertEqual(inactive_scan.status_code, 403)
        self.assertEqual(inactive_scan.data['code'], 'QR_INACTIVE')

        # Negative 2: Unauthorized role (Customer) cannot confirm reservation
        unauth_confirm = self.client.post(
            '/api/reservations/RES-NEG-001/confirm/',
            {'actorPortal': 'Customer'},
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        self.assertEqual(unauth_confirm.status_code, 403)

        # Staff confirms reservation -> QR active
        self.client.post(
            '/api/reservations/RES-NEG-001/confirm/',
            {'actorPortal': 'Admin'},
            format='json',
            HTTP_X_PORTAL_ROLE='Admin',
        )

        # Negative 3: Wrong table scanned
        wrong_table_scan = self.client.post(
            '/api/qr/validate/',
            {'tableNumber': 'T09', 'qrCode': qr_obj.qr_code},
            format='json',
        )
        self.assertEqual(wrong_table_scan.status_code, 403)
        self.assertEqual(wrong_table_scan.data['code'], 'WRONG_TABLE')

        # Negative 4: Unbooked other table QR is not active
        other_table_scan = self.client.post(
            '/api/qr/validate/',
            {'tableNumber': 'T08'},
            format='json',
        )
        self.assertEqual(other_table_scan.status_code, 404)
        self.assertEqual(other_table_scan.data['code'], 'QR_NOT_FOUND')

        # Negative 5: Unauthorized role (Kitchen) cannot place customer order
        unauth_order = self.client.post(
            '/api/orders/',
            {'tableNumber': 'T05', 'items': [{'name': 'Truffle Risotto', 'qty': 1, 'price': 420}]},
            format='json',
            HTTP_X_PORTAL_ROLE='Kitchen',
        )
        self.assertEqual(unauth_order.status_code, 403)

        # Negative 6: Duplicate order idempotency prevents duplicate rows
        o1 = self.client.post(
            '/api/orders/',
            {
                'tableNumber': 'T05',
                'idempotencyKey': 'dup-order-key',
                'items': [{'name': 'Truffle Risotto', 'qty': 1, 'price': 420}],
            },
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        o2 = self.client.post(
            '/api/orders/',
            {
                'tableNumber': 'T05',
                'idempotencyKey': 'dup-order-key',
                'items': [{'name': 'Truffle Risotto', 'qty': 1, 'price': 420}],
            },
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        self.assertEqual(o1.status_code, 201)
        self.assertEqual(o2.status_code, 200)
        self.assertTrue(o2.data['duplicate'])
        order_id = o1.data['order']['id']
        self.assertEqual(Order.objects.filter(id=order_id).count(), 1)

        # Negative 7: Skipped status transition (Placed -> Ready) blocked
        skip_resp = self.client.post(
            f'/api/orders/{order_id}/status/',
            {'status': 'Ready'},
            format='json',
            HTTP_X_PORTAL_ROLE='Kitchen',
        )
        self.assertEqual(skip_resp.status_code, 400)
        self.assertEqual(skip_resp.data['code'], 'INVALID_STATUS_TRANSITION')

        # Negative 8: Unauthorized role (Waiter) cannot set Preparing
        unauth_prep = self.client.post(
            f'/api/orders/{order_id}/status/',
            {'status': 'Preparing'},
            format='json',
            HTTP_X_PORTAL_ROLE='Waiter',
        )
        self.assertEqual(unauth_prep.status_code, 403)
        self.assertEqual(unauth_prep.data['code'], 'UNAUTHORIZED_ROLE')

        # Advance to Ready properly, then test Kitchen trying to set Completed (unauthorized)
        self.client.post(f'/api/orders/{order_id}/status/', {'status': 'Preparing'}, format='json', HTTP_X_PORTAL_ROLE='Kitchen')
        self.client.post(f'/api/orders/{order_id}/status/', {'status': 'Ready'}, format='json', HTTP_X_PORTAL_ROLE='Kitchen')
        unauth_comp = self.client.post(
            f'/api/orders/{order_id}/status/',
            {'status': 'Completed'},
            format='json',
            HTTP_X_PORTAL_ROLE='Kitchen',
        )
        self.assertEqual(unauth_comp.status_code, 403)

        # Negative 9: Duplicate payment blocked (409 Conflict)
        p1 = self.client.post(
            '/api/payments/',
            {'orderId': order_id, 'amount': 420, 'transactionId': 'TXN-DUP-1', 'idempotencyKey': 'pay-dup-1'},
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        p2 = self.client.post(
            '/api/payments/',
            {'orderId': order_id, 'amount': 420, 'transactionId': 'TXN-DUP-2', 'idempotencyKey': 'pay-dup-2'},
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        self.assertEqual(p1.status_code, 201)
        self.assertEqual(p2.status_code, 409)
        self.assertEqual(p2.data['code'], 'DUPLICATE_PAYMENT')
        self.assertEqual(Payment.objects.filter(order_id=order_id).count(), 1)

    def test_qr_autosync_for_legacy_reservation_and_reschedule(self):
        self._create_customer_reservation(res_id='RES-LEG-001', table='T04')
        self.client.post(
            '/api/reservations/RES-LEG-001/confirm/',
            {'actorPortal': 'Manager'},
            format='json',
            HTTP_X_PORTAL_ROLE='Manager',
        )
        # Simulate pre-migration reservation without a TableQR row
        TableQR.objects.filter(reservation_id='RES-LEG-001').delete()
        scan_resp = self.client.post(
            '/api/qr/validate/',
            {'tableNumber': 'T04', 'qrCode': 'RES-LEG-001-QR-T04'},
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        self.assertEqual(scan_resp.status_code, 200)
        self.assertTrue(scan_resp.data['valid'])

        # Reschedule to T06 and verify QR code updates cleanly
        resched_resp = self.client.post(
            '/api/reservations/RES-LEG-001/reschedule/',
            {'table': 'T06', 'date': self.res_date, 'time': self.res_time},
            format='json',
        )
        self.assertEqual(resched_resp.status_code, 200)
        scan_new = self.client.post(
            '/api/qr/validate/',
            {'tableNumber': 'T06', 'qrCode': 'RES-LEG-001-QR-T06'},
            format='json',
            HTTP_X_PORTAL_ROLE='Customer',
        )
        self.assertEqual(scan_new.status_code, 200)
        self.assertTrue(scan_new.data['valid'])
