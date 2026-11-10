import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';

const EmptyState = ({
  icon: Icon = ShoppingBag,
  title = 'No items found',
  description = "We couldn't find what you were looking for.",
  actionLabel = 'Start Shopping',
  actionLink = '/products',
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-10 my-8 rounded-2xl bg-white border border-slate-100 shadow-sm max-w-md mx-auto">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 mb-4 ring-8 ring-indigo-50/50">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 mb-6 max-w-sm">{description}</p>

      {onAction ? (
        <button
          onClick={onAction}
          className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm transition shadow-sm hover:shadow-indigo-500/20"
        >
          {actionLabel}
        </button>
      ) : actionLink ? (
        <Link
          to={actionLink}
          className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm transition shadow-sm hover:shadow-indigo-500/20"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
};

export default EmptyState;

