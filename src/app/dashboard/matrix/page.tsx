'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import { SkuIntelligenceView } from '@/components/dashboard/SkuIntelligenceView';
import {
  TrendingUp,
  TrendingDown,
  Download,
  Filter,
  CheckCircle,
  Clock,
  AlertTriangle,
  Play,
  ArrowRight,
  Sliders,
  Layers,
} from 'lucide-react';

function PriceMatrixContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'sku' ? 'sku' : 'matrix';
  const initialProductId = searchParams.get('productId') || undefined;

  const [viewMode, setViewMode] = useState<'matrix' | 'sku'>(initialTab);
  const [matrix, setMatrix] = useState<any[]>([]);
  const [pincodes, setPincodes] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedPincode, setSelectedPincode] = useState<string>('560001');
  const [selectedMarketplace, setSelectedMarketplace] = useState<string>('ALL');
  const [exporting, setExporting] = useState<boolean>(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const url = new URL('/api/v1/pricing/matrix', window.location.origin);
      if (selectedPincode !== 'ALL') url.searchParams.set('pincode', selectedPincode);
      if (selectedMarketplace !== 'ALL') url.searchParams.set('marketplace', selectedMarketplace);

      const [mRes, pRes] = await Promise.all([fetch(url.toString()), fetch('/api/v1/pincodes')]);
      const [mJson, pJson] = await Promise.all([mRes.json(), pRes.json()]);

      setMatrix(mJson.data || []);
      setPincodes(pJson.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedPincode, selectedMarketplace]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/v1/exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'pricing_matrix' }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `marketpulse-price-matrix-${selectedPincode}.csv`;
      a.click();
    } catch (e) {
      console.error(e);
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Price Intelligence Matrix</h1>
            <p className="text-xs text-slate-500 mt-1">
              Multi-pincode competitor price differences, Buy Box status, and availability tracking across India.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCsv}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded border border-slate-200 shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>{exporting ? 'Generating CSV...' : 'Export Matrix (CSV)'}</span>
            </button>
            <Link
              href="/dashboard/fetch"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded shadow-xs transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Run Scrape</span>
            </Link>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              onClick={() => setViewMode('matrix')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                viewMode === 'matrix' ? 'bg-white text-[#0052CC] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Catalog Comparison Matrix</span>
            </button>
            <button
              onClick={() => setViewMode('sku')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                viewMode === 'sku' ? 'bg-white text-[#0052CC] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>SKU Pricing & Sentiment History</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-500 font-medium">
            {viewMode === 'sku'
              ? 'Deep trajectory benchmark comparing price, ratings, sentiment & defect signals'
              : 'Multi-pincode price & availability matrix across India'}
          </span>
        </div>

        {viewMode === 'sku' ? (
          <SkuIntelligenceView initialProductId={initialProductId} />
        ) : (
          <>
            {/* Filters */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
              <Filter className="w-3.5 h-3.5" />
              <span>Location / Pincode:</span>
            </div>
            <select
              value={selectedPincode}
              onChange={(e) => setSelectedPincode(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white font-medium text-slate-800 focus:outline-none"
            >
              <option value="ALL">All Indian Pincodes</option>
              {pincodes.map((pin) => (
                <option key={pin.id} value={pin.pincode}>
                  {pin.pincode} - {pin.label || 'India'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500">Marketplace:</span>
            <select
              value={selectedMarketplace}
              onChange={(e) => setSelectedMarketplace(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white font-medium text-slate-800 focus:outline-none"
            >
              <option value="ALL">All Marketplaces</option>
              <option value="AMAZON_IN">Amazon India</option>
              <option value="FLIPKART">Flipkart</option>
            </select>
          </div>
        </div>

        {/* Comparison Grid */}
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
              Loading price intelligence matrix...
            </div>
          ) : matrix.length === 0 ? (
            <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
              No products found in catalog. Add your products and map competitors to view comparison.
            </div>
          ) : (
            matrix.map((row) => (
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
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Brand: <span className="font-medium text-slate-700">{row.brand}</span> • ID: <span className="font-mono">{row.identifier}</span>
                        {row.sku && <span> • SKU: {row.sku}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs shrink-0">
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
                            <th className="py-2">Competitor Brand & Product</th>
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
                                        {new Date(comp.competitorLastFetched).toLocaleTimeString('en-IN', {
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

