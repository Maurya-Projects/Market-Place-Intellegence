'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge, Select } from '@/components/ui';
import { Star, Download, CheckCircle, MessageSquare } from '@/components/ui/icons';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [themes, setThemes] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [sentimentFilter, setSentimentFilter] = useState<string>('ALL');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [ratingFilter, setRatingFilter] = useState<string>('ALL');
  const [exportingFormat, setExportingFormat] = useState<'csv' | 'xlsx' | null>(null);

  useEffect(() => {
    fetch('/api/v1/products?status=active')
      .then((r) => r.json())
      .then((j) => setProducts(j.data || []))
      .catch(() => {});
  }, []);

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      const url = new URL('/api/v1/reviews', window.location.origin);
      if (sentimentFilter !== 'ALL') url.searchParams.set('sentiment', sentimentFilter);
      if (productFilter !== 'ALL') url.searchParams.set('productId', productFilter);

      const res = await fetch(url.toString());
      const json = await res.json();
      setReviews(json.data?.reviews || []);
      setThemes(json.data?.themes || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [sentimentFilter, productFilter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleExport = async (format: 'csv' | 'xlsx') => {
    setExportingFormat(format);
    try {
      const res = await fetch('/api/v1/exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'reviews', format }),
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `marketpulse-reviews-${new Date().toISOString().split('T')[0]}.${format}`;
      a.click();
    } catch (e) {
      console.error(e);
    } finally {
      setExportingFormat(null);
    }
  };

  const visibleReviews =
    ratingFilter === 'ALL'
      ? reviews
      : reviews.filter((r) => String(r.rating) === ratingFilter);

  const positiveCount = visibleReviews.filter((r) => r.sentimentTag === 'POSITIVE').length;
  const negativeCount = visibleReviews.filter((r) => r.sentimentTag === 'NEGATIVE').length;
  const neutralCount = visibleReviews.filter((r) => r.sentimentTag === 'NEUTRAL').length;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="mp-page-title">Customer Review Intelligence</h1>
            <p className="mp-page-sub">
              Sentiment breakdown and defect monitoring across your monitored marketplace listings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="min-w-[200px]">
              <Select
                value={productFilter}
                onChange={setProductFilter}
                isSearchable
                options={[
                  { label: 'All Products', value: 'ALL' },
                  ...products.map((p) => ({
                    value: p.id,
                    label: `${p.brand ? `${p.brand} — ` : ''}${p.identifier} (${p.title.slice(0, 28)})`,
                  })),
                ]}
              />
            </div>

            <Select
              value={sentimentFilter}
              onChange={setSentimentFilter}
              options={[
                { label: 'All Sentiments', value: 'ALL' },
                { label: 'Positive Only', value: 'POSITIVE' },
                { label: 'Negative Only (Defect Signal)', value: 'NEGATIVE' },
                { label: 'Neutral', value: 'NEUTRAL' },
              ]}
            />

            <Select
              value={ratingFilter}
              onChange={setRatingFilter}
              options={[
                { label: 'All Stars', value: 'ALL' },
                { label: '5 Stars', value: '5' },
                { label: '4 Stars', value: '4' },
                { label: '3 Stars', value: '3' },
                { label: '2 Stars', value: '2' },
                { label: '1 Star', value: '1' },
              ]}
            />

            <button
              type="button"
              onClick={() => handleExport('csv')}
              disabled={exportingFormat !== null || visibleReviews.length === 0}
              className="mp-btn-ghost border border-[var(--mp-border)] bg-white disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingFormat === 'csv' ? 'Exporting…' : 'Export CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              disabled={exportingFormat !== null || visibleReviews.length === 0}
              className="mp-btn-ghost border border-[var(--mp-border)] bg-white disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingFormat === 'xlsx' ? 'Exporting…' : 'Export XLSX'}</span>
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="mp-surface p-4">
            <div className="text-[11px] font-semibold text-[var(--mp-ink-subtle)] uppercase tracking-wider">
              Matching Reviews
            </div>
            <div className="text-2xl font-semibold text-[var(--mp-ink)] mt-1 tabular-nums">{visibleReviews.length}</div>
            <div className="text-[11px] text-[var(--mp-ink-muted)] mt-1">Ingested buyer feedback</div>
          </div>

          <div className="mp-surface p-4">
            <div className="text-[11px] font-semibold text-[var(--mp-ink-subtle)] uppercase tracking-wider">
              Positive (4★–5★)
            </div>
            <div className="text-2xl font-semibold text-emerald-600 mt-1 tabular-nums">{positiveCount}</div>
            <div className="text-[11px] text-[var(--mp-ink-muted)] mt-1">Model sentiment: positive</div>
          </div>

          <div className="mp-surface p-4">
            <div className="text-[11px] font-semibold text-[var(--mp-ink-subtle)] uppercase tracking-wider">
              Neutral (3★)
            </div>
            <div className="text-2xl font-semibold text-amber-600 mt-1 tabular-nums">{neutralCount}</div>
            <div className="text-[11px] text-[var(--mp-ink-muted)] mt-1">Mixed feedback</div>
          </div>

          <div className="mp-surface p-4">
            <div className="text-[11px] font-semibold text-[var(--mp-ink-subtle)] uppercase tracking-wider">
              Negative / Defect Watch
            </div>
            <div className="text-2xl font-semibold text-rose-600 mt-1 tabular-nums">{negativeCount}</div>
            <div className="text-[11px] text-[var(--mp-ink-muted)] mt-1">1★–2★ defect &amp; return signals</div>
          </div>
        </div>

        {/* Review Themes & Defect Signals */}
        {themes.length > 0 && (
          <div className="mp-surface p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-semibold text-[var(--mp-ink-subtle)] uppercase tracking-wider">
                Extracted Customer Themes &amp; Defect Signals
              </div>
              <span className="text-[11px] text-[var(--mp-ink-muted)]">
                Clustered from {reviews.length} ingested reviews
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {themes.map((t: any) => (
                <div
                  key={t.theme}
                  className={`px-2.5 py-1.5 rounded-md border text-xs flex items-center gap-2 ${
                    t.sentiment === 'NEGATIVE'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : t.sentiment === 'POSITIVE'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="font-semibold">{t.label}</span>
                  <span className="text-[11px] opacity-80">
                    {t.mentions} mentions · {t.negativeSharePct}% negative
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews List */}
        <div className="space-y-3">
          {loading ? (
            <div className="mp-surface p-12 text-center text-xs text-[var(--mp-ink-subtle)]">
              Loading reviews…
            </div>
          ) : visibleReviews.length === 0 ? (
            <div className="mp-surface p-12 text-center text-xs text-[var(--mp-ink-muted)] space-y-2">
              <MessageSquare className="w-8 h-8 mx-auto text-slate-300" />
              <div className="font-semibold text-[var(--mp-ink)]">No reviews found matching the selected filters.</div>
              <p>
                Enable customer review depth when running a fetch in{' '}
                <Link href="/dashboard/fetch" className="text-[var(--mp-brand)] font-semibold underline">
                  Fetch Data
                </Link>
                .
              </p>
            </div>
          ) : (
            visibleReviews.map((rev) => (
              <div
                key={rev.id}
                className="mp-surface p-4 text-xs space-y-2 hover:border-[var(--mp-brand-soft-border)] transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--mp-border-subtle)] pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-amber-500 flex items-center gap-0.5">
                      <Star className="w-3.5 h-3.5" />
                      <span>{rev.rating}.0</span>
                    </span>
                    <span className="font-semibold text-[var(--mp-ink)]">{rev.title || 'Customer Review'}</span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {rev.productId ? (
                      <Link
                        href={`/dashboard/intelligence?productId=${rev.productId}`}
                        className="text-[var(--mp-brand)] hover:underline text-[11px] font-medium max-w-xs truncate"
                      >
                        {rev.product?.title}
                      </Link>
                    ) : (
                      <span className="text-[var(--mp-ink-muted)] text-[11px]">{rev.product?.title}</span>
                    )}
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
                      {rev.sentimentTag || 'NEUTRAL'}
                    </Badge>
                  </div>
                </div>

                <p className="text-[var(--mp-ink)] leading-relaxed text-xs">{rev.content}</p>

                {Array.isArray(rev.reviewImages) && rev.reviewImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {rev.reviewImages.slice(0, 4).map((imgUrl: string, idx: number) => (
                      <a
                        key={idx}
                        href={imgUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-[#0052CC] underline bg-slate-50 border border-slate-200 px-2 py-0.5 rounded"
                      >
                        Photo {idx + 1}
                      </a>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-[var(--mp-ink-subtle)] pt-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle className="w-3 h-3 text-emerald-600" />
                      <span>{rev.verifiedPurchase ? 'Verified Marketplace Purchase' : 'Marketplace Buyer'}</span>
                    </span>
                    {rev.reviewerName && <span>· {rev.reviewerName}</span>}
                    {rev.helpfulVotes > 0 && <span>· {rev.helpfulVotes} helpful</span>}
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
