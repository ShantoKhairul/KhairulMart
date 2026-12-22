import { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { formatPrice, getErrorMessage } from '../utils/helpers';

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id'); // Stripe adds this to the URL
  const { refreshCart } = useCart();

  // status: 'loading' | 'success' | 'pending' | 'error'
  const [status, setStatus] = useState(sessionId ? 'loading' : 'error');
  const [message, setMessage] = useState(sessionId ? '' : 'No payment session was found in the URL.');
  const [order, setOrder] = useState(null);

  // React StrictMode runs effects twice in development. This flag makes sure
  // we only call verify-payment ONCE per page visit.
  const hasVerified = useRef(false);

  const verify = async () => {
    setStatus('loading');
    try {
      const { data } = await api.post('/orders/verify-payment', { sessionId });
      setOrder(data.order);
      setStatus('success');
      refreshCart(); // the backend emptied the cart, so update the navbar badge
    } catch (err) {
      setMessage(getErrorMessage(err));
      // 402 = Stripe says "not paid yet": the user can try again.
      setStatus(err.response?.status === 402 ? 'pending' : 'error');
    }
  };

  useEffect(() => {
    if (!sessionId || hasVerified.current) return;
    hasVerified.current = true;
    verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {status === 'loading' && (
          <>
            <Loader2 size={48} className="mx-auto animate-spin text-indigo-600" />
            <h1 className="mt-4 text-xl font-bold">Confirming your payment...</h1>
            <p className="mt-1 text-sm text-slate-500">Please don&apos;t close this page.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 size={56} className="mx-auto text-emerald-500" />
            <h1 className="mt-4 text-2xl font-bold">Payment successful!</h1>
            <p className="mt-2 text-slate-500">Thank you for your order.</p>

            {order && (
              <div className="mt-5 rounded-xl bg-slate-50 p-4 text-left text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Order</span>
                  <span className="font-mono font-medium">#{order._id.slice(-8).toUpperCase()}</span>
                </div>
                <div className="mt-2 flex justify-between">
                  <span className="text-slate-500">Total paid</span>
                  <span className="font-bold">{formatPrice(order.totalAmount)}</span>
                </div>
              </div>
            )}

            <Link
              to="/orders"
              className="mt-6 block rounded-lg bg-indigo-600 py-3 font-medium text-white hover:bg-indigo-700"
            >
              View My Orders
            </Link>
          </>
        )}

        {status === 'pending' && (
          <>
            <Clock size={56} className="mx-auto text-amber-500" />
            <h1 className="mt-4 text-xl font-bold">Payment not confirmed yet</h1>
            <p className="mt-2 text-sm text-slate-500">{message}</p>
            <button
              onClick={verify}
              className="mt-6 w-full rounded-lg bg-indigo-600 py-3 font-medium text-white hover:bg-indigo-700"
            >
              Check again
            </button>
            <Link to="/orders" className="mt-3 block text-sm font-medium text-indigo-600 hover:underline">
              Go to My Orders
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle size={56} className="mx-auto text-red-500" />
            <h1 className="mt-4 text-xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-500">{message}</p>
            <Link
              to="/orders"
              className="mt-6 block rounded-lg bg-indigo-600 py-3 font-medium text-white hover:bg-indigo-700"
            >
              View My Orders
            </Link>
          </>
        )}
      </div>
    </div>
  );
}