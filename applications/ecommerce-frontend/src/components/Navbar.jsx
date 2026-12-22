import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Store, Info, ShoppingCart, Package, ShieldCheck, LogIn, LogOut, UserPlus, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { BRAND_NAME, TAGLINE } from '../utils/brand';

const base = 'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition';
const linkClass = ({ isActive }) => `${base} ${isActive ? 'bg-white text-[#D81B60]' : 'text-white hover:bg-white/15'}`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const close = () => setOpen(false);

  const handleLogout = () => { logout(); close(); navigate('/login'); };

  // Order: Store, Cart, Orders, Admin, About
  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={close}><Store size={18} /> Store</NavLink>
      <NavLink to="/cart" className={linkClass} onClick={close}>
        <ShoppingCart size={18} /> Cart
        {cartCount > 0 && (
          <span className="rounded-full bg-amber-300 px-1.5 text-xs font-bold text-slate-900">{cartCount}</span>
        )}
      </NavLink>
      {user && <NavLink to="/orders" className={linkClass} onClick={close}><Package size={18} /> Orders</NavLink>}
      {isAdmin && <NavLink to="/admin" className={linkClass} onClick={close}><ShieldCheck size={18} /> Admin</NavLink>}
      <NavLink to="/about" className={linkClass} onClick={close}><Info size={18} /> About</NavLink>
    </>
  );

  // Account actions are kept apart from the navigation links
  const account = user ? (
    <button onClick={handleLogout} className={`${base} text-white hover:bg-white/15`}><LogOut size={18} /> Logout</button>
  ) : (
    <>
      <NavLink to="/login" className={linkClass} onClick={close}><LogIn size={18} /> Login</NavLink>
      <NavLink to="/register" className={linkClass} onClick={close}><UserPlus size={18} /> Register</NavLink>
    </>
  );

  return (
    <header className="sticky top-0 z-40 bg-[#D81B60] text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" onClick={close} className="flex min-w-0 items-center gap-3">
          <img src="/logo.png" alt={`${BRAND_NAME} logo`} className="h-10 w-10 shrink-0 rounded-lg bg-white object-cover" />
          <span className="flex min-w-0 flex-col">
            <span className="text-lg font-bold leading-tight">{BRAND_NAME}</span>
            <span lang="bn" className="truncate text-[11px] leading-snug">{TAGLINE}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {links}
          <span className="mx-1 h-6 w-px bg-white/40" />
          {account}
        </nav>
        <button className="rounded-lg p-2 hover:bg-white/15 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t border-white/20 p-3 lg:hidden">{links}{account}</nav>
      )}
    </header>
  );
}