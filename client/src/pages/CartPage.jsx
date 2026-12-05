import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  ArrowRight,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  RotateCcw,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import EmptyState from '../components/common/EmptyState';
import { formatCurrency } from '../utils/formatters';
import toast from 'react-hot-toast';

const CartPage = () => {
  const { cartItems, loading, updateQuantity, removeFromCart, clearCart, cartTotal, cartCount } =
    useCart();
  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [appliedCode, setAppliedCode] = useState('');
  const navigate = useNavigate();

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const cleanCode = couponCode.trim().toUpperCase();
    if (cleanCode === 'INVOQE10') {
      setDiscountPercent(10);
      setAppliedCode('INVOQE10');
      toast.success('Coupon INVOQE10 applied! 10% discount added.');
    } else if (cleanCode === 'FESTIVE20' && cartTotal > 5000) {
      setDiscountPercent(20);
      setAppliedCode('FESTIVE20');
      toast.success('VIP Coupon FESTIVE20 applied! 20% discount added.');
    } else {
      toast.error('Invalid coupon code. Try code "INVOQE10"');
    }
  };

  const removeCoupon = () => {
    setDiscountPercent(0);
    setAppliedCode('');
    setCouponCode('');
    toast('Coupon removed', { icon: '🏷️' });
  };

  if (loading && cartItems.length === 0) {
    return (
      <div className="bg-slate-50 min-h-screen py-16 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Loading your cart...</p>
        </div>
      </div>
    );
  }

  if (cartCount === 0) {
    return (
      <div className="bg-slate-50 min-h-screen py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <EmptyState
            icon={ShoppingBag}
            title="Your Shopping Cart is Empty"
            description="Looks like you haven't added anything to your cart yet. Explore our top deals and trending products."
            actionLabel="Discover Products"
            actionLink="/products"
          />
        </div>
      </div>
    );
  }

  // Financial calculations
  const shippingFee = cartTotal > 999 ? 0 : 99;
  const discountAmount = Math.round((cartTotal * discountPercent) / 100);
  const finalTotal = Math.max(0, cartTotal - discountAmount + shippingFee);

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Title */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Shopping Cart
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {cartCount} {cartCount === 1 ? 'item' : 'items'} in your cart
            </p>
          </div>

          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to clear your cart?')) {
                clearCart();
                toast('Cart cleared', { icon: '🗑️' });
              }
            }}
            className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Cart
          </button>
        </div>

        {/* 2-Column Checkout Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Cart Items List */}
          <div className="lg:col-span-8 space-y-4">
            {cartItems.map((item) => {
              const product = item.product || {};
              const id = product._id || product.id || item.productId;
              const unitPrice = item.price ?? product.price ?? product.salePrice ?? 0;
              const originalPrice = product.originalPrice || 0;
              const itemTotal = unitPrice * item.quantity;
              const maxStock = product.stock ?? 99;
              const title = product.name || product.title || 'Product';
              const thumbnail = product.thumbnail || product.images?.[0] || '';

              return (
                <div
                  key={id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between transition hover:border-indigo-100"
                >
                  {/* Thumbnail & Info */}
                  <div className="flex items-center gap-4 flex-1">
                    <Link
                      to={`/product/${id}`}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200"
                    >
                      <img
                        src={thumbnail}
                        alt={title}
                        className="w-full h-full object-cover object-center"
                      />
                    </Link>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                        {product.brand || 'Invoqe'}
                      </span>
                      <Link
                        to={`/product/${id}`}
                        className="block font-semibold text-sm sm:text-base text-slate-900 hover:text-indigo-600 line-clamp-1 transition"
                      >
                        {title}
                      </Link>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>Unit: <strong>{formatCurrency(unitPrice)}</strong></span>
                        {originalPrice > unitPrice && (
                          <span className="line-through text-slate-400">
                            {formatCurrency(originalPrice)}
                          </span>
                        )}
                      </div>
                      {item.quantity >= maxStock && (
                        <div className="flex items-center gap-1 text-[11px] font-medium text-amber-600">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Max available stock reached ({maxStock})</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quantity Stepper & Price Subtotal */}
                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                      <button
                        onClick={() => updateQuantity(id, item.quantity - 1)}
                        className="px-2.5 py-1 text-slate-600 hover:bg-slate-200 font-bold text-sm"
                        title="Decrease quantity"
                      >
                        -
                      </button>
                      <span className="px-3 py-1 text-xs font-bold text-slate-900 bg-white">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(id, item.quantity + 1)}
                        disabled={item.quantity >= maxStock}
                        className="px-2.5 py-1 text-slate-600 hover:bg-slate-200 font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                        title={item.quantity >= maxStock ? 'Max available stock reached' : 'Increase quantity'}
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right min-w-[90px]">
                      <div className="font-bold text-base text-slate-900">
                        {formatCurrency(itemTotal)}
                      </div>
                    </div>

                    <button
                      onClick={() => removeFromCart(id)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Remove from cart"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Delivery Assurance Notice */}
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center gap-3 text-xs text-indigo-900">
              <Truck className="w-5 h-5 text-indigo-600 shrink-0" />
              <span>
                {cartTotal > 999
                  ? 'Yay! Your cart qualifies for ⚡ FREE Express Delivery (Delivery in 2-3 business days).'
                  : `Add ${formatCurrency(999 - cartTotal)} more to unlock FREE Express Delivery!`}
              </span>
            </div>
          </div>

          {/* Right Column: Order Summary Card */}
          <div className="lg:col-span-4 sticky top-28 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
              <h3 className="text-lg font-bold text-slate-900 pb-3 border-b border-slate-100">
                Order Summary
              </h3>

              {/* Coupon Box */}
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-indigo-600" />
                  Have a Promo Code?
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder='Try "INVOQE10"'
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs uppercase font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition"
                  >
                    Apply
                  </button>
                </div>
                {appliedCode && (
                  <div className="flex items-center justify-between text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                    <span>Coupon {appliedCode} applied ({discountPercent}% off)</span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-rose-600 font-bold hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </form>

              {/* Price Breakdown */}
              <div className="space-y-3 pt-3 border-t border-slate-100 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Bag Subtotal</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(cartTotal)}
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Coupon Discount</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600">
                  <span>Estimated Shipping</span>
                  <span className="font-semibold text-slate-900">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600 font-bold uppercase text-xs">FREE</span>
                    ) : (
                      formatCurrency(shippingFee)
                    )}
                  </span>
                </div>

                <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                  <span className="text-base font-bold text-slate-900">Total Payable</span>
                  <span className="text-2xl font-black text-slate-900">
                    {formatCurrency(finalTotal)}
                  </span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                onClick={() => {
                  toast.success('Proceeding to Checkout...');
                  navigate('/checkout', { state: { couponCode: appliedCode } });
                }}
                className="w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition active:scale-95"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Trust Guarantee */}
              <div className="flex items-center justify-center gap-2 text-slate-400 text-xs text-center pt-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>256-Bit SSL Encrypted Checkout</span>
              </div>
            </div>

            {/* Continue Shopping Link */}
            <div className="text-center">
              <Link
                to="/products"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                &larr; Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
