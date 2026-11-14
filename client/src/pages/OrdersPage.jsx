import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  AlertTriangle,
  Loader2,
  ArrowRight,
  ExternalLink,
  CreditCard,
  MapPin,
} from 'lucide-react';
import { orderService } from '../services/orderService';
import { formatCurrency, formatDate } from '../utils/formatters';
import EmptyState from '../components/common/EmptyState';
import toast from 'react-hot-toast';

const STATUS_TABS = [
  { id: 'all', label: 'All Orders' },
  { id: 'processing', label: 'Processing' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [cancellingId, setCancellingId] = useState(null);

  const fetchOrders = async (status = '') => {
    setLoading(true);
    try {
      const params = {};
      if (status && status !== 'all') {
        params.status = status;
      }
      const res = await orderService.getMyOrders(params);
      if (res?.data?.orders) {
        setOrders(res.data.orders);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load your orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(activeTab);
  }, [activeTab]);

  const handleCancelOrder = async (orderId) => {
    if (
      !window.confirm(
        'Are you sure you want to cancel this order? Product stock will be released back to the catalog.'
      )
    ) {
      return;
    }

    setCancellingId(orderId);
    try {
      const res = await orderService.cancelOrder(orderId);
      if (res?.data?.order) {
        toast.success('Order cancelled successfully. Stock restored.');
        // Update local order state
        setOrders((prev) =>
          prev.map((ord) => (ord._id === orderId ? res.data.order : ord))
        );
      }
    } catch (err) {
      toast.error(err.message || 'Failed to cancel order');
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'delivered':
        return {
          icon: CheckCircle2,
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          label: 'Delivered',
        };
      case 'shipped':
        return {
          icon: Truck,
          color: 'bg-purple-50 text-purple-700 border-purple-200',
          label: 'Shipped & In Transit',
        };
      case 'confirmed':
        return {
          icon: Package,
          color: 'bg-sky-50 text-sky-700 border-sky-200',
          label: 'Order Confirmed',
        };
      case 'cancelled':
        return {
          icon: XCircle,
          color: 'bg-rose-50 text-rose-700 border-rose-200',
          label: 'Order Cancelled',
        };
      case 'processing':
      default:
        return {
          icon: Clock,
          color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          label: 'Processing Dispatch',
        };
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Orders & Purchases
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Live tracking, shipment status, and purchase history from MongoDB
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition group"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Content */}
        {loading ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-16 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-600">Loading your orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8">
            <EmptyState
              icon={Package}
              title={activeTab === 'all' ? 'No Orders Placed Yet' : `No ${activeTab} Orders`}
              description="Browse our curated catalog, add products to your cart, and experience seamless checkout."
              actionLabel="Discover Products"
              actionLink="/products"
            />
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const statusInfo = getStatusBadge(order.orderStatus);
              const StatusIcon = statusInfo.icon;
              const canCancel =
                order.orderStatus === 'processing' || order.orderStatus === 'confirmed';

              return (
                <div
                  key={order._id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5 transition hover:border-slate-300"
                >
                  {/* Order Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 text-xs">
                    <div className="flex flex-wrap items-center gap-6">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                          Order Placed
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatDate(order.createdAt)}
                        </span>
                      </div>

                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                          Total Payable
                        </span>
                        <span className="font-extrabold text-slate-900">
                          {formatCurrency(order.totalPrice)}
                        </span>
                      </div>

                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                          Tracking No.
                        </span>
                        <span className="font-mono text-indigo-600 font-semibold">
                          {order.trackingNumber || 'PENDING'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[11px] text-slate-400">
                        #{order._id.substring(order._id.length - 8).toUpperCase()}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${statusInfo.color}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{statusInfo.label}</span>
                      </span>
                    </div>
                  </div>

                  {/* Order Line Items */}
                  <div className="space-y-4">
                    {order.items.map((item, idx) => {
                      const prodId = item.product?._id || item.product;
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-4 py-2 border-b border-slate-50 last:border-b-0"
                        >
                          <div className="flex items-center gap-4 flex-1">
                            <Link
                              to={`/product/${prodId}`}
                              className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200"
                            >
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-cover object-center"
                              />
                            </Link>

                            <div className="space-y-1">
                              <Link
                                to={`/product/${prodId}`}
                                className="font-semibold text-sm text-slate-900 hover:text-indigo-600 line-clamp-1 transition"
                              >
                                {item.name}
                              </Link>
                              <div className="text-xs text-slate-500">
                                Unit: <strong>{formatCurrency(item.price)}</strong> &bull; Quantity: {item.quantity}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="font-bold text-sm text-slate-900">
                              {formatCurrency(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Shipping & Payment Meta Box */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                    <div className="flex items-start gap-2.5 text-slate-600">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-slate-800">
                          {order.shippingAddress?.fullName} &bull; {order.shippingAddress?.phone}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {order.shippingAddress?.address}, {order.shippingAddress?.city},{' '}
                          {order.shippingAddress?.state} - {order.shippingAddress?.pincode}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <CreditCard className="w-4 h-4 text-slate-400" />
                        <span className="font-semibold uppercase text-[11px]">
                          {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Paid'}
                        </span>
                      </div>

                      {canCancel && (
                        <button
                          onClick={() => handleCancelOrder(order._id)}
                          disabled={cancellingId === order._id}
                          className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs transition disabled:opacity-50"
                        >
                          {cancellingId === order._id ? 'Cancelling...' : 'Cancel Order'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
