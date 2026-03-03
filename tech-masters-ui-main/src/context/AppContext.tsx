import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CartItem, Product, User, Address } from '@/types';
import { mockUser } from '@/data/mockData';

// --- Interfaces ---

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  itemCount: number;
  subtotal: number;
  gst: number;
  total: number;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User) => void;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
}

// ✅ NEW: Search Interface
interface SearchContextType {
  query: string;
  setQuery: (query: string) => void;
}

interface AppContextType {
  cart: CartContextType;
  auth: AuthContextType;
  search: SearchContextType; // ✅ Added here
}

// --- Context Creation ---
const AppContext = createContext<AppContextType | null>(null);

// --- Custom Hooks ---
export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const useCart = () => useApp().cart;
export const useAuth = () => useApp().auth;
export const useSearch = () => useApp().search; // ✅ Exported hook

// --- Provider ---
interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  // Cart State
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  
  // Auth State (start with mock user for demo)
  const [user, setUser] = useState<User | null>(mockUser);

  // ✅ Search State
  const [searchQuery, setSearchQuery] = useState('');

  // Cart Methods
  const addItem = useCallback((product: Product, quantity: number = 1) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setCartItems(prev => prev.filter(item => item.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setCartItems(prev =>
      prev.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  }, [removeItem]);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + gst;

  // Auth Methods
  const login = useCallback((userData: User) => {
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setCartItems([]);
  }, []);

  const updateUser = useCallback((data: Partial<User>) => {
    setUser(prev => (prev ? { ...prev, ...data } : null));
  }, []);

  // ✅ Context Value
  const value: AppContextType = {
    cart: {
      items: cartItems,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      itemCount,
      subtotal,
      gst,
      total,
    },
    auth: {
      user,
      isAuthenticated: !!user,
      login,
      logout,
      updateUser,
    },
    search: { // ✅ Added to value
      query: searchQuery,
      setQuery: setSearchQuery,
    },
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};