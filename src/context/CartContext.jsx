import { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [customer, setCustomer] = useState(null);

  const addItem = (product) => {
    setItems(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        return prev.map(i =>
          i.productId === product.id
            ? { ...i, quantity: i.quantity + 1, subtotal: (i.quantity + 1) * i.price }
            : i
        );
      }
      return [...prev, {
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        subtotal: product.price,
        maxStock: product.quantity,
      }];
    });
  };

  const removeItem = (productId) => {
    setItems(prev => prev.filter(i => i.productId !== productId));
  };

  const updateQuantity = (productId, qty) => {
    if (qty <= 0) return removeItem(productId);
    setItems(prev => prev.map(i =>
      i.productId === productId
        ? { ...i, quantity: qty, subtotal: qty * i.price }
        : i
    ));
  };

  const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
  const tax = subtotal * 0.16; // 16% VAT
  const discountAmount = subtotal * (discount / 100);
  const total = subtotal + tax - discountAmount;

  const clearCart = () => {
    setItems([]);
    setDiscount(0);
    setCustomer(null);
  };

  return (
    <CartContext.Provider value={{
      items, addItem, removeItem, updateQuantity,
      discount, setDiscount, customer, setCustomer,
      subtotal, tax, discountAmount, total, clearCart,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
