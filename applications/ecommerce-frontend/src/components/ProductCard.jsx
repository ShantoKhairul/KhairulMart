import { useState } from 'react';
import { ShoppingCart, Loader2, Package } from 'lucide-react';
import { formatPrice } from '../utils/helpers';

export default function ProductCard({ product, onAdd, adding }) {
  const [broken, setBroken] = useState(false); // image failed to load
  const finalPrice = product.finalPrice ?? product.price;
  const discount = finalPrice < product.price ? Math.round((1 - finalPrice / product.price) * 100) : 0;
  const outOfStock = product.stock === 0;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-white shadow-sm transition hover:shadow-lg">
      <div className="relative aspect-square bg-gray-100">
        {product.image && !broken ? (
          <img src={product.image} alt={product.name} loading="lazy" onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300"><Package size={48} /></div>
        )}
        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded-md bg-[#D81B60] px-2 py-0.5 text-xs font-bold text-white">-{discount}%</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 flex-1 text-sm font-medium">{product.name}</h3>
        <p className="mt-1 text-xs text-amber-500">★ {Number(product.rating ?? 4.7).toFixed(1)}</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-bold text-[#D81B60]">{formatPrice(finalPrice)}</span>
          {discount > 0 && <span className="text-xs text-gray-400 line-through">{formatPrice(product.price)}</span>}
        </div>
        <p className={`text-xs ${outOfStock ? 'text-red-500' : product.stock <= 5 ? 'text-amber-600' : 'text-gray-400'}`}>
          {outOfStock ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
        </p>
        <button onClick={() => onAdd(product)} disabled={outOfStock || adding}
          className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-[#D81B60] py-2 text-sm font-medium text-white hover:bg-[#AD1457] disabled:bg-gray-300">
          {adding ? <Loader2 size={16} className="animate-spin" /> : <ShoppingCart size={16} />} Add to Cart
        </button>
      </div>
    </div>
  );
}