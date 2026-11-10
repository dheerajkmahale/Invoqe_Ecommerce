import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { cartService } from '../services/cartService';

const CartContext = createContext();

const GUEST_CART_KEY = 'invoqe_guest_cart';

export const CartProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const syncInProgress = useRef(false);

  // Load guest cart from localStorage
  const loadGuestCart = () => {
    try {
      const saved = localStorage.getItem(GUEST_CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  // Synchronize cart state on auth status change
  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;
    setLoading(true);

    const initCart = async () => {
      if (isAuthenticated) {
        if (syncInProgress.current) return;
        syncInProgress.current = true;

        try {
          const guestItems = loadGuestCart();
          if (guestItems.length > 0) {
            // Format guest items for backend sync
            const formatted = guestItems.map((item) => ({
              productId: item.product?._id || item.product?.id,
              quantity: item.quantity,
            }));

            const syncRes = await cartService.syncCart(formatted);
            if (isMounted && syncRes?.data?.cart) {
              setCartItems(syncRes.data.cart.items || []);
              localStorage.removeItem(GUEST_CART_KEY);
            }
          } else {
            const res = await cartService.getCart();
            if (isMounted && res?.data?.cart) {
              setCartItems(res.data.cart.items || []);
            }
          }
        } catch (err) {
          console.error('[CartContext] Failed to load server cart:', err);
          // Fallback to guest cart if server fails
          if (isMounted) setCartItems(loadGuestCart());
        } finally {
          syncInProgress.current = false;
          if (isMounted) setLoading(false);
        }
      } else {
        // Guest mode
        if (isMounted) {
          setCartItems(loadGuestCart());
          setLoading(false);
        }
      }
    };

    initCart();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, authLoading]);

  // Persist guest cart to localStorage when not authenticated
  useEffect(() => {
    if (!isAuthenticated && !loading && !authLoading) {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cartItems));
    }
  }, [cartItems, isAuthenticated, loading, authLoading]);

  /**
   * Add a product to cart (guest or authenticated)
   */
  const addToCart = async (product, quantity = 1) => {
    const prodId = product._id || product.id;
    const productName = product.name || product.title || 'Product';
    const maxStock = product.stock ?? 99;

    if (maxStock <= 0) {
      toast.error(`"${productName}" is currently out of stock`);
      return;
    }

    if (isAuthenticated) {
      try {
        const res = await cartService.addToCart(prodId, quantity);
        if (res?.data?.cart) {
          setCartItems(res.data.cart.items || []);
          toast.success(`Added "${productName}" to cart`);
        }
      } catch (err) {
        toast.error(err.message || `Failed to add "${productName}" to cart`);
      }
    } else {
      // Guest local cart handling
      setCartItems((prevItems) => {
        const existingIndex = prevItems.findIndex(
          (item) => (item.product?._id || item.product?.id) === prodId
        );

        if (existingIndex > -1) {
          const currentQty = prevItems[existingIndex].quantity;
          const newQty = Math.min(currentQty + quantity, maxStock);
          if (newQty === currentQty) {
            toast.error(`Only ${maxStock} units available in stock`);
            return prevItems;
          }
          const updated = [...prevItems];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: newQty,
            price: product.price ?? updated[existingIndex].price,
          };
          toast.success(`Updated "${productName}" quantity (${newQty})`);
          return updated;
        } else {
          const initialQty = Math.min(quantity, maxStock);
          toast.success(`Added "${productName}" to cart`);
          return [
            ...prevItems,
            {
              product: {
                _id: prodId,
                name: productName,
                title: productName,
                brand: product.brand,
                price: product.price,
                originalPrice: product.originalPrice,
                thumbnail: product.thumbnail || product.images?.[0],
                images: product.images,
                stock: product.stock,
                categorySlug: product.categorySlug,
                categoryName: product.categoryName,
              },
              quantity: initialQty,
              price: product.price,
            },
          ];
        }
      });
    }
  };

  /**
   * Update quantity of a cart item
   */
  const updateQuantity = async (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    if (isAuthenticated) {
      try {
        const res = await cartService.updateQuantity(productId, newQuantity);
        if (res?.data?.cart) {
          setCartItems(res.data.cart.items || []);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to update quantity');
      }
    } else {
      setCartItems((prev) =>
        prev.map((item) => {
          const itemId = item.product?._id || item.product?.id;
          if (itemId === productId) {
            const maxStock = item.product?.stock ?? 99;
            const capped = Math.min(newQuantity, maxStock);
            if (newQuantity > maxStock) {
              toast.error(`Only ${maxStock} units available in stock`);
            }
            return { ...item, quantity: capped };
          }
          return item;
        })
      );
    }
  };

  /**
   * Remove single product from cart
   */
  const removeFromCart = async (productId) => {
    if (isAuthenticated) {
      try {
        const res = await cartService.removeFromCart(productId);
        if (res?.data?.cart) {
          setCartItems(res.data.cart.items || []);
          toast('Item removed from cart', { icon: '🗑️' });
        }
      } catch (err) {
        toast.error(err.message || 'Failed to remove item');
      }
    } else {
      setCartItems((prev) => {
        const filtered = prev.filter(
          (item) => (item.product?._id || item.product?.id) !== productId
        );
        toast('Item removed from cart', { icon: '🗑️' });
        return filtered;
      });
    }
  };

  /**
   * Clear all items in cart
   */
  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        await cartService.clearCart();
        setCartItems([]);
      } catch (err) {
        toast.error(err.message || 'Failed to clear cart');
      }
    } else {
      setCartItems([]);
      localStorage.removeItem(GUEST_CART_KEY);
    }
  };

  const cartCount = cartItems.reduce((acc, item) => acc + (item.quantity || 0), 0);

  const cartTotal = cartItems.reduce((acc, item) => {
    const itemPrice = item.price ?? item.product?.price ?? item.product?.salePrice ?? 0;
    return acc + itemPrice * (item.quantity || 1);
  }, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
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
