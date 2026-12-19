import React, { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  Receipt
} from 'lucide-react';
import { loadRazorpayCheckout } from '../../utils/razorpay';

export const OrderPaymentModal = ({
  isOpen,
  onClose,
  tableNumber = 'T01',
  bookingId = '',
  orderId = '',
  items = [],
  totalAmount = 0,
  advancePaid = 0,
  customerName = 'Sophia Montgomery',
  customerEmail = 'customer@auramocha.com',
  customerPhone = '+91 98765 43210',
  initialReceipt = null,
  onPaymentSuccess,
  onViewMyOrders
}) => {
  const [paymentMethod, setPaymentMethod] = useState('card'); // 'card' | 'upi'
  const [cardholderName, setCardholderName] = useState(customerName || '');
  const [cardNumber, setCardNumber] = useState('4532 8821 4410 8890');
  const [cardCvv, setCardCvv] = useState('412');
  const [upiId, setUpiId] = useState('customer@okaxis');
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [receipt, setReceipt] = useState(initialReceipt);

  useEffect(() => {
    setReceipt(initialReceipt || null);
    setError('');
  }, [initialReceipt, isOpen]);

  useEffect(() => {
    if (customerName && !cardholderName) {
      setCardholderName(customerName);
    }
  }, [customerName, cardholderName]);

  if (!isOpen) return null;

  const orderSubtotal = Number(totalAmount || 0);
  const depositDeduction = Math.max(0, Math.min(orderSubtotal, Number(advancePaid || 0)));
  const normalizedTotal = Math.max(0, Number((orderSubtotal - depositDeduction).toFixed(2)));
  const totalQty = items.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);

  const methodLabel =
    paymentMethod === 'upi'
      ? `UPI (${upiId.trim() || 'UPI'})`
      : 'Card';

  const completeWithReceipt = (txnId) => {
    const newReceipt = {
      transactionId: txnId,
      orderId: orderId || `ORD-${Math.floor(100 + Math.random() * 900)}`,
      bookingId: bookingId || '',
      tableNumber,
      amountPaid: normalizedTotal,
      paymentMethod: methodLabel,
      paymentStatus: 'Paid',
      paidAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setReceipt(newReceipt);
    setIsProcessing(false);
    if (onPaymentSuccess) {
      onPaymentSuccess(newReceipt);
    }
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (orderSubtotal <= 0) {
      setError('No payable items found for this order.');
      return;
    }

    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (!cardholderName.trim()) {
        setError('Please enter the cardholder name.');
        return;
      }
      if (digits.length < 12) {
        setError('Please enter a valid 16-digit card number.');
        return;
      }
      if (!cardCvv.trim() || cardCvv.trim().length < 3) {
        setError('Please enter a valid CVV.');
        return;
      }
    } else if (paymentMethod === 'upi') {
      if (!upiId.trim() || !upiId.includes('@')) {
        setError('Please enter a valid UPI ID (e.g. name@upi).');
        return;
      }
    }

    const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID?.trim();
    if (razorpayKey) {
      setIsProcessing(true);
      try {
        const RazorpayCheckout = await loadRazorpayCheckout();
        const options = {
          key: razorpayKey,
          amount: Math.round(normalizedTotal * 100),
          currency: 'INR',
          name: 'Lunar Fine Dining',
          description: `Dining Order Payment • Table ${tableNumber}`,
          prefill: {
            name: customerName || '',
            email: customerEmail || '',
            contact: customerPhone || ''
          },
          theme: {
            color: '#5B1123'
          },
          handler: (response) => {
            completeWithReceipt(response?.razorpay_payment_id || `PAY-${Date.now()}`);
          },
          modal: {
            ondismiss: () => {
              setIsProcessing(false);
              setError('Payment window was closed before completing payment.');
            }
          }
        };
        const rzp = new RazorpayCheckout(options);
        rzp.on('payment.failed', (res) => {
          setIsProcessing(false);
          setError(res?.error?.description || 'Payment failed. Please try again.');
        });
        rzp.open();
      } catch (err) {
        setIsProcessing(false);
        setError(err?.message || 'Unable to launch payment gateway.');
      }
      return;
    }

    setIsProcessing(true);
    setTimeout(() => {
      const txnId = `PAY-${Math.floor(100000 + Math.random() * 900000)}`;
      completeWithReceipt(txnId);
    }, 650);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 font-['Hanken_Grotesk'] font-hanken">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-[#EFE6DE] shadow-2xl relative animate-in fade-in zoom-in-95">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close payment dialog"
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-[#FAF5F2] text-[#6C5A59] cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {receipt ? (
          /* PAYMENT CONFIRMATION SCREEN */
          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                <span>Payment Confirmed</span>
              </span>
              <h2 className="text-2xl font-bold text-[#33151C] tracking-tight pt-1">
                Payment Confirmation
              </h2>
              <p className="text-xs sm:text-sm text-[#6C5A59]">
                Thank you! Your dining order payment for Table {receipt.tableNumber} is complete.
              </p>
            </div>

            <div className="bg-[#FAF5F2] border border-[#EFE6DE] rounded-xl p-4 sm:p-5 text-left space-y-2.5 text-xs sm:text-[13px]">
              <div className="flex items-center justify-between py-1 border-b border-[#EFE6DE]">
                <span className="text-[#6C5A59]">Transaction ID</span>
                <span className="font-mono font-bold text-[#33151C]">{receipt.transactionId}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[#EFE6DE]">
                <span className="text-[#6C5A59]">Table &amp; Items</span>
                <span className="font-semibold text-[#33151C]">
                  Table {receipt.tableNumber} ({totalQty} {totalQty === 1 ? 'item' : 'items'})
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[#EFE6DE]">
                <span className="text-[#6C5A59]">Payment Method</span>
                <span className="font-semibold text-[#33151C]">{receipt.paymentMethod}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[#EFE6DE]">
                <span className="text-[#6C5A59]">Payment Status</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Paid
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-semibold text-[#33151C]">Amount Paid</span>
                <span className="text-lg font-bold text-[#5B1123]">
                  ₹{Number(receipt.amountPaid).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
              {onViewMyOrders && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewMyOrders();
                  }}
                  className="w-full sm:flex-1 px-5 py-3 rounded-xl bg-[#5B1123] hover:bg-[#460D1B] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>View in My Orders</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:flex-1 px-5 py-3 rounded-xl border border-[#EFE6DE] text-[#33151C] hover:bg-[#FAF5F2] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* PAYMENT CHECKOUT SCREEN */
          <form onSubmit={handlePaySubmit} className="p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pr-7 pb-3 border-b border-[#EFE6DE]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FDF2F4] border border-[#F5D8DE] flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4 text-[#5B1123]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#33151C] leading-tight">Complete Payment</h2>
                  <p className="text-xs text-[#6C5A59]">Table {tableNumber} Dining Order</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>SSL Secured</span>
              </span>
            </div>

            {/* Order Breakdown */}
            <div className="bg-[#FAF5F2] rounded-xl border border-[#EFE6DE] p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between font-semibold text-[#33151C] pb-1.5 border-b border-[#EFE6DE]">
                <span>Order Summary ({totalQty} {totalQty === 1 ? 'Item' : 'Items'})</span>
                <span className="text-[#5B1123]">Table {tableNumber}</span>
              </div>
              <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                {items.map((it, idx) => {
                  const qty = Number(it.qty) || 1;
                  const lineTotal =
                    it.amount !== undefined
                      ? Number(it.amount)
                      : (Number(it.priceNum ?? it.price) || 0) * qty;
                  return (
                    <div key={`${it.name || it.details}-${idx}`} className="flex items-center justify-between text-[#6C5A59]">
                      <span className="truncate pr-2">
                        {it.name || it.details} &times; {qty}
                      </span>
                      <span className="font-semibold text-[#33151C] shrink-0">
                        ₹{lineTotal.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 border-t border-[#EFE6DE] space-y-1.5">
                {depositDeduction > 0 && (
                  <>
                    <div className="flex items-center justify-between text-xs text-[#6C5A59]">
                      <span>Order Subtotal</span>
                      <span className="font-semibold text-[#33151C]">₹{orderSubtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
                      <span>Table Booking Deposit Deducted</span>
                      <span>- ₹{depositDeduction.toFixed(2)}</span>
                    </div>
                  </>
                )}
                <div className="flex items-center justify-between text-sm font-bold text-[#33151C] pt-0.5">
                  <span>Total Payable Now</span>
                  <span className="text-lg text-[#5B1123]">₹{normalizedTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payment Method Tabs */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  paymentMethod === 'card'
                    ? 'border-[#5B1123] bg-[#FDF2F4] text-[#5B1123]'
                    : 'border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FAF5F2]'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>Card</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  paymentMethod === 'upi'
                    ? 'border-[#5B1123] bg-[#FDF2F4] text-[#5B1123]'
                    : 'border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FAF5F2]'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>UPI / QR</span>
              </button>
            </div>

            {/* Payment Method Inputs */}
            {paymentMethod === 'card' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#33151C] mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder="Full name on card"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF5F2] text-[#33151C] focus:outline-none focus:ring-2 focus:ring-[#5B1123]/25"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#33151C] mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4532 •••• •••• 8890"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF5F2] text-[#33151C] focus:outline-none focus:ring-2 focus:ring-[#5B1123]/25"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#33151C] mb-1">CVV</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="•••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF5F2] text-[#33151C] focus:outline-none focus:ring-2 focus:ring-[#5B1123]/25"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'upi' && (
              <div className="space-y-2 text-xs">
                <label className="block font-semibold text-[#33151C]">UPI ID</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF5F2] text-[#33151C] focus:outline-none focus:ring-2 focus:ring-[#5B1123]/25"
                />
                <p className="text-[11px] text-[#6C5A59]">
                  Instant verification supported via Google Pay, PhonePe, Paytm, and BHIM UPI.
                </p>
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 px-5 rounded-xl bg-[#5B1123] hover:bg-[#460D1B] disabled:opacity-60 text-white text-sm font-bold shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#FABE24]" />
              <span>
                {isProcessing
                  ? 'Processing Payment...'
                  : `Pay ₹${normalizedTotal.toFixed(2)} & Confirm`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default OrderPaymentModal;

