'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import { MessageSquare, Star, Filter, ThumbsUp, ThumbsDown, CheckCircle } from 'lucide-react';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [ratingStats, setRatingStats] = useState<any[]>([]);
  const [sentimentStats, setSentimentStats] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [sentimentFilter, setSentimentFilter] = useState<string>('ALL');

  const loadReviews = async () => {
    try {
      setLoading(true);
      const url = new URL('/api/v1/reviews', window.location.origin);
      if (sentimentFilter !== 'ALL') url.searchParams.set('sentiment', sentimentFilter);

      const res = await fetch(url.toString());
      const json = await res.json();
      setReviews(json.data?.reviews || []);
      setRatingStats(json.data?.ratingStats || []);
      setSentimentStats(json.data?.sentimentStats || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [sentimentFilter]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Customer Review Intelligence</h1>
            <p className="text-xs text-slate-500 mt-1">
              Customer sentiment and defect monitoring for your marketplace brand listings.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-semibold">Filter Sentiment:</span>
            <select
              value={sentimentFilter}
              onChange={(e) => setSentimentFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white font-medium text-slate-800 focus:outline-none"
            >
              <option value="ALL">All Sentiments</option>
              <option value="POSITIVE">Positive Only</option>
              <option value="NEGATIVE">Negative Only (Defect Signal)</option>
              <option value="NEUTRAL">Neutral</option>
            </select>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Ingested Reviews
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{reviews.length}</div>
            <div className="text-[11px] text-slate-500 mt-1">Verified marketplace buyers</div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Positive Sentiment
            </div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">
              {reviews.filter((r) => r.sentimentTag === 'POSITIVE').length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">4★ and 5★ satisfied feedback</div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Negative / Defect Watch
            </div>
            <div className="text-2xl font-bold text-rose-600 mt-1">
              {reviews.filter((r) => r.sentimentTag === 'NEGATIVE').length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">Actionable defect & return signals</div>
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
              Loading reviews...
            </div>
          ) : reviews.length === 0 ? (
            <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
              No reviews found matching the selected sentiment filter.
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-lg border border-slate-200 shadow-xs p-4 text-xs space-y-2 hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-amber-500 flex items-center gap-0.5">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span>{rev.rating}.0</span>
                    </span>
                    <span className="font-bold text-slate-900">{rev.title}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 text-[11px]">{rev.product?.title}</span>
                    <Badge
                      variant={
                        rev.sentimentTag === 'POSITIVE'
                          ? 'success'
                          : rev.sentimentTag === 'NEGATIVE'
                          ? 'danger'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {rev.sentimentTag}
                    </Badge>
                  </div>
                </div>

                <p className="text-slate-700 leading-relaxed text-xs">{rev.content}</p>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="w-3 h-3 text-emerald-600" />
                    <span>Verified Amazon/Flipkart Purchase</span>
                  </div>
                  <div>
                    {rev.reviewDate
                      ? new Date(rev.reviewDate).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Recent'}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}

