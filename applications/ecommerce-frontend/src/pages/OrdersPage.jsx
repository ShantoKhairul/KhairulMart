import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Loader2, PackageOpen, CheckCircle2, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import StatusBadge from '../components/StatusBadge';
import { formatPrice, formatDate, getErrorMessage } from '../utils/helpers';

export default function OrdersPage() {
  const location = useLocation();
  const { refreshCart } = useCart();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.justOrdered ? 'Order placed successfully!' : '');
  const [verifyingId, setVerifyingId] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      const { data } = await api.get('/orders/my-orders');
      setOrders(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // For a Stripe order that is still "pending": ask the backend to check with Stripe.
  // Useful if the customer paid but closed the browser before the success page loaded.
  const handleVerify = async (order) => {
    setError('');
    setNotice('');
    setVerifyingId(order._id);
    try {
      await api.post('/orders/verify-payment', { orderId: order._id });
      await loadOrders();
      refreshCart();
      setNotice('Payment confirmed!');
    } catch (err) {
      setError(getErrorMessage(err)); // e.g. "Payment not completed yet"
    } finally {
      setVerifyingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-indigo-600">
        <Loader2 size={36} className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">My Orders</h1>

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={18} /> {notice}
        </div>
      )}
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 py-20 text-center">
          <PackageOpen size={40} className="mx-auto text-slate-300" />
          <p className="mt-3 text-slate-500">You haven&apos;t placed any orders yet.</p>
          <Link to="/" className="mt-4 inline-block font-medium text-indigo-600 hover:underline">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const canVerify =
              order.paymentMethod === 'STRIPE' &&
              order.paymentStatus === 'pending' &&
              order.orderStatus !== 'cancelled';

            return (
              <div key={order._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-semibold">#{order._id.slice(-8).toUpperCase()}</p>
                    <p className="text-xs text-slate-500">{formatDate(order.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge status={order.paymentStatus} label="Payment" />
                    <StatusBadge status={order.orderStatus} label="Order" />
                  </div>
                </div>

                {/* Items */}
                <ul className="mt-4 divide-y divide-slate-100 border-y border-slate-100">
                  {order.items.map((item) => (
                    <li key={item._id} className="flex justify-between py-2 text-sm">
                      <span>
                        {item.name} <span className="text-slate-400">× {item.quantity}</span>
                      </span>
                      <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
                    </li>
                  ))}
                </ul>

                {/* Footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-500">
                    {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Card (Stripe)'}
                  </p>

                  <div className="flex items-center gap-4">
                    {canVerify && (
                      <button
                        onClick={() => handleVerify(order)}
                        disabled={verifyingId === order._id}
                        className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline disabled:opacity-50"
                      >
                        <RefreshCw size={14} className={verifyingId === order._id ? 'animate-spin' : ''} />
                        Check payment status
                      </button>
                    )}
                    <p className="text-lg font-bold">{formatPrice(order.totalAmount)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}