import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Home from './pages/StorePage';
import Login from './pages/Login';
import Register from './pages/Register';
import AboutPage from './pages/AboutPage';
import CartPage from './pages/CartPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import OrdersPage from './pages/OrdersPage';
import AdminPage from './pages/AdminPage';

// With a footer full of links, React Router would open the next page still scrolled
// to the bottom. This jumps back to the top on every page change.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Stripe sends the customer here if they click "back" on the payment page
const PaymentCancelled = () => (
  <div className="mx-auto max-w-md px-4 py-24 text-center">
    <XCircle size={56} className="mx-auto text-amber-500" />
    <h1 className="mt-4 text-2xl font-bold">Payment cancelled</h1>
    <p className="mt-2 text-slate-500">You were not charged. Your cart is still saved.</p>
    <Link
      to="/cart"
      className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700"
    >
      Back to cart
    </Link>
  </div>
);

const NotFound = () => (
  <div className="mx-auto max-w-md px-4 py-24 text-center">
    <h1 className="text-4xl font-bold">404</h1>
    <p className="mt-2 text-slate-500">This page doesn&apos;t exist.</p>
    <Link to="/" className="mt-4 inline-block font-medium text-indigo-600 hover:underline">
      Back to store
    </Link>
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <CartProvider>
          {/* flex-col + min-h-screen + flex-1 on <main> pushes the footer to the bottom
              even on short pages (like an empty cart) */}
          <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
            <Navbar />
            <main className="flex-1">
              <Routes>
                {/* Public */}
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/payment-cancelled" element={<PaymentCancelled />} />

                {/* Logged-in users */}
                <Route path="/cart" element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
                <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
                <Route path="/payment-success" element={<ProtectedRoute><PaymentSuccessPage /></ProtectedRoute>} />

                {/* Admins only */}
                <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}