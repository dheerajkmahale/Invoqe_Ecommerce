import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Star,
  BadgeCheck,
  Edit3,
  Trash2,
  ThumbsUp,
  MessageSquare,
  LogIn,
  Loader2,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { reviewService } from '../../services/reviewService';
import RatingStars from '../common/RatingStars';
import { formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

const ProductReviews = ({ productId, onStatsUpdated }) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  const [reviews, setReviews] = useState([]);
  const [distribution, setDistribution] = useState([5, 4, 3, 2, 1].map((s) => ({ star: s, count: 0 })));
  const [totalReviews, setTotalReviews] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);

  // Submission / Editing Form State
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [votingId, setVotingId] = useState(null);

  const loadReviews = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const res = await reviewService.getProductReviews(productId, sortBy);
      if (res?.data) {
        setReviews(res.data.reviews || []);
        setTotalReviews(res.data.totalReviews ?? 0);
        setAverageRating(res.data.totalReviews > 0 ? res.data.averageRating : 0);
        if (res.data.distribution) {
          setDistribution(res.data.distribution);
        }
      }
    } catch (err) {
      console.error('[ProductReviews] Failed to load reviews:', err);
    } finally {
      setLoading(false);
    }
  }, [productId, sortBy]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  // Identify current logged-in user's review (if any)
  const myReview = isAuthenticated && user
    ? reviews.find((r) => (r.user?._id || r.user) === user._id)
    : null;

  const startEditReview = (rev) => {
    setEditingReviewId(rev._id);
    setRating(rev.rating);
    setComment(rev.comment);
    const formEl = document.getElementById('review-form-card');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const cancelEdit = () => {
    setEditingReviewId(null);
    setRating(5);
    setComment('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (!rating || rating < 1 || rating > 5) {
      toast.error('Please select a star rating between 1 and 5');
      return;
    }

    if (!comment.trim()) {
      toast.error('Please write a review comment before submitting');
      return;
    }

    setSubmitting(true);
    try {
      let res;
      if (editingReviewId) {
        res = await reviewService.updateReview(editingReviewId, {
          rating,
          comment: comment.trim(),
        });
        toast.success('Your review has been updated!');
      } else {
        res = await reviewService.createReview({
          productId,
          rating,
          comment: comment.trim(),
        });
        toast.success('Thank you! Your review has been published.');
      }

      setEditingReviewId(null);
      setRating(5);
      setComment('');

      if (res?.data?.productStats && onStatsUpdated) {
        onStatsUpdated(res.data.productStats);
      }

      await loadReviews();
    } catch (err) {
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete your review?')) {
      return;
    }

    setDeletingId(reviewId);
    try {
      const res = await reviewService.deleteReview(reviewId);
      toast.success('Your review has been deleted');
      if (editingReviewId === reviewId) {
        cancelEdit();
      }
      if (res?.data?.productStats && onStatsUpdated) {
        onStatsUpdated(res.data.productStats);
      }
      await loadReviews();
    } catch (err) {
      toast.error(err.message || 'Failed to delete review');
    } finally {
      setDeletingId(null);
    }
  };

  const handleVoteHelpful = async (reviewId) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to vote on reviews');
      return;
    }

    setVotingId(reviewId);
    try {
      const res = await reviewService.voteHelpful(reviewId);
      if (res?.data?.review) {
        toast.success('Marked review as helpful');
        setReviews((prev) =>
          prev.map((r) => (r._id === reviewId ? res.data.review : r))
        );
      }
    } catch (err) {
      toast.error(err.message || 'Could not record vote');
    } finally {
      setVotingId(null);
    }
  };

  const showForm = isAuthenticated && (!myReview || editingReviewId);

  return (
    <section id="customer-reviews" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-10 shadow-sm mb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100 mb-8">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Customer Ratings &amp; Reviews
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Authentic feedback from Invoqe shoppers &bull; Verified Purchase badges for delivered orders
          </p>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort reviews"
            className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-600 cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="highest">Highest Rated</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>
      </div>

      {/* Overview Grid: Distribution & Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-10">
        {/* Left: Rating Summary & Star Breakdown */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-6">
            <div className="text-center shrink-0">
              <div className="text-4xl font-black text-slate-900 leading-none">
                {averageRating.toFixed(1)}
              </div>
              <div className="mt-2 flex justify-center">
                <RatingStars rating={averageRating} showNumber={false} size="w-4 h-4" />
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1.5">
                {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
              </p>
            </div>

            {/* 5-1 Star Breakdown Bars */}
            <div className="flex-1 space-y-2">
              {distribution.map((row) => {
                const percent =
                  totalReviews > 0 ? Math.round((row.count / totalReviews) * 100) : 0;
                return (
                  <div key={row.star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-semibold text-slate-700 flex items-center gap-0.5 shrink-0">
                      {row.star}
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    </span>
                    <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-[11px] font-medium text-slate-500 shrink-0">
                      {row.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Review Submission / Auth Prompt */}
        <div id="review-form-card" className="lg:col-span-7">
          {!isAuthenticated ? (
            <div className="h-full p-6 sm:p-8 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <h3 className="text-base font-bold text-slate-900">
                  Own or tried this product?
                </h3>
                <p className="text-xs text-slate-600">
                  Sign in to share your rating and help other shoppers make confident decisions.
                </p>
              </div>
              <Link
                to="/login"
                state={{ from: location }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 shrink-0 transition"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In to Review</span>
              </Link>
            </div>
          ) : showForm ? (
            <form
              onSubmit={handleSubmitReview}
              className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingReviewId ? 'Edit Your Review' : 'Write a Customer Review'}
                </h3>
                {editingReviewId && (
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel Edit
                  </button>
                )}
              </div>

              {/* Interactive 1-5 Star Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Your Rating *
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = (hoverRating || rating) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          aria-label={`Rate ${star} stars`}
                          className="p-1 transition-transform hover:scale-110 focus:outline-none"
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              active
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs font-bold text-indigo-600">
                    {RATING_LABELS[hoverRating || rating]} ({hoverRating || rating}/5)
                  </span>
                </div>
              </div>

              {/* Comment Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">
                    Your Review *
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {comment.length}/1000
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={1000}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share what you liked, build quality, performance, or value for money..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition active:scale-95 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {editingReviewId ? 'Save Updated Review' : 'Submit Review'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div className="h-full p-6 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    You have reviewed this product
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    You rated it {myReview.rating}/5 stars. You can edit or remove your review anytime.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditReview(myReview)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-indigo-600 transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Review</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2].map((idx) => (
            <div key={idx} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-3">
              <div className="h-4 bg-slate-200 rounded w-1/4" />
              <div className="h-3 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="py-12 px-4 rounded-2xl border border-dashed border-slate-200 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
          <h4 className="text-sm font-bold text-slate-800">No customer reviews yet</h4>
          <p className="text-xs text-slate-500">
            Be the first customer to review this product and share your insights!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => {
            const authorId = rev.user?._id || rev.user;
            const authorName = rev.user?.name || rev.userName || 'Verified Shopper';
            const isAuthor = isAuthenticated && user && authorId === user._id;
            const hasVoted =
              isAuthenticated &&
              user &&
              Array.isArray(rev.helpfulVotes) &&
              rev.helpfulVotes.some((id) => id.toString() === user._id.toString());

            return (
              <div
                key={rev._id}
                className={`p-5 rounded-2xl border transition ${
                  isAuthor
                    ? 'border-indigo-200 bg-indigo-50/20'
                    : 'border-slate-200/80 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {authorName[0]?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {authorName}
                        </span>
                        {isAuthor && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                            Your Review
                          </span>
                        )}
                        {rev.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            <BadgeCheck className="w-3 h-3 text-emerald-600" />
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Reviewed on {formatDate(rev.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <RatingStars rating={rev.rating} showNumber={false} size="w-3.5 h-3.5" />

                    {isAuthor && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditReview(rev)}
                          title="Edit your review"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev._id)}
                          disabled={deletingId === rev._id}
                          title="Delete your review"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {rev.comment}
                </p>

                {/* Bonus: Helpfulness Voting */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => handleVoteHelpful(rev._id)}
                    disabled={isAuthor || hasVoted || votingId === rev._id}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-semibold transition ${
                      hasVoted
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700 cursor-default'
                        : isAuthor
                        ? 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600'
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span>
                      {hasVoted ? 'Marked Helpful' : 'Helpful'} ({rev.helpfulCount || 0})
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default ProductReviews;
