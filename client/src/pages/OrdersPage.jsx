import React from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';

const SAMPLE_ORDERS = [
  {
    id: 'INV-2026-948123',
    date: '2026-11-04T10:30:00Z',
    status: 'Delivered',
    paymentStatus: 'Paid',
    total: 26990,
    items: [
      {
        title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80',
        price: 26990,
        quantity: 1,
      },
    ],
  },
  {
    id: 'INV-2026-819402',
    date: '2026-11-08T15:45:00Z',
    status: 'In Transit',
    paymentStatus: 'Paid',
    total: 9495,
    items: [
      {
        title: 'Nike Air Max 270 React Athletic Running Shoes',
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=300&q=80',
        price: 9495,
        quantity: 1,
      },
    ],
  },
];

const OrdersPage = () => {
  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Orders
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track parcels, check order statuses, and review your purchases
          </p>
        </div>

        <div className="space-y-6">
          {SAMPLE_ORDERS.map((order) => {
            const isDelivered = order.status === 'Delivered';

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5"
              >
                {/* Order Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 text-xs">
                  <div className="flex items-center gap-4">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">
                        Order Placed
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatDate(order.date)}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">
                        Total Amount
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(order.total)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-slate-500">#{order.id}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                        isDelivered
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      }`}
                    >
                      {isDelivered ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Truck className="w-3.5 h-3.5 text-indigo-600" />
                      )}
                      <span>{order.status}</span>
                    </span>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-4">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-sm text-slate-900 line-clamp-1">
                          {item.title}
                        </h4>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Qty: {item.quantity} &bull; {formatCurrency(item.price)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tracking Progress Bar */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                    <span className="flex items-center gap-1.5 text-indigo-600">
                      <Clock className="w-3.5 h-3.5" />
                      {isDelivered
                        ? 'Delivered to verified delivery address'
                        : 'Package in transit with BlueDart Courier'}
                    </span>
                    <span className="text-[11px] text-slate-400">Tracking: BLUEDART-901842</span>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full ${
                        isDelivered ? 'w-full bg-emerald-500' : 'w-2/3 bg-indigo-600 animate-pulse'
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default OrdersPage;

