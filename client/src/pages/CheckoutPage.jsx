import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  CreditCard,
  Truck,
  Loader2,
  PackageCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { orderService } from '../services/orderService';
import { formatCurrency } from '../utils/formatters';
import toast from 'react-hot-toast';

const CheckoutPage = () => {
  const { user } = useAuth();
  const { cartItems, cartTotal, clearCart } = useCart();
  const location = useLocation();
  const initialCoupon = (location.state?.couponCode || '').trim().toUpperCase();

  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    pincode: user?.address?.pincode || user?.address?.postalCode || '',
    paymentMethod: 'card',
  });

  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [discountPercent, setDiscountPercent] = useState(() => {
    if (initialCoupon === 'INVOQE10') return 10;
    if (initialCoupon === 'FESTIVE20' && cartTotal > 5000) return 20;
    return 0;
  });
  const [appliedCode, setAppliedCode] = useState(() => {
    if (initialCoupon === 'INVOQE10') return 'INVOQE10';
    if (initialCoupon === 'FESTIVE20' && cartTotal > 5000) return 'FESTIVE20';
    return '';
  });
  const [submitting, setSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  // Sync profile when user loads
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        phone: prev.phone || user.phone || '',
        email: prev.email || user.email || '',
        address: prev.address || user.address?.street || '',
        city: prev.city || user.address?.city || '',
        state: prev.state || user.address?.state || '',
        pincode: prev.pincode || user.address?.pincode || user.address?.postalCode || '',
      }));
    }
  }, [user]);

  // Price calculations
  const discountAmount = Math.round((cartTotal * discountPercent) / 100);
  const priceAfterDiscount = Math.max(0, cartTotal - discountAmount);
  const shippingFee = priceAfterDiscount > 999 ? 0 : 99;
  const finalTotal = priceAfterDiscount + shippingFee;

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const clean = couponCode.trim().toUpperCase();
    if (clean === 'INVOQE10') {
      setDiscountPercent(10);
      setAppliedCode('INVOQE10');
      toast.success('Coupon INVOQE10 applied! 10% discount added.');
    } else if (clean === 'FESTIVE20' && cartTotal > 5000) {
      setDiscountPercent(20);
      setAppliedCode('FESTIVE20');
      toast.success('VIP Coupon FESTIVE20 applied! 20% discount added.');
    } else {
      toast.error('Invalid coupon code. Try "INVOQE10"');
    }
  };

  const removeCoupon = () => {
    setDiscountPercent(0);
    setAppliedCode('');
    setCouponCode('');
    toast('Coupon removed', { icon: '🏷️' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.fullName.trim() ||
      !formData.phone.trim() ||
      !formData.address.trim() ||
      !formData.city.trim() ||
      !formData.state.trim() ||
      !formData.pincode.trim()
    ) {
      toast.error('Please fill in all mandatory shipping address fields');
      return;
    }

    if (cartItems.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    setSubmitting(true);
    try {
      const orderPayload = {
        orderItems: cartItems.map((item) => ({
          productId: item.product?._id || item.product?.id,
          quantity: item.quantity,
        })),
        shippingAddress: {
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          address: formData.address.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          country: 'India',
        },
        paymentMethod: formData.paymentMethod,
        couponCode: appliedCode,
      };

      const res = await orderService.createOrder(orderPayload);
      if (res?.data?.order) {
        setPlacedOrder(res.data.order);
        setOrderPlaced(true);
        clearCart();
        toast.success('Order placed successfully!');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderPlaced && placedOrder) {
    return (
      <div className="bg-slate-50 min-h-screen py-16">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 shadow-sm space-y-6">
            <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center ring-8 ring-emerald-50/50">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Order Confirmed!
              </h1>
              <p className="text-sm text-slate-500">
                Thank you for shopping with Invoqe. Your order has been registered in our system and is being processed for dispatch.
              </p>
            </div>

            {/* Tracking Badge */}
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between text-xs">
              <div className="text-left">
                <span className="text-[10px] uppercase font-bold text-indigo-500 block">
                  Tracking Number
                </span>
                <span className="font-mono font-bold text-indigo-900 text-sm">
                  {placedOrder.trackingNumber}
                </span>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] capitalize">
                {placedOrder.orderStatus}
              </span>
            </div>

            {/* Order Details Breakdown */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 text-left text-xs space-y-3">
              <div className="flex justify-between text-slate-600">
                <span>Order Reference:</span>
                <span className="font-mono font-bold text-slate-900">{placedOrder._id}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping Recipient:</span>
                <span className="font-semibold text-slate-900">
                  {placedOrder.shippingAddress?.fullName} ({placedOrder.shippingAddress?.phone})
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Address:</span>
                <span className="font-semibold text-slate-900 text-right max-w-[280px]">
                  {placedOrder.shippingAddress?.address}, {placedOrder.shippingAddress?.city},{' '}
                  {placedOrder.shippingAddress?.state} - {placedOrder.shippingAddress?.pincode}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Payment Mode:</span>
                <span className="font-bold text-slate-900 uppercase">
                  {placedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment (Instant Verified)'}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-slate-900 items-baseline">
                <span className="font-bold text-sm">Amount Paid / Payable:</span>
                <span className="font-black text-lg text-slate-900">
                  {formatCurrency(placedOrder.totalPrice)}
                </span>
              </div>
            </div>

            {/* Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row gap-3">
              <Link
                to="/orders"
                className="flex-1 py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition active:scale-95"
              >
                <PackageCheck className="w-4 h-4" />
                <span>Track My Orders</span>
              </Link>
              <Link
                to="/products"
                className="flex-1 py-3.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Items in Your Cart</h2>
        <p className="text-sm text-slate-500 mb-6">
          Your cart is currently empty. Explore our catalog and add items to checkout.
        </p>
        <Link
          to="/products"
          className="inline-flex px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md hover:bg-indigo-500 transition"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <div className="mb-6">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Shopping Cart</span>
          </Link>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-8">
          Secure Order Checkout
        </h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Shipping & Payment */}
          <div className="lg:col-span-7 space-y-6">
            {/* Shipping Address */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Truck className="w-4 h-4 text-indigo-600" />
                Shipping & Delivery Address
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-600 text-slate-900 font-medium"
                    placeholder="e.g. Dheeraj Kumar"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-600 text-slate-900 font-medium"
                    placeholder="e.g. 9876543210"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-600 font-semibold mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-600 text-slate-900 font-medium"
                    placeholder="e.g. name@example.com"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-600 font-semibold mb-1">Street Address *</label>
                  <input
                    type="text"
                    required
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-600 text-slate-900 font-medium"
                    placeholder="House / Flat No., Building, Street, Area"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-600 text-slate-900 font-medium"
                    placeholder="e.g. Bengaluru"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-600 text-slate-900 font-medium"
                    placeholder="e.g. Karnataka"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">PIN Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-600 text-slate-900 font-medium"
                    placeholder="e.g. 560001"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Country</label>
                  <input
                    type="text"
                    disabled
                    value="India"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 font-medium cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-600" />
                Select Payment Method
              </h3>

              <div className="space-y-3 text-xs">
                <label
                  className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                    formData.paymentMethod === 'card'
                      ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={formData.paymentMethod === 'card'}
                    onChange={() => setFormData({ ...formData, paymentMethod: 'card' })}
                    className="mt-0.5 accent-indigo-600"
                  />
                  <div className="space-y-1">
                    <span className="font-bold text-slate-900 flex items-center gap-2">
                      <span>Online Payment (Cards &bull; UPI &bull; NetBanking)</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Instant Verified
                      </span>
                    </span>
                    <p className="text-slate-500 text-[11px]">
                      Encrypted 256-bit checkout with instant order confirmation.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                    formData.paymentMethod === 'cod'
                      ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={formData.paymentMethod === 'cod'}
                    onChange={() => setFormData({ ...formData, paymentMethod: 'cod' })}
                    className="mt-0.5 accent-indigo-600"
                  />
                  <div className="space-y-1">
                    <span className="font-bold text-slate-900">Cash on Delivery (COD)</span>
                    <p className="text-slate-500 text-[11px]">
                      Pay in cash or via UPI QR code directly at your doorstep upon parcel delivery.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Order Review */}
          <div className="lg:col-span-5 space-y-4 sticky top-28">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
              <h3 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center justify-between">
                <span>Order Summary</span>
                <span className="text-xs font-normal text-slate-500">
                  {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}
                </span>
              </h3>

              {/* Items List */}
              <div className="max-h-60 overflow-y-auto space-y-3 pr-1">
                {cartItems.map((item) => {
                  const product = item.product || {};
                  const id = product._id || product.id || item.productId;
                  const unitPrice = item.price ?? product.price ?? 0;
                  const lineTotal = unitPrice * item.quantity;
                  const title = product.name || product.title || 'Product';
                  const thumbnail = product.thumbnail || product.images?.[0];

                  return (
                    <div key={id} className="flex items-center justify-between text-xs gap-3">
                      <div className="flex items-center gap-2.5 truncate">
                        <img
                          src={thumbnail}
                          alt={title}
                          className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                        />
                        <div className="truncate">
                          <span className="text-slate-900 font-semibold truncate block">
                            {title}
                          </span>
                          <span className="text-slate-400 text-[11px]">
                            Qty: {item.quantity} &bull; {formatCurrency(unitPrice)}
                          </span>
                        </div>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">
                        {formatCurrency(lineTotal)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Coupon Box */}
              <div className="pt-3 border-t border-slate-100">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder='Try "INVOQE10"'
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs uppercase font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition"
                  >
                    Apply
                  </button>
                </div>
                {appliedCode && (
                  <div className="flex items-center justify-between text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200 mt-2">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {appliedCode} applied ({discountPercent}% off)
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-rose-600 font-bold hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Bag Subtotal</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(cartTotal)}</span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Coupon Discount</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charges</span>
                  <span className="font-semibold text-emerald-600">
                    {shippingFee === 0 ? 'FREE' : formatCurrency(shippingFee)}
                  </span>
                </div>

                <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline text-sm">
                  <span className="font-bold text-slate-900">Total Payable</span>
                  <span className="text-xl font-extrabold text-slate-900">
                    {formatCurrency(finalTotal)}
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Order...</span>
                  </>
                ) : (
                  <span>Place Order &bull; {formatCurrency(finalTotal)}</span>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>256-Bit SSL Encrypted &bull; Guaranteed Delivery</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutPage;
