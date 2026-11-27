'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import {
  ArrowLeft,
  Package,
  TrendingDown,
  TrendingUp,
  Clock,
  Star,
  ThumbsUp,
  ThumbsDown,
  ShieldCheck,
  Edit2,
  Check,
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params?.id as string;

  const [product, setProduct] = useState<any>(null);
  const [historyData, setHistoryData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [editingFloor, setEditingFloor] = useState<boolean>(false);
  const [floorPriceInput, setFloorPriceInput] = useState<string>('');

  const loadProduct = async () => {
    try {
      setLoading(true);
      const [prodRes, histRes] = await Promise.all([
        fetch(`/api/v1/products/${productId}`),
        fetch(`/api/v1/pricing/history/${productId}`),
      ]);

      const [pJson, hJson] = await Promise.all([prodRes.json(), histRes.json()]);
      setProduct(pJson.data);
      setHistoryData(hJson.data);
      if (pJson.data?.targetPriceFloorMinor) {
        setFloorPriceInput((pJson.data.targetPriceFloorMinor / 100).toString());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) loadProduct();
  }, [productId]);

  const handleSaveFloor = async () => {
    try {
      const res = await fetch(`/api/v1/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetPriceFloor: floorPriceInput ? parseFloat(floorPriceInput) : null,
        }),
      });
      if (res.ok) {
        setEditingFloor(false);
        loadProduct();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="py-12 text-center text-xs text-slate-400">Loading product intelligence...</div>
      </AppShell>
    );
  }

  if (!product) {
    return (
      <AppShell>
        <div className="p-8 text-center text-sm text-slate-500">
          Product not found.{' '}
          <Link href="/dashboard/products" className="text-[#0052CC] font-semibold underline">
            Back to catalog
          </Link>
        </div>
      </AppShell>
    );
  }

  const latestSnap = product.snapshots?.[0];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Back Link & Header */}
        <div className="space-y-3">
          <Link
            href="/dashboard/products"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products Catalog</span>
          </Link>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Badge variant={product.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                  {product.marketplace === 'AMAZON_IN' ? 'Amazon India' : 'Flipkart'}
                </Badge>
                <span className="font-mono text-xs font-semibold text-slate-500">
                  {product.identifier}
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500">{product.brand}</span>
              </div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">{product.title}</h1>
              {product.sku && <div className="text-xs text-slate-400 mt-1">SKU: {product.sku}</div>}
            </div>

            <div className="flex items-center gap-6 shrink-0 border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-6 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Latest Price</span>
                <span className="text-xl font-bold text-slate-900">
                  {latestSnap ? `₹${(latestSnap.sellingPriceMinor / 100).toLocaleString('en-IN')}` : 'Unfetched'}
                </span>
                {latestSnap?.discountPct > 0 && (
                  <span className="text-[11px] text-emerald-600 font-semibold block">
                    {latestSnap.discountPct}% Discount
                  </span>
                )}
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Price Floor Guard</span>
                {editingFloor ? (
                  <div className="flex items-center gap-1 mt-1">
                    <input
                      type="number"
                      value={floorPriceInput}
                      onChange={(e) => setFloorPriceInput(e.target.value)}
                      className="w-20 px-2 py-1 text-xs border border-slate-300 rounded focus:outline-none"
                    />
                    <button
                      onClick={handleSaveFloor}
                      className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-base font-bold text-slate-700">
                      {product.targetPriceFloorMinor
                        ? `₹${(product.targetPriceFloorMinor / 100).toLocaleString('en-IN')}`
                        : 'None'}
                    </span>
                    <button
                      onClick={() => setEditingFloor(true)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Stock Status</span>
                <Badge
                  variant={
                    latestSnap?.availabilityStatus === 'IN_STOCK'
                      ? 'success'
                      : latestSnap?.availabilityStatus === 'OUT_OF_STOCK'
                      ? 'danger'
                      : 'warning'
                  }
                  className="mt-1"
                >
                  {latestSnap?.availabilityStatus?.replace('_', ' ') || 'UNKNOWN'}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Historical Price Trend */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Historical Price Movement</h3>
              <p className="text-xs text-slate-500">Tracked observations vs mapped competitors</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#0052CC]" />
                <span className="text-slate-700 font-medium">Our Price</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-rose-500" />
                <span className="text-slate-700 font-medium">Competitor Price</span>
              </div>
            </div>
          </div>

          {/* SVG Price Chart */}
          <div className="h-48 w-full flex items-end gap-2 border-b border-l border-slate-200 p-2 pt-6">
            {historyData?.history && historyData.history.length > 0 ? (
              historyData.history.map((h: any, idx: number) => {
                const maxPrice = 3000;
                const heightPct = Math.min(100, Math.max(15, (h.ourPrice / maxPrice) * 100));
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                    <div className="text-[10px] text-slate-400 font-mono opacity-0 group-hover:opacity-100 transition-opacity absolute -top-5">
                      ₹{h.ourPrice}
                    </div>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-[#0052CC]/80 hover:bg-[#0052CC] rounded-t transition-all"
                    />
                    <span className="text-[9px] text-slate-400 mt-1">{h.date}</span>
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                Run a scrape to generate historical price charts.
              </div>
            )}
          </div>
        </div>

        {/* Observation Snapshots Table */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Observation Snapshot History</h3>
            <span className="text-xs text-slate-500">{product.snapshots?.length || 0} captures recorded</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-4">Captured Time</th>
                  <th className="py-2.5 px-4">Pincode</th>
                  <th className="py-2.5 px-4">Selling Price</th>
                  <th className="py-2.5 px-4">MRP</th>
                  <th className="py-2.5 px-4">Discount</th>
                  <th className="py-2.5 px-4">Availability</th>
                  <th className="py-2.5 px-4">Seller</th>
                  <th className="py-2.5 px-4">Buy Box</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {product.snapshots?.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No captures yet for this product.
                    </td>
                  </tr>
                ) : (
                  product.snapshots?.map((snap: any) => (
                    <tr key={snap.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 text-slate-600 font-mono text-[11px]">
                        {new Date(snap.capturedAt).toLocaleString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-medium">{snap.pincode}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">
                        ₹{(snap.sellingPriceMinor / 100).toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-4 text-slate-400">
                        ₹{(snap.mrpMinor / 100).toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-emerald-600">
                        {snap.discountPct}%
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge
                          variant={
                            snap.availabilityStatus === 'IN_STOCK'
                              ? 'success'
                              : snap.availabilityStatus === 'OUT_OF_STOCK'
                              ? 'danger'
                              : 'warning'
                          }
                          size="sm"
                        >
                          {snap.availabilityStatus.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{snap.sellerName || 'Direct'}</td>
                      <td className="py-2.5 px-4">
                        {snap.buyboxStatus === 'WON' ? (
                          <span className="text-emerald-700 font-bold text-[11px]">WON</span>
                        ) : snap.buyboxStatus === 'LOST' ? (
                          <span className="text-rose-700 font-bold text-[11px]">LOST</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer Reviews Section */}
        {product.productType === 'own' && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Customer Reviews & Sentiment</h3>
                <p className="text-xs text-slate-500">Collected for our brand listings</p>
              </div>
              <Badge variant="info">{product.reviews?.length || 0} Reviews</Badge>
            </div>

            {product.reviews?.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No reviews ingested yet. Run a scrape with "Collect Reviews" enabled to ingest.
              </div>
            ) : (
              <div className="space-y-3">
                {product.reviews?.map((rev: any) => (
                  <div key={rev.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-amber-500 font-bold">★ {rev.rating}/5</span>
                        <span className="font-bold text-slate-900">{rev.title}</span>
                      </div>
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
                    <p className="text-slate-700 text-[11px] leading-relaxed">{rev.content}</p>
                    <div className="text-[10px] text-slate-400 flex items-center gap-2">
                      <span>Verified Purchase</span>
                      <span>•</span>
                      <span>
                        {rev.reviewDate
                          ? new Date(rev.reviewDate).toLocaleDateString('en-IN')
                          : 'Recent'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

