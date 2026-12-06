'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge, ListPager, Select, Tooltip } from '@/components/ui';
import { SkuIntelligenceView } from '@/components/dashboard/SkuIntelligenceView';
import {
  TrendingUp,
  TrendingDown,
  Download,
  Filter,
  Clock,
  Play,
  Sliders,
  Layers,
  MapPin,
  Search,
} from '@/components/ui/icons';
import type { PortfolioInsightsResult } from '@/lib/insights/portfolio';

type MatrixViewMode = 'matrix' | 'pincodes' | 'sku';
type MatrixStatusFilter = 'ALL' | 'UNDERCUT' | 'WINNING' | 'COMP_OOS' | 'STALE';

function PriceMatrixContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialTab: MatrixViewMode =
    tabParam === 'sku' ? 'sku' : tabParam === 'pincodes' ? 'pincodes' : 'matrix';
  const initialProductId = searchParams.get('productId') || undefined;

  const [viewMode, setViewMode] = useState<MatrixViewMode>(initialTab);
  const [matrix, setMatrix] = useState<any[]>([]);
  const [matrixPage, setMatrixPage] = useState<number>(1);
  const [matrixTotal, setMatrixTotal] = useState<number>(0);
  const pageSize = 25;
  const [pincodes, setPincodes] = useState<any[]>([]);
  const [pincodeOverview, setPincodeOverview] = useState<PortfolioInsightsResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [pincodeLoading, setPincodeLoading] = useState<boolean>(false);
  const [selectedPincode, setSelectedPincode] = useState<string>('560001');
  const [selectedMarketplace, setSelectedMarketplace] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<MatrixStatusFilter>('ALL');
  const [exporting, setExporting] = useState<boolean>(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const url = new URL('/api/v1/pricing/matrix', window.location.origin);
      if (selectedPincode !== 'ALL') url.searchParams.set('pincode', selectedPincode);
      if (selectedMarketplace !== 'ALL') url.searchParams.set('marketplace', selectedMarketplace);
      url.searchParams.set('page', String(matrixPage));
      url.searchParams.set('limit', String(pageSize));

      const [mRes, pRes] = await Promise.all([fetch(url.toString()), fetch('/api/v1/pincodes')]);
      const [mJson, pJson] = await Promise.all([mRes.json(), pRes.json()]);

      setMatrix(mJson.data || []);
      setMatrixTotal(mJson.meta?.total ?? 0);
      setPincodes(pJson.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode !== 'matrix') return;
    loadData();
  }, [selectedPincode, selectedMarketplace, matrixPage, viewMode]);

  useEffect(() => {
    if (viewMode !== 'pincodes') return;
    setPincodeLoading(true);
    const url =
      selectedMarketplace === 'ALL'
        ? '/api/v1/insights/overview'
        : `/api/v1/insights/overview?marketplace=${selectedMarketplace}`;
    fetch(url)
      .then((r) => r.json())
      .then((j) => setPincodeOverview(j.data || null))
      .catch((e) => console.error(e))
      .finally(() => setPincodeLoading(false));
  }, [viewMode, selectedMarketplace]);

  const filteredMatrix = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matrix.filter((row) => {
      if (q) {
        const hay = `${row.title} ${row.brand || ''} ${row.identifier} ${row.sku || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter === 'UNDERCUT') {
        return row.competitors?.some((c: any) => c.priceDiffRupees !== null && c.priceDiffRupees > 0);
      }
      if (statusFilter === 'WINNING') {
        return (
          row.latestPriceMinor > 0 &&
          row.competitors?.length > 0 &&
          row.competitors.every((c: any) => c.priceDiffRupees === null || c.priceDiffRupees <= 0)
        );
      }
      if (statusFilter === 'COMP_OOS') {
        return row.competitors?.some((c: any) => c.competitorAvailability === 'OUT_OF_STOCK');
      }
      if (statusFilter === 'STALE') {
        return !row.isFresh;
      }
      return true;
    });
  }, [matrix, searchQuery, statusFilter]);

  const handleExport = async (format: 'csv' | 'xlsx') => {
    setExporting(true);
    try {
      const res = await fetch('/api/v1/exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'pricing_matrix', format }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `marketpulse-price-matrix-${selectedPincode}.${format}`;
      a.click();
    } catch (e) {
      console.error(e);
    } finally {
      setExporting(false);
    }
  };

  const activePincodeCols = pincodeOverview?.pincodeSummary ?? [];
  const pincodeRows = useMemo(() => {
    const rows = pincodeOverview?.pincodeMatrixRows ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.title} ${r.brand || ''} ${r.identifier}`.toLowerCase().includes(q)
    );
  }, [pincodeOverview, searchQuery]);

  return (
    <AppShell>
      <div className="min-w-0 space-y-6">
        {/* Header */}
        <div className="mp-page-header">
          <div>
            <h1 className="mp-page-title">Price Intelligence Matrix</h1>
            <p className="mp-page-sub">
              Multi-pincode competitor price differences, regional spreads, BuyBox status, and SKU trajectories.
            </p>
          </div>
          <div className="mp-page-actions">
            <Tooltip content={exporting ? 'Exporting...' : 'Export CSV'}>
              <button
                type="button"
                onClick={() => handleExport('csv')}
                disabled={exporting}
                className="mp-btn-ghost border border-[var(--mp-border)] bg-white"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
              </button>
            </Tooltip>
            <Tooltip content="Export XLSX">
              <button
                type="button"
                onClick={() => handleExport('xlsx')}
                disabled={exporting}
                className="mp-btn-ghost border border-[var(--mp-border)] bg-white"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Export XLSX</span>
              </button>
            </Tooltip>
            <Tooltip content="Run Scrape">
              <Link href="/dashboard/fetch" className="mp-btn-primary">
                <Play className="w-3.5 h-3.5" />
                <span>Run Scrape</span>
              </Link>
            </Tooltip>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="grid gap-2 border-b border-slate-200 pb-3 min-w-0">
          <div className="flex flex-wrap p-1 bg-slate-100 rounded-lg border border-slate-200 gap-0.5 min-w-0">
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                viewMode === 'matrix' ? 'bg-white text-[#0052CC] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Catalog Comparison Matrix</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('pincodes')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                viewMode === 'pincodes' ? 'bg-white text-[#0052CC] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Pincode Comparison</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('sku')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                viewMode === 'sku' ? 'bg-white text-[#0052CC] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span>SKU Pricing &amp; Sentiment History</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-500 font-medium">
            {viewMode === 'sku'
              ? 'Deep trajectory benchmark comparing price, ratings, sentiment & defect signals'
              : viewMode === 'pincodes'
              ? 'Cross-city price & availability variance across configured Indian pincodes'
              : 'Competitor price & availability matrix across India'}
          </span>
        </div>

        {viewMode === 'sku' ? (
          <SkuIntelligenceView initialProductId={initialProductId} />
        ) : viewMode === 'pincodes' ? (
          <>
            {/* Pincode View Filters */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search SKU, ASIN, FSN, or brand..."
                  className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded text-xs focus:outline-none focus:border-[#0052CC] bg-slate-50/50"
                />
              </div>

              <div className="flex items-center gap-3">
                <Select
                  value={selectedMarketplace}
                  onChange={setSelectedMarketplace}
                  options={[
                    { label: 'All Marketplaces', value: 'ALL' },
                    { label: 'Amazon India', value: 'AMAZON_IN' },
                    { label: 'Flipkart', value: 'FLIPKART' },
                  ]}
                />
                <Link href="/dashboard/settings" className="text-[#0052CC] font-semibold hover:underline">
                  Manage pincodes →
                </Link>
              </div>
            </div>

            {pincodeLoading ? (
              <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
                Loading regional pincode comparison…
              </div>
            ) : activePincodeCols.length === 0 ? (
              <div className="bg-white p-12 text-center text-xs text-slate-500 rounded-lg border border-slate-200">
                No active pincodes configured. Add Indian pincodes in{' '}
                <Link href="/dashboard/settings" className="text-[#0052CC] font-semibold underline">
                  Settings
                </Link>{' '}
                to compare prices regionally.
              </div>
            ) : pincodeRows.length === 0 ? (
              <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
                No own products found matching your filters.
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold tracking-wider">
                      <th className="py-3 px-4 min-w-[220px]">Our SKU / Product</th>
                      {activePincodeCols.map((pin) => (
                        <th key={pin.pincode} className="py-3 px-4 min-w-[140px]">
                          <div className="font-mono text-slate-800 text-xs">{pin.pincode}</div>
                          <div className="text-[10px] font-normal text-slate-400 normal-case">
                            {pin.label || 'Region'}
                          </div>
                        </th>
                      ))}
                      <th className="py-3 px-4 text-right min-w-[110px]">Regional Spread</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pincodeRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <Link
                            href={`/dashboard/intelligence?productId=${row.id}`}
                            className="font-semibold text-slate-900 hover:text-[#0052CC] line-clamp-1"
                          >
                            {row.title}
                          </Link>
                          <div className="flex items-center gap-1.5 mt-1">
                            <Badge variant={row.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                              {row.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}
                            </Badge>
                            <span className="font-mono text-[10px] text-slate-400">{row.identifier}</span>
                          </div>
                        </td>
                        {activePincodeCols.map((pin) => {
                          const cell = row.byPincode[pin.pincode];
                          return (
                            <td key={pin.pincode} className="py-3 px-4">
                              {cell && cell.priceMinor !== null ? (
                                <div className="space-y-0.5">
                                  <div className="font-bold text-slate-900 tabular-nums">
                                    ₹{Math.round(cell.priceMinor / 100).toLocaleString('en-IN')}
                                  </div>
                                  <Badge
                                    variant={
                                      cell.availabilityStatus === 'IN_STOCK'
                                        ? 'success'
                                        : cell.availabilityStatus === 'OUT_OF_STOCK'
                                        ? 'danger'
                                        : 'warning'
                                    }
                                    size="sm"
                                  >
                                    {cell.availabilityStatus.replace('_', ' ')}
                                  </Badge>
                                </div>
                              ) : (
                                <span className="text-slate-400 text-[11px]">Unfetched</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-3 px-4 text-right">
                          {row.minPriceMinor === null ? (
                            <span className="text-slate-400">—</span>
                          ) : row.spreadMinor > 0 ? (
                            <Badge variant="warning" size="sm">
                              ₹{Math.round(row.spreadMinor / 100).toLocaleString('en-IN')} gap
                            </Badge>
                          ) : (
                            <Badge variant="neutral" size="sm">Uniform</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Catalog Comparison Matrix Filters */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by product, brand, ASIN, FSN, SKU..."
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded text-xs focus:outline-none focus:border-[#0052CC] bg-slate-50/50"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                    <Filter className="w-3.5 h-3.5" />
                    <span>Pincode:</span>
                  </div>
                  <Select
                    value={selectedPincode}
                    onChange={(v) => {
                      setSelectedPincode(v);
                      setMatrixPage(1);
                    }}
                    isSearchable
                    options={[
                      { label: 'All Indian Pincodes', value: 'ALL' },
                      ...pincodes.map((pin) => ({
                        value: pin.pincode,
                        label: `${pin.pincode} - ${pin.label || 'India'}`,
                      })),
                    ]}
                  />

                  <Select
                    value={selectedMarketplace}
                    onChange={(v) => {
                      setSelectedMarketplace(v);
                      setMatrixPage(1);
                    }}
                    options={[
                      { label: 'All Marketplaces', value: 'ALL' },
                      { label: 'Amazon India', value: 'AMAZON_IN' },
                      { label: 'Flipkart', value: 'FLIPKART' },
                    ]}
                  />
                </div>
              </div>

              {/* Status Quick-Filters */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">Quick View:</span>
                {(
                  [
                    { id: 'ALL', label: `All (${matrix.length})` },
                    { id: 'UNDERCUT', label: 'Undercut by Comp' },
                    { id: 'WINNING', label: 'We Lead' },
                    { id: 'COMP_OOS', label: 'Comp Stockout' },
                    { id: 'STALE', label: 'Stale / Unfetched' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                      statusFilter === pill.id
                        ? 'bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Comparison Grid */}
            <div className="space-y-4">
              {loading ? (
                <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
                  Loading price intelligence matrix...
                </div>
              ) : filteredMatrix.length === 0 ? (
                <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
                  {matrix.length === 0
                    ? 'No products found in catalog. Add your products and map competitors to view comparison.'
                    : 'No products match the current search or quick-filter selection.'}
                </div>
              ) : (
                filteredMatrix.map((row) => (
                  <div
                    key={row.id}
                    className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden"
                  >
                    {/* Our Product Header Bar */}
                    <div className="bg-slate-50/80 p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Badge variant={row.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                          {row.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}
                        </Badge>
                        <div>
                          <Link
                            href={`/dashboard/products/${row.id}`}
                            className="font-bold text-sm text-slate-900 hover:text-[#0052CC]"
                          >
                            {row.title}
                          </Link>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>
                              Brand: <span className="font-medium text-slate-700">{row.brand}</span>
                            </span>
                            <span>• ID: <span className="font-mono">{row.identifier}</span></span>
                            {row.sku && <span>• SKU: {row.sku}</span>}
                            {!row.isFresh && row.lastFetched && (
                              <Badge variant="warning" size="sm">Stale (&gt;24h)</Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs shrink-0">
                        {row.priceAlert && (
                          <Badge
                            variant={
                              row.priceAlert === 'undercut'
                                ? 'danger'
                                : row.priceAlert === 'lowest'
                                  ? 'success'
                                  : row.priceAlert === 'matched'
                                    ? 'warning'
                                    : 'neutral'
                            }
                            size="sm"
                          >
                            {row.priceAlert === 'undercut'
                              ? 'Undercut'
                              : row.priceAlert === 'lowest'
                                ? 'Lowest'
                                : row.priceAlert === 'matched'
                                  ? 'Matched'
                                  : 'No price'}
                          </Badge>
                        )}
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Our Current Price</span>
                          <span className="text-base font-bold text-slate-900">
                            {row.latestPriceMinor ? `₹${(row.latestPriceMinor / 100).toLocaleString('en-IN')}` : 'Unfetched'}
                          </span>
                        </div>
                        <div>
                          <Badge
                            variant={
                              row.availabilityStatus === 'IN_STOCK'
                                ? 'success'
                                : row.availabilityStatus === 'OUT_OF_STOCK'
                                ? 'danger'
                                : 'warning'
                            }
                          >
                            {row.availabilityStatus.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Mapped Competitors Sub-table */}
                    <div className="p-4">
                      {row.competitors.length === 0 ? (
                        <div className="text-center py-4 text-xs text-slate-400">
                          No competitor mapped to this product yet.{' '}
                          <Link href="/dashboard/products" className="text-[#0052CC] font-semibold hover:underline">
                            Map a competitor &rarr;
                          </Link>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-100 pb-2">
                                <th className="py-2">Competitor Brand &amp; Product</th>
                                <th className="py-2">Marketplace ID</th>
                                <th className="py-2">Competitor Price</th>
                                <th className="py-2">Difference</th>
                                <th className="py-2">Stock</th>
                                <th className="py-2">Rating</th>
                                <th className="py-2">Observation Freshness</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {row.competitors.map((comp: any) => {
                                const isUndercut = comp.priceDiffRupees && comp.priceDiffRupees > 0;
                                return (
                                  <tr key={comp.mappingId} className="hover:bg-slate-50/50">
                                    <td className="py-2.5 max-w-xs">
                                      <div className="font-semibold text-slate-900 truncate">
                                        {comp.competitorTitle}
                                      </div>
                                      <div className="text-[11px] text-slate-400">
                                        Brand: {comp.competitorBrand}
                                      </div>
                                    </td>
                                    <td className="py-2.5 font-mono text-slate-600">
                                      {comp.competitorIdentifier}
                                    </td>
                                    <td className="py-2.5">
                                      {comp.competitorPriceMinor ? (
                                        <span className="font-bold text-slate-900">
                                          ₹{(comp.competitorPriceMinor / 100).toLocaleString('en-IN')}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400">Unfetched</span>
                                      )}
                                    </td>
                                    <td className="py-2.5">
                                      {comp.priceDiffRupees !== null ? (
                                        <div
                                          className={`inline-flex items-center gap-1 font-bold ${
                                            isUndercut ? 'text-rose-600' : 'text-emerald-600'
                                          }`}
                                        >
                                          {isUndercut ? (
                                            <TrendingDown className="w-3.5 h-3.5" />
                                          ) : (
                                            <TrendingUp className="w-3.5 h-3.5" />
                                          )}
                                          <span>
                                            {isUndercut ? '-' : '+'}₹{Math.abs(comp.priceDiffRupees)} ({comp.priceDiffPct}%)
                                          </span>
                                        </div>
                                      ) : (
                                        <span className="text-slate-400">—</span>
                                      )}
                                    </td>
                                    <td className="py-2.5">
                                      <Badge
                                        variant={
                                          comp.competitorAvailability === 'IN_STOCK'
                                            ? 'success'
                                            : comp.competitorAvailability === 'OUT_OF_STOCK'
                                            ? 'danger'
                                            : 'warning'
                                        }
                                        size="sm"
                                      >
                                        {comp.competitorAvailability.replace('_', ' ')}
                                      </Badge>
                                    </td>
                                    <td className="py-2.5">
                                      {comp.competitorRating ? (
                                        <div className="flex items-center gap-1 font-medium text-slate-800">
                                          <span>★ {comp.competitorRating}</span>
                                          <span className="text-slate-400 text-[10px]">
                                            ({comp.competitorReviewCount})
                                          </span>
                                        </div>
                                      ) : (
                                        <span className="text-slate-400">—</span>
                                      )}
                                    </td>
                                    <td className="py-2.5 text-slate-400 text-[11px]">
                                      {comp.competitorLastFetched ? (
                                        <div className="flex items-center gap-1 text-emerald-700">
                                          <Clock className="w-3 h-3" />
                                          <span>
                                            {new Date(comp.competitorLastFetched).toLocaleDateString('en-IN', {
                                              month: 'short',
                                              day: 'numeric',
                                              hour: '2-digit',
                                              minute: '2-digit',
                                            })}
                                          </span>
                                        </div>
                                      ) : (
                                        'Pending'
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
              <ListPager
                page={matrixPage}
                total={matrixTotal}
                limit={pageSize}
                onSetPage={setMatrixPage}
              />
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function PriceMatrixPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="py-12 text-center text-xs text-slate-400">Loading intelligence matrix...</div>
        </AppShell>
      }
    >
      <PriceMatrixContent />
    </Suspense>
  );
}
