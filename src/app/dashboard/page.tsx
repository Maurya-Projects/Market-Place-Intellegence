'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge, DataTable, Tooltip } from '@/components/ui';
import {
  Coins,
  Package,
  AlertTriangle,
  Play,
  TrendingUp,
  TrendingDown,
  MapPin,
  MessageSquare,
  RefreshCw,
  ArrowRight,
  Download,
  BarChart3,
  Layers,
  CheckCircle2,
} from '@/components/ui/icons';
import { CheckoutModal } from '@/components/billing/CheckoutModal';
import type { PortfolioInsightsResult } from '@/lib/insights/portfolio';

type InsightsTab = 'portfolio' | 'competitors' | 'pincodes' | 'reviews';

function formatRupees(minor: number | null | undefined): string {
  if (minor === null || minor === undefined || minor <= 0) return '—';
  return `₹${Math.round(minor / 100).toLocaleString('en-IN')}`;
}

export default function DashboardPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [marketplaceFilter, setMarketplaceFilter] = useState<'ALL' | 'AMAZON_IN' | 'FLIPKART'>('ALL');
  const [insightsTab, setInsightsTab] = useState<InsightsTab>('portfolio');

  const [wallet, setWallet] = useState<any>(null);
  const [insights, setInsights] = useState<PortfolioInsightsResult | null>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [exportingReviews, setExportingReviews] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const insightsUrl =
        marketplaceFilter === 'ALL'
          ? '/api/v1/insights/overview'
          : `/api/v1/insights/overview?marketplace=${marketplaceFilter}`;

      const [walletRes, insRes, jobsRes, alertsRes] = await Promise.all([
        fetch('/api/v1/billing/wallet'),
        fetch(insightsUrl),
        fetch('/api/v1/scrape-jobs?limit=5'),
        fetch('/api/v1/actions?status=new'),
      ]);

      if (!walletRes.ok || !insRes.ok || !jobsRes.ok || !alertsRes.ok) {
        throw new Error('Failed to load workspace overview data.');
      }

      const [wJson, iJson, jJson, aJson] = await Promise.all([
        walletRes.json(),
        insRes.json(),
        jobsRes.json(),
        alertsRes.json(),
      ]);

      setWallet(wJson.data);
      setInsights(iJson.data);
      setJobs(jJson.data || []);
      setAlerts(aJson.data || []);
    } catch (e: any) {
      console.error(e);
      setError(e?.message || 'Unable to load dashboard insights.');
    } finally {
      setLoading(false);
    }
  }, [marketplaceFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportReviews = async () => {
    setExportingReviews(true);
    try {
      const res = await fetch('/api/v1/exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'reviews' }),
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `marketpulse-reviews-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    } catch (e) {
      console.error(e);
    } finally {
      setExportingReviews(false);
    }
  };

  const availableCredits = wallet?.availableCredits ?? 0;
  const reservedCredits = wallet?.reservedCredits ?? 0;
  const spentThisMonth = wallet?.spentThisMonth ?? 0;

  const catalog = insights?.catalog;
  const pricePos = insights?.pricePosition;
  const stock = insights?.stockHealth;

  const comparedTotal =
    (pricePos?.winningCount ?? 0) + (pricePos?.parityCount ?? 0) + (pricePos?.undercutCount ?? 0);
  const posBarBase = comparedTotal + (pricePos?.noComparisonCount ?? 0);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header + Channel Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="mp-page-title">Portfolio Overview</h1>
            <p className="mp-page-sub">
              Catalog price position, competitor gaps, pincode coverage, and action signals across your workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-0.5 bg-slate-100 rounded-[var(--mp-radius)] border border-[var(--mp-border)] text-xs">
              {(
                [
                  { value: 'ALL', label: 'All Channels' },
                  { value: 'AMAZON_IN', label: 'Amazon India' },
                  { value: 'FLIPKART', label: 'Flipkart' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMarketplaceFilter(opt.value)}
                  className={`px-3 py-1.5 rounded font-semibold transition-colors ${
                    marketplaceFilter === opt.value
                      ? 'bg-white text-[var(--mp-brand)] shadow-xs'
                      : 'text-[var(--mp-ink-muted)] hover:text-[var(--mp-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Tooltip content="Refresh workspace insights">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="mp-btn-ghost border border-[var(--mp-border)] bg-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            </Tooltip>

            <Link href="/dashboard/fetch" className="mp-btn-primary">
              <Play className="w-3.5 h-3.5" />
              <span>Start fetch</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[var(--mp-radius)] text-xs text-rose-800 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadData}
              className="px-2.5 py-1 bg-white border border-rose-200 rounded font-semibold hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {/* Top 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="mp-surface p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[var(--mp-ink-muted)]">
                <span className="font-medium">Price position</span>
                <TrendingUp className="w-4 h-4 text-[var(--mp-brand)]" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-[1.75rem] font-semibold text-[var(--mp-ink)] tabular-nums tracking-tight">
                  {loading ? '—' : pricePos?.winningCount ?? 0}
                </span>
                <span className="text-xs font-medium text-emerald-700">winning</span>
                <span className="text-xs text-[var(--mp-ink-subtle)]">/</span>
                <span className="text-base font-semibold text-rose-600 tabular-nums">
                  {loading ? '—' : pricePos?.undercutCount ?? 0}
                </span>
                <span className="text-xs font-medium text-rose-600">undercut</span>
              </div>
              <div className="text-[12px] text-[var(--mp-ink-subtle)] mt-1">
                {comparedTotal > 0
                  ? `${comparedTotal} compared · BuyBox won ${pricePos?.buyBoxWonCount ?? 0}`
                  : 'Map competitors & fetch prices to compare'}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)]">
              <Link href="/dashboard/matrix" className="text-[12px] font-semibold text-[var(--mp-brand)] hover:underline">
                Open price matrix →
              </Link>
            </div>
          </div>

          <div className="mp-surface p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[var(--mp-ink-muted)]">
                <span className="font-medium">Catalog &amp; freshness</span>
                <Package className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-[1.75rem] font-semibold text-[var(--mp-ink)] tabular-nums tracking-tight">
                  {loading ? '—' : catalog?.ownCount ?? 0}
                </span>
                <span className="text-xs text-[var(--mp-ink-muted)]">own</span>
                <span className="text-xs text-[var(--mp-ink-subtle)]">·</span>
                <span className="text-base font-semibold text-[var(--mp-ink)] tabular-nums">
                  {loading ? '—' : catalog?.competitorCount ?? 0}
                </span>
                <span className="text-xs text-[var(--mp-ink-muted)]">comp</span>
              </div>
              <div className="text-[12px] text-[var(--mp-ink-subtle)] mt-1">
                {catalog
                  ? `${catalog.freshCount} fresh (<24h) · ${catalog.staleCount} stale · ${catalog.unfetchedOwnCount} unfetched`
                  : 'Loading catalog metrics…'}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)]">
              <Link href="/dashboard/products" className="text-[12px] font-semibold text-[var(--mp-brand)] hover:underline">
                Manage catalog →
              </Link>
            </div>
          </div>

          <div className="mp-surface p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[var(--mp-ink-muted)]">
                <span className="font-medium">Alerts &amp; openings</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-[1.75rem] font-semibold text-[var(--mp-ink)] mt-2 tabular-nums tracking-tight">
                {loading ? '—' : alerts.length}
              </div>
              <div className="text-[12px] text-[var(--mp-ink-subtle)] mt-1">
                {stock
                  ? `${stock.compOutOfStockOpportunities} comp stockouts · ${pricePos?.undercutCount ?? 0} undercuts`
                  : 'Undercuts & stockouts'}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)]">
              <Link href="/dashboard/actions" className="text-[12px] font-semibold text-[var(--mp-brand)] hover:underline">
                Action center →
              </Link>
            </div>
          </div>

          <div className="mp-surface p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[var(--mp-ink-muted)]">
                <span className="font-medium">Available credits</span>
                <Coins className="w-4 h-4 text-[var(--mp-brand)]" />
              </div>
              <div className="text-[1.75rem] font-semibold text-[var(--mp-ink)] mt-2 tabular-nums tracking-tight">
                {availableCredits.toLocaleString()}
              </div>
              <div className="text-[12px] text-[var(--mp-ink-subtle)] mt-1 flex items-center gap-2">
                <span>Reserved {reservedCredits}</span>
                <span aria-hidden>·</span>
                <span>Spent {spentThisMonth}</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)] flex items-center justify-between">
              <span className="text-[11px] text-[var(--mp-ink-subtle)]">
                ~{Math.floor(availableCredits / 5)} Amazon fetches
              </span>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(true)}
                className="text-[12px] font-semibold text-[var(--mp-brand)] hover:underline"
              >
                Top up →
              </button>
            </div>
          </div>
        </div>

        {/* Multi-View Portfolio Insights Section */}
        <div className="mp-surface p-5 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[var(--mp-border-subtle)] pb-3.5">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--mp-ink)]">Overall Workspace Insights</h2>
              <p className="text-[12px] text-[var(--mp-ink-muted)]">
                Switch views to inspect channel performance, competitor brands, pincode variance, and buyer sentiment.
              </p>
            </div>

            <div className="inline-flex flex-wrap p-1 bg-slate-100 rounded-[var(--mp-radius)] border border-[var(--mp-border)] text-xs gap-0.5">
              {(
                [
                  { id: 'portfolio', label: 'Price & Channels', icon: BarChart3 },
                  { id: 'competitors', label: 'Competitor Brands', icon: Layers },
                  { id: 'pincodes', label: 'Regional Pincodes', icon: MapPin },
                  { id: 'reviews', label: 'Review Pulse', icon: MessageSquare },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = insightsTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInsightsTab(tab.id)}
                    className={`px-3 py-1.5 rounded font-semibold flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-white text-[var(--mp-brand)] shadow-xs'
                        : 'text-[var(--mp-ink-muted)] hover:text-[var(--mp-ink)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-[var(--mp-ink-subtle)]">Loading portfolio insights…</div>
          ) : (catalog?.ownCount ?? 0) === 0 ? (
            <div className="py-10 text-center space-y-3">
              <Package className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-[var(--mp-ink)]">Your workspace catalog is empty</div>
              <p className="text-xs text-[var(--mp-ink-muted)] max-w-md mx-auto">
                Add your Amazon ASINs or Flipkart FSNs, map competitors, and run a fetch to unlock real price, stock, pincode, and sentiment insights.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <Link href="/dashboard/products" className="mp-btn-primary">
                  Add products
                </Link>
                <Link href="/dashboard/fetch" className="mp-btn-ghost border border-[var(--mp-border)]">
                  Configure fetch
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* VIEW 1: PRICE & CHANNELS */}
              {insightsTab === 'portfolio' && insights && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* Price Competitiveness Breakdown */}
                    <div className="p-4 rounded-[var(--mp-radius)] border border-[var(--mp-border-subtle)] bg-[var(--mp-bg)] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[var(--mp-ink)]">Price Competitiveness</span>
                        <span className="text-[11px] text-[var(--mp-ink-subtle)]">
                          Avg {pricePos?.avgOwnDiscountPct ?? 0}% off · ★ {pricePos?.avgOwnRating || '—'}
                        </span>
                      </div>

                      {posBarBase > 0 && (
                        <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 flex">
                          {pricePos && pricePos.winningCount > 0 && (
                            <Tooltip
                              content={`Winning: ${pricePos.winningCount}`}
                              className="h-full"
                              style={{ width: `${(pricePos.winningCount / posBarBase) * 100}%` }}
                            >
                              <div className="bg-emerald-500 h-full w-full" />
                            </Tooltip>
                          )}
                          {pricePos && pricePos.parityCount > 0 && (
                            <Tooltip
                              content={`Parity (±2%): ${pricePos.parityCount}`}
                              className="h-full"
                              style={{ width: `${(pricePos.parityCount / posBarBase) * 100}%` }}
                            >
                              <div className="bg-[#0052CC] h-full w-full" />
                            </Tooltip>
                          )}
                          {pricePos && pricePos.undercutCount > 0 && (
                            <Tooltip
                              content={`Undercut: ${pricePos.undercutCount}`}
                              className="h-full"
                              style={{ width: `${(pricePos.undercutCount / posBarBase) * 100}%` }}
                            >
                              <div className="bg-rose-500 h-full w-full" />
                            </Tooltip>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2 bg-white rounded border border-[var(--mp-border-subtle)] flex items-center justify-between">
                          <span className="text-[var(--mp-ink-muted)] flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Cheapest / Win
                          </span>
                          <strong className="tabular-nums text-[var(--mp-ink)]">{pricePos?.winningCount ?? 0}</strong>
                        </div>
                        <div className="p-2 bg-white rounded border border-[var(--mp-border-subtle)] flex items-center justify-between">
                          <span className="text-[var(--mp-ink-muted)] flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#0052CC]" />
                            Parity (±2%)
                          </span>
                          <strong className="tabular-nums text-[var(--mp-ink)]">{pricePos?.parityCount ?? 0}</strong>
                        </div>
                        <div className="p-2 bg-white rounded border border-[var(--mp-border-subtle)] flex items-center justify-between">
                          <span className="text-[var(--mp-ink-muted)] flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-rose-500" />
                            Undercut
                          </span>
                          <strong className="tabular-nums text-rose-600">{pricePos?.undercutCount ?? 0}</strong>
                        </div>
                        <div className="p-2 bg-white rounded border border-[var(--mp-border-subtle)] flex items-center justify-between">
                          <span className="text-[var(--mp-ink-muted)] flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-slate-300" />
                            Uncompared
                          </span>
                          <strong className="tabular-nums text-[var(--mp-ink-muted)]">{pricePos?.noComparisonCount ?? 0}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Inventory & Freshness Health */}
                    <div className="p-4 rounded-[var(--mp-radius)] border border-[var(--mp-border-subtle)] bg-[var(--mp-bg)] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[var(--mp-ink)]">Stock &amp; Observation Health</span>
                        <span className="text-[11px] text-[var(--mp-ink-subtle)]">
                          {catalog?.mappedOwnCount ?? 0}/{catalog?.ownCount ?? 0} mapped
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2 bg-white rounded border border-[var(--mp-border-subtle)]">
                          <div className="text-[10px] text-[var(--mp-ink-subtle)] uppercase font-semibold">Own In Stock</div>
                          <div className="text-base font-semibold text-emerald-700 mt-0.5 tabular-nums">
                            {stock?.ownInStock ?? 0}
                          </div>
                        </div>
                        <div className="p-2 bg-white rounded border border-[var(--mp-border-subtle)]">
                          <div className="text-[10px] text-[var(--mp-ink-subtle)] uppercase font-semibold">Own OOS / Lim</div>
                          <div className="text-base font-semibold text-rose-600 mt-0.5 tabular-nums">
                            {(stock?.ownOutOfStock ?? 0) + (stock?.ownLimited ?? 0)}
                          </div>
                        </div>
                        <div className="p-2 bg-white rounded border border-[var(--mp-border-subtle)]">
                          <div className="text-[10px] text-[var(--mp-ink-subtle)] uppercase font-semibold">Comp OOS Openings</div>
                          <div className="text-base font-semibold text-[#0052CC] mt-0.5 tabular-nums">
                            {stock?.compOutOfStockOpportunities ?? 0}
                          </div>
                        </div>
                        <div className="p-2 bg-white rounded border border-[var(--mp-border-subtle)]">
                          <div className="text-[10px] text-[var(--mp-ink-subtle)] uppercase font-semibold">Fresh / Stale</div>
                          <div className="text-base font-semibold text-[var(--mp-ink)] mt-0.5 tabular-nums">
                            {catalog?.freshCount ?? 0} / <span className="text-amber-600">{catalog?.staleCount ?? 0}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Channel Performance (Amazon vs Flipkart) */}
                    <div className="p-4 rounded-[var(--mp-radius)] border border-[var(--mp-border-subtle)] bg-[var(--mp-bg)] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[var(--mp-ink)]">Channel Breakdown</span>
                        <span className="text-[11px] text-[var(--mp-ink-subtle)]">Avg price &amp; discount</span>
                      </div>
                      {insights.marketplaceBreakdown.length === 0 ? (
                        <div className="text-xs text-[var(--mp-ink-subtle)] py-4 text-center">No marketplace items yet.</div>
                      ) : (
                        <div className="space-y-2">
                          {insights.marketplaceBreakdown.map((mp) => (
                            <div
                              key={mp.marketplace}
                              className="p-2.5 bg-white rounded border border-[var(--mp-border-subtle)] text-xs flex items-center justify-between gap-2"
                            >
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <Badge variant={mp.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                                    {mp.marketplace === 'AMAZON_IN' ? 'Amazon IN' : 'Flipkart'}
                                  </Badge>
                                  <span className="text-[11px] text-[var(--mp-ink-muted)]">
                                    {mp.ownCount} own · {mp.competitorCount} comp
                                  </span>
                                </div>
                                <div className="text-[11px] text-[var(--mp-ink-subtle)] mt-1">
                                  Avg {formatRupees(mp.avgPriceMinor)} · {mp.avgDiscountPct}% off · ★ {mp.avgRating || '—'}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                {mp.undercutCount > 0 ? (
                                  <Badge variant="danger" size="sm">{mp.undercutCount} undercut</Badge>
                                ) : (
                                  <Badge variant="success" size="sm">0 undercuts</Badge>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Top Actionable Movers / Undercuts Table */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-[var(--mp-ink)] uppercase tracking-wider">
                        Top SKU Price &amp; Availability Signals
                      </h3>
                      <Link href="/dashboard/matrix" className="text-xs font-semibold text-[var(--mp-brand)] hover:underline">
                        Full comparison matrix →
                      </Link>
                    </div>

                    {insights.topOpportunities.length === 0 ? (
                      <div className="p-6 rounded-[var(--mp-radius)] border border-[var(--mp-border-subtle)] bg-[var(--mp-bg)] text-center text-xs text-[var(--mp-ink-muted)]">
                        No competitor price comparisons yet. Map competitors in{' '}
                        <Link href="/dashboard/products" className="text-[var(--mp-brand)] font-semibold underline">
                          Catalog
                        </Link>{' '}
                        and run a fetch to populate price signals.
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-[var(--mp-border-subtle)] rounded-[var(--mp-radius)]">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[var(--mp-bg)] text-[10px] font-semibold uppercase tracking-wider text-[var(--mp-ink-subtle)] border-b border-[var(--mp-border-subtle)]">
                              <th className="py-2.5 px-3">Product</th>
                              <th className="py-2.5 px-3">Channel</th>
                              <th className="py-2.5 px-3">Our Price</th>
                              <th className="py-2.5 px-3">Benchmark Comp</th>
                              <th className="py-2.5 px-3">Signal / Gap</th>
                              <th className="py-2.5 px-3 text-right">Inspect</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--mp-border-subtle)] bg-white">
                            {insights.topOpportunities.map((op) => (
                              <tr key={op.productId} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-3 max-w-xs">
                                  <div className="font-semibold text-[var(--mp-ink)] truncate">{op.title}</div>
                                  <div className="text-[10px] font-mono text-[var(--mp-ink-subtle)]">
                                    {op.identifier} · Pin {op.pincode}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <Badge variant={op.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                                    {op.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}
                                  </Badge>
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-[var(--mp-ink)] tabular-nums">
                                  {formatRupees(op.ourPriceMinor)}
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-medium text-[var(--mp-ink)]">{op.compBrand}</div>
                                  <div className="text-[10px] text-[var(--mp-ink-subtle)]">
                                    {op.compPriceMinor ? formatRupees(op.compPriceMinor) : 'Out of stock'}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  {op.type === 'undercut' ? (
                                    <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                                      <TrendingDown className="w-3.5 h-3.5" />
                                      Comp lower by {formatRupees(Math.abs(op.gapMinor))} ({Math.abs(op.gapPct)}%)
                                    </span>
                                  ) : op.type === 'comp_oos' ? (
                                    <Badge variant="warning" size="sm">Competitor Out of Stock</Badge>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Cheaper by {formatRupees(op.gapMinor)} ({op.gapPct}%)
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <Link
                                    href={`/dashboard/intelligence?productId=${op.productId}`}
                                    className="font-semibold text-[var(--mp-brand)] hover:underline inline-flex items-center gap-1"
                                  >
                                    <span>SKU Intel</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </Link>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 2: COMPETITOR BRANDS LEADERBOARD */}
              {insightsTab === 'competitors' && insights && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--mp-ink-muted)]">
                      Aggregated comparison across every mapped competitor brand in your workspace.
                    </span>
                    <Link href="/dashboard/products" className="font-semibold text-[var(--mp-brand)] hover:underline">
                      Edit competitor mappings →
                    </Link>
                  </div>

                  <DataTable
                    emptyView="No competitor brands mapped yet. Map competitors to your products to compare pricing & ratings."
                    head={[
                      { key: 'brand', content: 'Competitor Brand' },
                      { key: 'mapped', content: 'Mapped SKUs' },
                      { key: 'undercut', content: 'Undercuts Us' },
                      { key: 'higher', content: 'Priced Above Us' },
                      { key: 'delta', content: 'Avg Price Gap' },
                      { key: 'rating', content: 'Avg Rating' },
                      { key: 'oos', content: 'Stockouts' },
                    ]}
                    rows={insights.competitorLeaderboard.map((row) => ({
                      key: row.brand,
                      cells: [
                        { key: 'brand', content: <span className="font-semibold text-[var(--mp-ink)]">{row.brand}</span> },
                        { key: 'mapped', content: <span className="tabular-nums">{row.mappedCount}</span> },
                        {
                          key: 'undercut',
                          content:
                            row.cheaperThanUsCount > 0 ? (
                              <Badge variant="danger" size="sm">{row.cheaperThanUsCount} cheaper</Badge>
                            ) : (
                              <span className="text-[var(--mp-ink-subtle)]">0</span>
                            ),
                        },
                        {
                          key: 'higher',
                          content:
                            row.costlierThanUsCount > 0 ? (
                              <Badge variant="success" size="sm">{row.costlierThanUsCount} higher</Badge>
                            ) : (
                              <span className="text-[var(--mp-ink-subtle)]">0</span>
                            ),
                        },
                        {
                          key: 'delta',
                          content: (
                            <span
                              className={`font-semibold tabular-nums ${
                                row.avgPriceGapMinor < 0
                                  ? 'text-rose-600'
                                  : row.avgPriceGapMinor > 0
                                  ? 'text-emerald-700'
                                  : 'text-[var(--mp-ink-muted)]'
                              }`}
                            >
                              {row.avgPriceGapMinor === 0
                                ? '—'
                                : `${row.avgPriceGapMinor > 0 ? '+' : '-'}${formatRupees(Math.abs(row.avgPriceGapMinor))} (${row.avgPriceGapPct}%)`}
                            </span>
                          ),
                        },
                        {
                          key: 'rating',
                          content: <span>{row.avgRating > 0 ? `${row.avgRating} ★` : '—'}</span>,
                        },
                        {
                          key: 'oos',
                          content:
                            row.oosCount > 0 ? (
                              <Badge variant="warning" size="sm">{row.oosCount} OOS</Badge>
                            ) : (
                              <span className="text-[var(--mp-ink-subtle)]">0</span>
                            ),
                        },
                      ],
                    }))}
                  />
                </div>
              )}

              {/* VIEW 3: REGIONAL PINCODES */}
              {insightsTab === 'pincodes' && insights && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--mp-ink-muted)]">
                      Catalog observations and price coverage by Indian delivery pincode.
                    </span>
                    <div className="flex items-center gap-3">
                      <Link href="/dashboard/settings" className="text-[var(--mp-brand)] font-semibold hover:underline">
                        Manage pincodes →
                      </Link>
                      <Link
                        href="/dashboard/matrix?tab=pincodes"
                        className="mp-btn-primary text-xs py-1.5 px-3"
                      >
                        Open Pincode Matrix
                      </Link>
                    </div>
                  </div>

                  {insights.pincodeSummary.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[var(--mp-ink-muted)] border border-[var(--mp-border-subtle)] rounded-[var(--mp-radius)]">
                      No pincodes configured yet. Add an Indian pincode in Settings.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {insights.pincodeSummary.map((pin) => (
                        <div
                          key={pin.pincode}
                          className="p-4 rounded-[var(--mp-radius)] border border-[var(--mp-border-subtle)] bg-[var(--mp-bg)] space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[var(--mp-brand)]" />
                              <span className="font-mono font-bold text-sm text-[var(--mp-ink)]">{pin.pincode}</span>
                            </div>
                            {pin.isDefault && <Badge variant="info" size="sm">Default</Badge>}
                          </div>
                          <div className="text-[11px] text-[var(--mp-ink-muted)]">{pin.label || 'Delivery Region'}</div>
                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--mp-border-subtle)]">
                            <div>
                              <span className="text-[10px] text-[var(--mp-ink-subtle)] block">Observed</span>
                              <strong className="text-[var(--mp-ink)] tabular-nums">{pin.observedOwnCount} own</strong>
                            </div>
                            <div>
                              <span className="text-[10px] text-[var(--mp-ink-subtle)] block">In Stock / OOS</span>
                              <strong className="text-emerald-700 tabular-nums">
                                {pin.inStockCount}
                              </strong>{' '}
                              / <strong className="text-rose-600 tabular-nums">{pin.outOfStockCount}</strong>
                            </div>
                            <div>
                              <span className="text-[10px] text-[var(--mp-ink-subtle)] block">Avg Price</span>
                              <strong className="text-[var(--mp-ink)] tabular-nums">{formatRupees(pin.avgPriceMinor)}</strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* VIEW 4: REVIEW PULSE */}
              {insightsTab === 'reviews' && catalog && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-4 rounded-[var(--mp-radius)] border border-[var(--mp-border-subtle)] bg-[var(--mp-bg)]">
                      <div className="text-[10px] uppercase font-semibold text-[var(--mp-ink-subtle)]">Total Reviews</div>
                      <div className="text-2xl font-semibold text-[var(--mp-ink)] mt-1 tabular-nums">{catalog.reviewsTotal}</div>
                    </div>
                    <div className="p-4 rounded-[var(--mp-radius)] border border-emerald-200 bg-emerald-50/40">
                      <div className="text-[10px] uppercase font-semibold text-emerald-700">Positive (4★–5★)</div>
                      <div className="text-2xl font-semibold text-emerald-700 mt-1 tabular-nums">{catalog.positiveReviews}</div>
                      <div className="text-[11px] text-emerald-700/80">
                        {catalog.reviewsTotal > 0 ? Math.round((catalog.positiveReviews / catalog.reviewsTotal) * 100) : 0}% share
                      </div>
                    </div>
                    <div className="p-4 rounded-[var(--mp-radius)] border border-amber-200 bg-amber-50/40">
                      <div className="text-[10px] uppercase font-semibold text-amber-700">Neutral (3★)</div>
                      <div className="text-2xl font-semibold text-amber-700 mt-1 tabular-nums">{catalog.neutralReviews}</div>
                      <div className="text-[11px] text-amber-700/80">
                        {catalog.reviewsTotal > 0 ? Math.round((catalog.neutralReviews / catalog.reviewsTotal) * 100) : 0}% share
                      </div>
                    </div>
                    <div className="p-4 rounded-[var(--mp-radius)] border border-rose-200 bg-rose-50/40">
                      <div className="text-[10px] uppercase font-semibold text-rose-700">Negative (1★–2★)</div>
                      <div className="text-2xl font-semibold text-rose-700 mt-1 tabular-nums">{catalog.negativeReviews}</div>
                      <div className="text-[11px] text-rose-700/80">
                        {catalog.reviewsTotal > 0 ? Math.round((catalog.negativeReviews / catalog.reviewsTotal) * 100) : 0}% defect signal
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-[var(--mp-ink-muted)]">
                      {catalog.reviewsTotal === 0
                        ? 'Enable customer review collection in Fetch Data to analyze buyer complaints and praise.'
                        : 'Sentiment tags are model-derived indicators; inspect full source buyer reviews anytime.'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportReviews}
                        disabled={exportingReviews || catalog.reviewsTotal === 0}
                        className="mp-btn-ghost border border-[var(--mp-border)] disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{exportingReviews ? 'Exporting…' : 'Export Reviews CSV'}</span>
                      </button>
                      <Link href="/dashboard/reviews" className="mp-btn-primary">
                        Open Reviews Hub →
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom 2-Column Feed: Alerts + Recent Scrape Jobs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="mp-surface p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-[15px] font-semibold text-[var(--mp-ink)]">Action Alerts</h3>
                  {alerts.length > 0 && <Badge variant="danger" size="sm">{alerts.length}</Badge>}
                </div>
                <Link href="/dashboard/actions" className="text-[12px] text-[var(--mp-brand)] font-semibold hover:underline">
                  Action center →
                </Link>
              </div>

              {alerts.length === 0 ? (
                <div className="text-center py-8 text-[13px] text-[var(--mp-ink-subtle)]">
                  No open undercut or stockout alerts. Configure target floors or run a fetch.
                </div>
              ) : (
                <div className="divide-y divide-[var(--mp-border-subtle)]">
                  {alerts.slice(0, 4).map((alert) => (
                    <div key={alert.id} className="py-2.5 space-y-1 text-[13px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--mp-ink)] truncate">{alert.title}</span>
                        <Badge variant={alert.severity === 'high' ? 'danger' : 'warning'} size="sm">
                          {alert.alertType.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-[12px] text-[var(--mp-ink-muted)] line-clamp-1">{alert.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)] flex justify-between items-center text-[12px]">
              <span className="text-[var(--mp-ink-subtle)]">Manual review required for pricing moves</span>
              <Link href="/dashboard/actions" className="font-semibold text-[var(--mp-brand)] hover:underline">
                Review alerts →
              </Link>
            </div>
          </div>

          <div className="mp-surface p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[15px] font-semibold text-[var(--mp-ink)]">Recent Jobs</h3>
                <Link href="/dashboard/jobs" className="text-[12px] text-[var(--mp-brand)] font-semibold hover:underline">
                  All jobs →
                </Link>
              </div>

              {jobs.length === 0 ? (
                <div className="text-center py-8 text-[13px] text-[var(--mp-ink-subtle)]">
                  No fetch runs yet. Start a fetch to populate pricing &amp; stock snapshots.
                </div>
              ) : (
                <div className="divide-y divide-[var(--mp-border-subtle)]">
                  {jobs.slice(0, 4).map((j) => (
                    <div key={j.id} className="py-2.5 flex items-center justify-between text-[13px]">
                      <div>
                        <div className="font-mono font-semibold text-[var(--mp-ink)] text-xs">{j.id}</div>
                        <div className="text-[11px] text-[var(--mp-ink-subtle)]">
                          {new Date(j.createdAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[var(--mp-ink-subtle)]">
                          {j.successCount}/{j.uniqueTargets} targets · {j.creditsSettled} cr
                        </span>
                        <Badge
                          variant={j.status === 'completed' ? 'success' : j.status === 'partial' ? 'warning' : 'info'}
                          size="sm"
                        >
                          {j.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)] flex justify-between items-center text-[12px]">
              <span className="text-[var(--mp-ink-subtle)]">Settled on successful targets only</span>
              <Link href="/dashboard/fetch" className="font-semibold text-[var(--mp-brand)] hover:underline">
                New quote →
              </Link>
            </div>
          </div>
        </div>
      </div>

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onSuccess={() => loadData()}
      />
    </AppShell>
  );
}
