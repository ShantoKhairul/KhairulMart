import { useState, useEffect, useCallback } from 'react';
import { Loader2, Pencil, Trash2, Plus, Save, X, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import { formatPrice, formatDate, getErrorMessage } from '../utils/helpers';

const ORDER_STATUSES = ['processing', 'shipped', 'delivered', 'cancelled'];
const PAGE_SIZE = 10;
const emptyForm = { name: '', description: '', price: '', category: '', stock: '', image: '', discountPrice: '', rating: '', isFlashSale: false };
const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';

/* ------------------------------------------------------------------ */
/* Products tab: create / edit form + product list                     */
/* ------------------------------------------------------------------ */
function ProductsTab() {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null); // null = "add" mode
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState(null); // { type: 'success' | 'error', text }
  const [deletingId, setDeletingId] = useState(null);

  const loadProducts = useCallback(async () => {
    try {
      const { data } = await api.get('/products', { params: { page, limit: PAGE_SIZE } });
      setProducts(data.products);
      setPages(data.pages);
      setListError('');
    } catch (err) {
      setListError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const startEdit = (product) => {
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      stock: String(product.stock),
      image: product.image?.startsWith('data:') ? '' : product.image || '',
      discountPrice: product.discountPrice ?? '',
      rating: product.rating || '',
      isFlashSale: !!product.isFlashSale,
    });
    setEditingId(product._id);
    setFormMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' }); // bring the form into view
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormMessage(null);
    setSaving(true);

    const wasEditing = !!editingId;
    // Inputs give us strings, but the API expects numbers
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      image: form.image.trim() || undefined, // empty = keep the current image
      discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
      rating: form.rating === '' ? undefined : Number(form.rating),
      isFlashSale: form.isFlashSale,
    };

    try {
      if (wasEditing) {
        await api.put(`/products/${editingId}`, payload);
      } else {
        await api.post('/products', payload);
      }
      setFormMessage({ type: 'success', text: wasEditing ? 'Product updated.' : 'Product created.' });
      resetForm();

      // The API lists newest first, so a new product shows up on page 1
      if (!wasEditing && page !== 1) setPage(1);
      else await loadProducts();
    } catch (err) {
      setFormMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;

    setDeletingId(product._id);
    try {
      await api.delete(`/products/${product._id}`);
      if (editingId === product._id) resetForm();
      // If we just deleted the last item on this page, step back one page
      if (products.length === 1 && page > 1) setPage(page - 1);
      else await loadProducts();
    } catch (err) {
      setListError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Form */}
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">{editingId ? 'Edit product' : 'Add a new product'}</h2>

        {formMessage && (
          <div
            className={`mb-4 rounded-lg px-4 py-3 text-sm ${
              formMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
            }`}
          >
            {formMessage.text}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
            <input name="name" value={form.name} onChange={handleChange} required className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
            <input name="category" value={form.category} onChange={handleChange} required className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Price (৳)</label>
            <input
              type="number" name="price" min="0" step="0.01"
              value={form.price} onChange={handleChange} required className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Stock</label>
            <input
              type="number" name="stock" min="0" step="1"
              value={form.stock} onChange={handleChange} required className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Image URL (optional)</label>
            <input type="text" name="image" value={form.image} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Discount price (৳, optional)</label>
            <input
              type="number" name="discountPrice" min="0" step="0.01"
              value={form.discountPrice} onChange={handleChange} className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Rating 1–5 (optional)</label>
            <input
              type="number" name="rating" min="1" max="5" step="0.1"
              value={form.rating} onChange={handleChange} className={inputClass}
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
            <input type="checkbox" name="isFlashSale" checked={form.isFlashSale} onChange={handleChange} /> Flash sale
          </label>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <textarea
              name="description" rows="3"
              value={form.description} onChange={handleChange} required className={inputClass}
            />
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : editingId ? <Save size={18} /> : <Plus size={18} />}
            {editingId ? 'Save changes' : 'Add product'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              <X size={18} /> Cancel
            </button>
          )}
        </div>
      </form>

      {/* List */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <h2 className="border-b border-slate-200 px-6 py-4 text-lg font-semibold">All products</h2>

        {listError && <div className="m-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{listError}</div>}

        {loading ? (
          <div className="flex justify-center py-16 text-indigo-600">
            <Loader2 size={32} className="animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <p className="py-16 text-center text-slate-500">No products yet. Add your first one above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Price</th>
                  <th className="px-6 py-3">Stock</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium">{product.name}</td>
                    <td className="px-6 py-3 text-slate-600">{product.category}</td>
                    <td className="px-6 py-3">{formatPrice(product.price)}</td>
                    <td className={`px-6 py-3 ${product.stock === 0 ? 'font-medium text-red-500' : ''}`}>
                      {product.stock}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex justify-end gap-3">
                        <button
                          onClick={() => startEdit(product)}
                          className="flex items-center gap-1 text-indigo-600 hover:underline"
                        >
                          <Pencil size={14} /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(product)}
                          disabled={deletingId === product._id}
                          className="flex items-center gap-1 text-red-500 hover:underline disabled:opacity-50"
                        >
                          {deletingId === product._id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-center gap-4 border-t border-slate-200 py-4">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <span className="text-sm text-slate-500">Page {page} of {pages}</span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === pages}
              className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-40"
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Orders tab: every customer's orders + status dropdown               */
/* ------------------------------------------------------------------ */
function OrdersTab() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    api
      .get('/orders')
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = async (order, newStatus) => {
    if (newStatus === order.orderStatus) return;

    // Cancelling is permanent on the backend, so ask first
    if (newStatus === 'cancelled') {
      const refundNote =
        order.paymentMethod === 'STRIPE' && order.paymentStatus === 'paid'
          ? '\n\nThis order was paid by card. You must also refund it in the Stripe dashboard.'
          : '';
      const ok = window.confirm(
        `Cancel this order? Stock will be restored and a cancelled order cannot be changed again.${refundNote}`
      );
      if (!ok) return; // the dropdown is controlled, so it snaps back to the old value
    }

    setError('');
    setUpdatingId(order._id);
    try {
      const { data } = await api.put(`/orders/${order._id}/status`, { orderStatus: newStatus });
      // The response's "user" field is just an id (not populated), so we only copy
      // the two fields that can change and keep the customer's name/email we already have.
      setOrders((prev) =>
        prev.map((o) =>
          o._id === order._id ? { ...o, orderStatus: data.orderStatus, paymentStatus: data.paymentStatus } : o
        )
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-indigo-600">
        <Loader2 size={32} className="animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>}

      {orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 py-20 text-center text-slate-500">
          No orders yet.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-semibold">#{order._id.slice(-8).toUpperCase()}</p>
                  <p className="text-sm text-slate-600">
                    {order.user?.name ?? 'Deleted user'}
                    {order.user?.email && <span className="text-slate-400"> · {order.user.email}</span>}
                  </p>
                  <p className="text-xs text-slate-400">{formatDate(order.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={order.paymentStatus} label="Payment" />
                  <StatusBadge status={order.orderStatus} label="Order" />
                </div>
              </div>

              <p className="mt-3 text-sm text-slate-600">
                {order.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="text-sm text-slate-500">
                  {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Card (Stripe)'} ·{' '}
                  <span className="text-base font-bold text-slate-900">{formatPrice(order.totalAmount)}</span>
                </div>

                <div className="flex items-center gap-2">
                  {updatingId === order._id && <Loader2 size={16} className="animate-spin text-indigo-600" />}
                  <select
                    value={order.orderStatus}
                    onChange={(e) => handleStatusChange(order, e.target.value)}
                    disabled={updatingId === order._id || order.orderStatus === 'cancelled'}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page with two tabs                                                  */
/* ------------------------------------------------------------------ */
export default function AdminPage() {
  const [tab, setTab] = useState('products');

  const tabClass = (name) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition ${
      tab === name ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'
    }`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Admin Panel</h1>

      <div className="mb-6 flex gap-2">
        <button className={tabClass('products')} onClick={() => setTab('products')}>Products</button>
        <button className={tabClass('orders')} onClick={() => setTab('orders')}>Orders</button>
      </div>

      {tab === 'products' ? <ProductsTab /> : <OrdersTab />}
    </div>
  );
}