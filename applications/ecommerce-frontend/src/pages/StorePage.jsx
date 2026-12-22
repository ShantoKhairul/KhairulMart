import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Banknote, BadgeCheck, RotateCcw, Search, Loader2 } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import { getErrorMessage } from '../utils/helpers';

const PAGE_SIZE = 12;
const TRUST = [
  [Truck, 'Fast Delivery'],
  [Banknote, 'Cash on Delivery'],
  [BadgeCheck, '100% Authentic'],
  [RotateCcw, 'Easy Returns'],
];

export default function StorePage() {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [catalog, setCatalog] = useState([]); // for category pills and flash deals
  const [products, setProducts] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    api.get('/products', { params: { limit: 100 } })
      .then(({ data }) => setCatalog(data.products))
      .catch(() => {});
  }, []);

  // Debounce the search box
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let ignore = false; // drop out-of-order responses
    setLoading(true);
    setError('');
    api.get('/products', { params: { page, limit: PAGE_SIZE, search: search || undefined, category: category || undefined } })
      .then(({ data }) => { if (!ignore) { setProducts(data.products); setPages(data.pages); } })
      .catch((err) => { if (!ignore) setError(getErrorMessage(err)); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [page, search, category]);

  const handleAdd = async (product) => {
    if (!user) return navigate('/login', { state: { from: '/' } });
    setAddingId(product._id);
    try {
      await addToCart(product._id, 1);
      setToast(`${product.name} added to cart`);
    } catch (err) {
      setToast(getErrorMessage(err));
    } finally {
      setAddingId(null);
      setTimeout(() => setToast(''), 2500);
    }
  };

  const categories = [...new Set(catalog.map((p) => p.category))].sort();
  const deals = catalog.filter((p) => p.isFlashSale === true && (!category || p.category === category));

  const grid = (list) => (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {list.map((p) => <ProductCard key={p._id} product={p} onAdd={handleAdd} adding={addingId === p._id} />)}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {/* Hero banner */}
        <section className="rounded-2xl px-6 py-10 sm:px-10 sm:py-14 bg-[#D84315] text-white">
          <h1 className="text-3xl font-bold sm:text-4xl">Big deals, every day</h1>
          <p lang="bn" className="mt-2">পছন্দ আপনার, পৌঁছে দেওয়ার দায়িত্ব আমাদের</p>
          <button onClick={() => document.getElementById('all-products')?.scrollIntoView({ behavior: 'smooth' })}
            className="mt-5 rounded-lg bg-white px-5 py-2.5 font-semibold text-[#D84315]">
            Shop now
          </button>
        </section>

        {/* Trust strip */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {TRUST.map(([Icon, title]) => (
            <div key={title} className="flex items-center gap-3 rounded-xl bg-white p-4 text-sm font-medium shadow-sm">
              <Icon size={24} className="shrink-0 text-[#D81B60]" /> {title}
            </div>
          ))}
        </section>

        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search products..."
            className="w-full rounded-xl bg-white py-3 pl-10 pr-4 shadow-sm outline-none focus:ring-2 focus:ring-[#D81B60]" />
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap gap-2">
          {['', ...categories].map((c) => (
            <button key={c || 'all'} onClick={() => { setCategory(c); setPage(1); }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${category === c ? 'bg-[#D81B60] text-white' : 'bg-white text-gray-600'}`}>
              {c || 'All'}
            </button>
          ))}
        </div>

        {!search && deals.length > 0 && (
          <section>
            <h2 className="mb-3 text-xl font-bold">🔥 Flash Sale / Hot Deals</h2>
            {grid(deals)}
          </section>
        )}

        <section id="all-products" className="scroll-mt-20">
          <h2 className="mb-3 text-xl font-bold">Just For You (All Products)</h2>
          {loading ? (
            <Loader2 size={36} className="mx-auto my-16 animate-spin text-[#D81B60]" />
          ) : error ? (
            <p className="rounded-xl bg-red-50 p-6 text-center text-red-600">{error}</p>
          ) : products.length === 0 ? (
            <p className="rounded-xl bg-white p-12 text-center text-gray-500">No products found.</p>
          ) : grid(products)}

          {pages > 1 && !loading && (
            <div className="mt-6 flex items-center justify-center gap-4 text-sm">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg bg-white px-4 py-2 disabled:opacity-40">Previous</button>
              <span>Page {page} of {pages}</span>
              <button disabled={page === pages} onClick={() => setPage(page + 1)} className="rounded-lg bg-white px-4 py-2 disabled:opacity-40">Next</button>
            </div>
          )}
        </section>
      </div>

      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 rounded-xl bg-gray-900 px-4 py-3 text-sm text-white shadow-lg">{toast}</div>
      )}
    </div>
  );
}