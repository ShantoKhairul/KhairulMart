import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Loader2, ShoppingCart, Banknote, CreditCard, Package } from 'lucide-react';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { formatPrice, getErrorMessage } from '../utils/helpers';

export default function CartPage() {
  const { items, totalPrice, loading, removeFromCart, refreshCart } = useCart();
  const navigate = useNavigate();
  const [removingId, setRemovingId] = useState(null);
  const [checkingOut, setCheckingOut] = useState(null); // null | 'COD' | 'STRIPE'
  const [error, setError] = useState('');

  const busy = removingId !== null || checkingOut !== null;

  const handleRemove = async (productId) => {
    setError('');
    setRemovingId(productId);
    try {
      await removeFromCart(productId);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRemovingId(null);
    }
  };

  const handleCheckout = async (paymentMethod) => {
    setError('');
    setCheckingOut(paymentMethod);
    try {
      // We only send the payment method. The server reads the cart and the real
      // prices itself, so the browser can never choose its own price.
      const { data } = await api.post('/orders/checkout', { paymentMethod });

      if (paymentMethod === 'STRIPE') {
        // Leave our site and go to Stripe's hosted payment page.
        // (A full page change, not React Router, because it's an external URL.)
        window.location.href = data.sessionUrl;
        return; // keep the button in its loading state while the browser navigates
      }

      // COD: the backend already deducted stock and emptied the cart
      await refreshCart();
      navigate('/orders', { state: { justOrdered: true } });
    } catch (err) {
      // e.g. "Not enough stock for "Phone". Available: 2"
      setError(getErrorMessage(err));
      setCheckingOut(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-32 text-indigo-600">
        <Loader2 size={36} className="animate-spin" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <ShoppingCart size={32} />
        </div>
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-slate-500">Looks like you haven&apos;t added anything yet.</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Your Cart</h1>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Items */}
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => (
            <div
              key={item.product._id}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-slate-100 text-indigo-300 sm:flex">
                <Package size={32} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold">{item.product.name}</h3>
                <p className="text-sm text-slate-500">{item.product.category}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {formatPrice(item.product.finalPrice ?? item.product.price)} × {item.quantity}
                </p>
              </div>

              <div className="text-right">
                <p className="font-bold">{formatPrice(item.subtotal)}</p>
                <button
                  onClick={() => handleRemove(item.product._id)}
                  disabled={busy}
                  className="mt-2 inline-flex items-center gap-1 text-sm text-red-500 hover:text-red-700 disabled:opacity-40"
                >
                  {removingId === item.product._id ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <h2 className="mb-4 text-lg font-semibold">Order summary</h2>

          <div className="flex justify-between text-sm text-slate-600">
            <span>Items ({items.reduce((n, i) => n + i.quantity, 0)})</span>
            <span>{formatPrice(totalPrice)}</span>
          </div>
          <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-lg font-bold">
            <span>Total</span>
            <span>{formatPrice(totalPrice)}</span>
          </div>

          <div className="mt-6 space-y-3">
            <button
              onClick={() => handleCheckout('STRIPE')}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {checkingOut === 'STRIPE' ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />}
              Pay with Card (Stripe)
            </button>

            <button
              onClick={() => handleCheckout('COD')}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white py-3 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {checkingOut === 'COD' ? <Loader2 size={18} className="animate-spin" /> : <Banknote size={18} />}
              Cash on Delivery
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Prices and stock are re-checked by the server when you check out.
          </p>
        </div>
      </div>
    </div>
  );
}