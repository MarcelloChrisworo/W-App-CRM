import React, { createContext, useContext, useState } from 'react';
import { CartItem, MenuItem, UserVoucher } from '../types';

interface CartContextValue {
  items: CartItem[];
  selectedVoucher: UserVoucher | null;
  usePoints: boolean;
  addItem: (item: Omit<CartItem, 'cartItemId'>) => void;
  quickAdd: (menu: MenuItem) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  setSelectedVoucher: (voucher: UserVoucher | null) => void;
  setUsePoints: (use: boolean) => void;
  totalCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedVoucher, setSelectedVoucher] = useState<UserVoucher | null>(null);
  const [usePoints, setUsePoints] = useState(false);

  const addItem = (incoming: Omit<CartItem, 'cartItemId'>) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.menu.id === incoming.menu.id &&
          i.temperature === incoming.temperature &&
          i.size === incoming.size &&
          i.sweetness === incoming.sweetness &&
          (i.customNotes ?? '') === (incoming.customNotes ?? '')
      );
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = {
          ...clone[idx],
          quantity: clone[idx].quantity + incoming.quantity,
        };
        return clone;
      }
      return [
        ...prev,
        {
          ...incoming,
          cartItemId: `${incoming.menu.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ];
    });
  };

  const quickAdd = (menu: MenuItem) => {
    addItem({
      menu,
      quantity: 1,
      temperature: menu.supportsIced ? 'DINGIN' : menu.supportsHot ? 'PANAS' : undefined,
      size: 'REGULER',
      sweetness: menu.supportsSweetness ? 'SEDIKIT' : undefined,
    });
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (cartItemId: string) => {
    setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const clearCart = () => {
    setItems([]);
    setSelectedVoucher(null);
    setUsePoints(false);
  };

  const totalCount = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce((s, i) => {
    const unit =
      i.menu.basePrice + (i.size === 'BESAR' ? i.menu.largeSizeUpcharge : 0);
    return s + unit * i.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        selectedVoucher,
        usePoints,
        addItem,
        quickAdd,
        updateQuantity,
        removeItem,
        clearCart,
        setSelectedVoucher,
        setUsePoints,
        totalCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
