'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import {
  Coins,
  Package,
  TrendingDown,
  AlertTriangle,
  Play,
  ArrowRight,
  Clock,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CheckoutModal } from '@/components/billing/CheckoutModal';
import { DynamicFeatureShowcase } from '@/components/dashboard/DynamicFeatureShowcase';

export default function DashboardPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [wallet, setWallet] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  const loadData = async () => {
    try {
      const [walletRes, prodRes, jobsRes, alertsRes] = await Promise.all([
        fetch('/api/v1/billing/wallet'),
        fetch('/api/v1/products?limit=5'),
        fetch('/api/v1/scrape-jobs?limit=5'),
        fetch('/api/v1/actions?status=new'),
      ]);

      const [wJson, pJson, jJson, aJson] = await Promise.all([
        walletRes.json(),
        prodRes.json(),
        jobsRes.json(),
        alertsRes.json(),
      ]);

      setWallet(wJson.data);
      setProducts(pJson.data || []);
      setJobs(jJson.data || []);
      setAlerts(aJson.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const availableCredits = wallet?.availableCredits ?? 0;
  const reservedCredits = wallet?.reservedCredits ?? 0;
  const spentThisMonth = wallet?.spentThisMonth ?? 0;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Overview Dashboard</h1>
            <p className="text-xs text-slate-500 mt-1">
              Live market intelligence & competitor price monitoring across Amazon India & Flipkart.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard/fetch"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded shadow-xs transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Start Marketplace Fetch</span>
            </Link>
          </div>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Credit Wallet Card */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold uppercase text-[10px] tracking-wider">Available Credits</span>
                <Coins className="w-4 h-4 text-[#0052CC]" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {availableCredits.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                <span>Reserved: {reservedCredits}</span>
                <span>•</span>
                <span>Spent: {spentThisMonth}</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] text-slate-400">~{Math.floor(availableCredits / 5)} Amazon checks</span>
              <button
                onClick={() => setIsCheckoutOpen(true)}
                className="text-xs font-semibold text-[#0052CC] hover:underline"
              >
                Top up credits &rarr;
              </button>
            </div>
          </div>

          {/* Products Monitored */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold uppercase text-[10px] tracking-wider">Monitored Catalog</span>
                <Package className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">{products.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">Amazon & Flipkart items tracked</div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link href="/dashboard/products" className="text-xs font-semibold text-[#0052CC] hover:underline">
                Manage catalog &rarr;
              </Link>
            </div>
          </div>

          {/* Price Drops / Undercuts */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold uppercase text-[10px] tracking-wider">Active Alerts</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">{alerts.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">Competitor undercuts & stockouts</div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link href="/dashboard/actions" className="text-xs font-semibold text-[#0052CC] hover:underline">
                Action Center &rarr;
              </Link>
            </div>
          </div>

          {/* Data Freshness Indicator */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold uppercase text-[10px] tracking-wider">Recent Scrape Runs</span>
                <Clock className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">{jobs.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">Jobs processed successfully</div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link href="/dashboard/jobs" className="text-xs font-semibold text-[#0052CC] hover:underline">
                View job history &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Dynamic Animated Feature Showcase (User Request: Animated Moving Feature Cards inside Dashboard) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0052CC]" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Platform Intelligence Showcase & Live Capabilities
              </h2>
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Auto-advancing feature walkthrough • Hover to inspect
            </span>
          </div>
          <DynamicFeatureShowcase theme="light" />
        </div>

        {/* Revenue Action Center Highlights */}
        {alerts.length > 0 && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <h2 className="text-sm font-bold text-slate-900">Revenue Action Center Alerts</h2>
                <Badge variant="danger" size="sm">{alerts.length} NEW</Badge>
              </div>
              <Link href="/dashboard/actions" className="text-xs text-[#0052CC] font-semibold hover:underline">
                View all recommendations &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {alerts.slice(0, 2).map((alert) => (
                <div
                  key={alert.id}
                  className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-2"
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-slate-900">{alert.title}</span>
                    <Badge variant={alert.severity === 'high' ? 'danger' : 'warning'} size="sm">
                      {alert.alertType.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-slate-600 text-[11px]">{alert.message}</p>
                  <div className="p-2 bg-white rounded border border-slate-200 text-[11px] text-slate-700">
                    <span className="font-semibold text-[#0052CC]">Action: </span>
                    {alert.recommendedAction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Tables: Monitored Products & Recent Scrape Jobs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Catalog Preview */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900">Catalog Snapshots</h3>
                <Link href="/dashboard/products" className="text-xs text-[#0052CC] font-semibold hover:underline">
                  Full Catalog &rarr;
                </Link>
              </div>

              {products.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  No products added yet. Add an ASIN or FSN to get started.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {products.slice(0, 4).map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="min-w-0 pr-3">
                        <div className="font-semibold text-slate-900 truncate max-w-xs">{p.title}</div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                          <Badge variant={p.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                            {p.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}
                          </Badge>
                          <span>{p.identifier}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-slate-900">
                          {p.latestSnapshot?.sellingPriceMinor
                            ? `₹${(p.latestSnapshot.sellingPriceMinor / 100).toLocaleString('en-IN')}`
                            : 'Unfetched'}
                        </div>
                        {p.latestSnapshot && (
                          <div className="text-[10px] text-emerald-600 font-medium">
                            {p.latestSnapshot.availabilityStatus}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
              <span className="text-slate-500">Add identifiers manually or bulk upload CSV</span>
              <Link
                href="/dashboard/products"
                className="font-semibold text-[#0052CC] hover:underline"
              >
                + Add Product
              </Link>
            </div>
          </div>

          {/* Recent Jobs */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900">Recent Fetch Jobs</h3>
                <Link href="/dashboard/jobs" className="text-xs text-[#0052CC] font-semibold hover:underline">
                  All Jobs &rarr;
                </Link>
              </div>

              {jobs.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  No fetch runs yet. Click "Start Marketplace Fetch" above.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {jobs.slice(0, 4).map((j) => (
                    <div key={j.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-800">{j.id}</div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(j.createdAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500">
                          {j.successCount}/{j.uniqueTargets} targets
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

            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
              <span className="text-slate-500">Deduplicated per pincode & settled on success</span>
              <Link href="/dashboard/fetch" className="font-semibold text-[#0052CC] hover:underline">
                New Scrape Quote &rarr;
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

