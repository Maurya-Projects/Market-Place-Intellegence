'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import { CheckoutModal } from '@/components/billing/CheckoutModal';
import {
  Coins,
  Play,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export default function FetchPage() {
  const router = useRouter();

  const [products, setProducts] = useState<any[]>([]);
  const [pincodes, setPincodes] = useState<any[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedPincodes, setSelectedPincodes] = useState<string[]>([]);
  const [includeReviews, setIncludeReviews] = useState<boolean>(false);

  const [quote, setQuote] = useState<any>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(false);
  const [jobStarting, setJobStarting] = useState<boolean>(false);
  const [activeJob, setActiveJob] = useState<any>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  // Load products and pincodes
  const loadInitial = async () => {
    try {
      const [prodRes, pinRes] = await Promise.all([
        fetch('/api/v1/products?status=active'),
        fetch('/api/v1/pincodes'),
      ]);
      const [pJson, pinJson] = await Promise.all([prodRes.json(), pinRes.json()]);

      const prods = pJson.data || [];
      const pins = pinJson.data || [];

      setProducts(prods);
      setPincodes(pins);

      // Select all products and default pincode initially
      setSelectedProductIds(prods.map((p: any) => p.id));
      const defPin = pins.find((p: any) => p.isDefault) || pins[0];
      if (defPin) {
        setSelectedPincodes([defPin.pincode]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  // Recalculate quote whenever selection changes
  useEffect(() => {
    if (selectedProductIds.length === 0 || selectedPincodes.length === 0) {
      setQuote(null);
      return;
    }

    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const selectedTargets = products
          .filter((p) => selectedProductIds.includes(p.id))
          .map((p) => ({
            productId: p.id,
            marketplace: p.marketplace,
            identifier: p.identifier,
            pincodes: selectedPincodes,
          }));

        const res = await fetch('/api/v1/quotes/scrape', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targets: selectedTargets,
            includeReviews,
          }),
        });

        const json = await res.json();
        if (res.ok) {
          setQuote(json.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setQuoteLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [selectedProductIds, selectedPincodes, includeReviews, products]);

  const toggleProduct = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const togglePincode = (pin: string) => {
    setSelectedPincodes((prev) =>
      prev.includes(pin) ? (prev.length > 1 ? prev.filter((p) => p !== pin) : prev) : [...prev, pin]
    );
  };

  const handleStartJob = async () => {
    if (!quote) return;
    setJobStarting(true);

    try {
      const res = await fetch('/api/v1/scrape-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId: quote.quoteId }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Failed to start job');

      const jobId = json.data.jobId;

      // Poll job progress
      const pollTimer = setInterval(async () => {
        const jobRes = await fetch(`/api/v1/scrape-jobs/${jobId}`);
        const jobJson = await jobRes.json();
        if (jobJson.data) {
          setActiveJob(jobJson.data);
          if (
            jobJson.data.status === 'completed' ||
            jobJson.data.status === 'partial' ||
            jobJson.data.status === 'failed'
          ) {
            clearInterval(pollTimer);
            setJobStarting(false);
          }
        }
      }, 1000);
    } catch (err: any) {
      alert(err.message);
      setJobStarting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Marketplace Scrape Job</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure target products, selected pincodes, and review the server-authoritative credit quote before executing.
          </p>
        </div>

        {/* Live Job Execution Status Card (if active) */}
        {activeJob && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw
                  className={`w-5 h-5 text-[#0052CC] ${
                    activeJob.status === 'running' || activeJob.status === 'queued' ? 'animate-spin' : ''
                  }`}
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Job {activeJob.id}</h3>
                  <div className="text-[11px] text-slate-500">
                    Status: <span className="font-semibold uppercase">{activeJob.status}</span>
                  </div>
                </div>
              </div>
              <Badge
                variant={
                  activeJob.status === 'completed'
                    ? 'success'
                    : activeJob.status === 'partial'
                    ? 'warning'
                    : 'info'
                }
              >
                {activeJob.status}
              </Badge>
            </div>

            {/* Progress bar */}
            <div>
              <div className="flex justify-between text-xs text-slate-600 mb-1">
                <span>
                  Completed: {activeJob.successCount + activeJob.failureCount} / {activeJob.uniqueTargetCount} targets
                </span>
                <span className="font-semibold">
                  {Math.round(
                    ((activeJob.successCount + activeJob.failureCount) / (activeJob.uniqueTargetCount || 1)) * 100
                  )}
                  %
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-[#0052CC] h-2.5 transition-all duration-300 rounded-full"
                  style={{
                    width: `${Math.round(
                      ((activeJob.successCount + activeJob.failureCount) / (activeJob.uniqueTargetCount || 1)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Target Breakdown */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <span className="text-[11px] text-slate-500 block">Succeeded & Billed</span>
                <span className="text-sm font-bold text-emerald-600">
                  {activeJob.successCount} targets ({activeJob.creditsSettled} cr)
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <span className="text-[11px] text-slate-500 block">Failed / Released</span>
                <span className="text-sm font-bold text-amber-600">
                  {activeJob.failureCount} targets ({activeJob.creditsReleased} cr returned)
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <span className="text-[11px] text-slate-500 block">Total Reserved</span>
                <span className="text-sm font-bold text-slate-800">
                  {activeJob.creditsEstimated} cr
                </span>
              </div>
            </div>

            {activeJob.status === 'completed' && (
              <div className="pt-2 flex justify-end gap-3">
                <Link
                  href="/dashboard/matrix"
                  className="px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded"
                >
                  View in Price Intelligence Matrix &rarr;
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Configuration Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1 & 2: Target Selection */}
          <div className="lg:col-span-2 space-y-4">
            {/* Products Selection */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900">Select Products to Scrape</h3>
                <div className="text-xs text-slate-500">
                  <button
                    onClick={() => setSelectedProductIds(products.map((p) => p.id))}
                    className="text-[#0052CC] hover:underline mr-2"
                  >
                    Select All
                  </button>
                  <span>•</span>
                  <button
                    onClick={() => setSelectedProductIds([])}
                    className="text-slate-500 hover:underline ml-2"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {products.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">
                  No products in catalog. Please add products first.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {products.map((p) => {
                    const isSelected = selectedProductIds.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        onClick={() => toggleProduct(p.id)}
                        className={`py-2 px-3 flex items-center justify-between text-xs cursor-pointer rounded transition-colors ${
                          isSelected ? 'bg-[#DEEBFF]/30 font-medium' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded text-[#0052CC] focus:ring-0"
                          />
                          <Badge variant={p.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                            {p.marketplace === 'AMAZON_IN' ? 'Amazon (5cr)' : 'Flipkart (1cr)'}
                          </Badge>
                          <span className="truncate text-slate-800">{p.title}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 shrink-0">
                          {p.identifier}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pincode Selection */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Select Target Indian Pincodes</h3>
                  <p className="text-[11px] text-slate-500">
                    Each pincode is a billable dimension if scraped separately.
                  </p>
                </div>
                <Link
                  href="/dashboard/settings"
                  className="text-xs text-[#0052CC] font-semibold hover:underline"
                >
                  Manage Pincodes
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {pincodes.map((pin) => {
                  const isSelected = selectedPincodes.includes(pin.pincode);
                  return (
                    <div
                      key={pin.id}
                      onClick={() => togglePincode(pin.pincode)}
                      className={`p-2.5 rounded-lg border cursor-pointer text-xs transition-all ${
                        isSelected
                          ? 'border-[#0052CC] bg-[#DEEBFF]/30 text-[#0052CC] font-semibold'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold">{pin.pincode}</span>
                        {pin.isDefault && <Badge size="sm">Default</Badge>}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 truncate">{pin.label}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional Reviews toggle */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-slate-900 block">Collect Customer Reviews (+2 cr/target)</span>
                <span className="text-[11px] text-slate-500">
                  Ingests latest reviews and AI sentiment tags for our own products.
                </span>
              </div>
              <input
                type="checkbox"
                checked={includeReviews}
                onChange={(e) => setIncludeReviews(e.target.checked)}
                className="w-4 h-4 rounded text-[#0052CC]"
              />
            </div>
          </div>

          {/* Column 3: Authoritative Quote Breakdown */}
          <div className="space-y-4">
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3 pb-2 border-b border-slate-100 flex items-center justify-between">
                <span>Credit Cost Quote</span>
                <Badge variant="neutral" size="sm">v1.0 Rate Card</Badge>
              </h3>

              {quoteLoading ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Calculating quote & deduplicating targets...
                </div>
              ) : quote ? (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Unique Scraping Targets</span>
                    <span className="font-semibold text-slate-900">{quote.totalUniqueTargets}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 text-[11px] pl-2">
                    <span>Amazon ({quote.marketplaceBreakdown.amazonCount} @ 5 cr)</span>
                    <span>{quote.marketplaceBreakdown.amazonCount * 5} cr</span>
                  </div>
                  <div className="flex justify-between text-slate-500 text-[11px] pl-2">
                    <span>Flipkart ({quote.marketplaceBreakdown.flipkartCount} @ 1 cr)</span>
                    <span>{quote.marketplaceBreakdown.flipkartCount * 1} cr</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Pincodes Multiplier</span>
                    <span className="font-semibold text-slate-900">×{quote.pincodesCount}</span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-sm text-slate-900">
                    <span>Total Required Credits</span>
                    <span className="text-[#0052CC]">{quote.creditsRequired} credits</span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>Current Wallet Balance</span>
                    <span className="font-semibold text-slate-800">
                      {quote.currentAvailableCredits} credits
                    </span>
                  </div>

                  {/* Shortfall or Sufficient */}
                  {quote.shortfallCredits > 0 ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-800 text-xs space-y-2 mt-2">
                      <div className="font-bold flex items-center gap-1.5">
                        <Coins className="w-4 h-4 text-amber-600" />
                        <span>Shortfall: {quote.shortfallCredits} credits</span>
                      </div>
                      <p className="text-[11px]">
                        You need {quote.shortfallCredits} more credits to execute this scrape.
                      </p>
                      {quote.recommendedPack && (
                        <div className="pt-1">
                          <button
                            onClick={() => setIsCheckoutOpen(true)}
                            className="w-full py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white font-semibold rounded text-xs transition-colors flex items-center justify-center gap-1.5"
                          >
                            <span>Buy {quote.recommendedPack.name} ({quote.recommendedPack.priceFormatted})</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-emerald-800 text-xs flex items-center gap-2 mt-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Wallet balance covers this fetch. Ready to execute!</span>
                    </div>
                  )}

                  <div className="pt-3">
                    <button
                      onClick={handleStartJob}
                      disabled={jobStarting || quote.shortfallCredits > 0 || quote.totalUniqueTargets === 0}
                      className="w-full py-2.5 bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-50 text-white font-bold rounded shadow-xs text-xs flex items-center justify-center gap-2 transition-colors"
                    >
                      {jobStarting ? (
                        <span>Queueing and Reserving...</span>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-white" />
                          <span>Reserve {quote.creditsRequired} Credits & Start Fetch</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-400">
                  Select products to calculate quote.
                </div>
              )}
            </div>

            {/* Non-negotiable Guarantee Note */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600 space-y-1.5">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Zero Charge on Failed Fetches</span>
              </div>
              <p>
                Credits are reserved atomically before work starts. If a marketplace fails to respond or an item is unavailable, reserved credits are immediately released back to your wallet.
              </p>
            </div>
          </div>
        </div>
      </div>

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onSuccess={() => {
          loadInitial();
        }}
      />
    </AppShell>
  );
}

