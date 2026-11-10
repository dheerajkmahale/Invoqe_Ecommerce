import React, { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem('invoqe_cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('invoqe_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product, quantity = 1) => {
    setCartItems((prevItems) => {
      const existingIndex = prevItems.findIndex(
        (item) => (item.product._id || item.product.id) === (product._id || product.id)
      );

      const maxStock = product.stock ?? 99;

      if (existingIndex > -1) {
        const currentQty = prevItems[existingIndex].quantity;
        const newQty = Math.min(currentQty + quantity, maxStock);
        if (newQty === currentQty) {
          toast.error(`Only ${maxStock} units available in stock`);
          return prevItems;
        }
        const updated = [...prevItems];
        updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
        toast.success(`Updated "${product.title || product.name}" quantity (${newQty})`);
        return updated;
      } else {
        const initialQty = Math.min(quantity, maxStock);
        if (initialQty <= 0) {
          toast.error('Item is currently out of stock');
          return prevItems;
        }
        toast.success(`Added "${product.title || product.name}" to cart`);
        return [...prevItems, { product, quantity: initialQty }];
      }
    });
  };

  const removeFromCart = (productId) => {
    setCartItems((prev) => {
      const filtered = prev.filter(
        (item) => (item.product._id || item.product.id) !== productId
      );
      toast('Item removed from cart', { icon: '🗑️' });
      return filtered;
    });
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => {
        if ((item.product._id || item.product.id) === productId) {
          const maxStock = item.product.stock ?? 99;
          const cappedQty = Math.min(newQuantity, maxStock);
          return { ...item, quantity: cappedQty };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const cartTotal = cartItems.reduce((acc, item) => {
    const price = item.product.salePrice ?? item.product.price ?? 0;
    return acc + price * item.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

