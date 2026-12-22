/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], totalPrice: 0 });
  // Start as "loading" when someone is logged in, so the cart page never flashes "empty"
  const [loading, setLoading] = useState(!!user);

  const refreshCart = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await api.get('/cart');
      setCart(data);
    } catch {
      // A failed cart load shouldn't break the whole app
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // The backend returns the full updated cart for both calls below
  const addToCart = async (productId, quantity = 1) => {
    const { data } = await api.post('/cart', { productId, quantity });
    setCart(data);
  };

  const removeFromCart = async (productId) => {
    const { data } = await api.delete(`/cart/${productId}`);
    setCart(data);
  };

  const items = user ? cart.items : [];
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = user ? cart.totalPrice : 0;

  return (
    <CartContext.Provider
      value={{ items, cartCount, totalPrice, loading, addToCart, removeFromCart, refreshCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>');
  return context;
};