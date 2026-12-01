'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  Layers,
  Sliders,
  CheckSquare,
  Square,
  TrendingDown,
  Truck,
  Star,
  Download,
  Info,
} from '@/components/ui/icons';

interface AttributeOption {
  id: string;
  label: string;
  category: 'Pricing' | 'Inventory & BuyBox' | 'Seller' | 'Logistics' | 'Ratings & Social Proof' | 'Details';
  description: string;
  defaultIncluded: boolean;
}

const AVAILABLE_ATTRIBUTES: AttributeOption[] = [
  // Pricing
  { id: 'sellingPrice', label: 'Selling Price (₹)', category: 'Pricing', description: 'Current live offer price', defaultIncluded: true },
  { id: 'mrp', label: 'MRP / List Price (₹)', category: 'Pricing', description: 'Maximum retail price / strikethrough', defaultIncluded: true },
  { id: 'discountPct', label: 'Discount Percentage (%)', category: 'Pricing', description: 'Calculated savings off MRP', defaultIncluded: true },
  
  // Inventory & BuyBox
  { id: 'availability', label: 'Stock Status', category: 'Inventory & BuyBox', description: 'In Stock, Limited Stock, or Out of Stock', defaultIncluded: true },
  { id: 'buybox', label: 'BuyBox Status', category: 'Inventory & BuyBox', description: 'Whether the seller currently owns BuyBox', defaultIncluded: true },
  
  // Seller
  { id: 'seller', label: 'Featured Merchant / Seller', category: 'Seller', description: 'Current winning seller name', defaultIncluded: true },
  { id: 'sellerRating', label: 'Seller Rating & Longevity', category: 'Seller', description: 'Seller star rating & years in business', defaultIncluded: false },
  
  // Logistics
  { id: 'delivery', label: 'Delivery Details & Speed', category: 'Logistics', description: 'Delivery by date / Free delivery status', defaultIncluded: true },
  
  // Ratings & Social Proof
  { id: 'rating', label: 'Average Star Rating', category: 'Ratings & Social Proof', description: 'Average rating (e.g. 4.4 ★)', defaultIncluded: true },
  { id: 'reviewCount', label: 'Total Customer Reviews', category: 'Ratings & Social Proof', description: 'Total review and rating count', defaultIncluded: true },
  { id: 'starDistribution', label: '1★ to 5★ Star Breakdown', category: 'Ratings & Social Proof', description: 'Distribution percentage for each star tier', defaultIncluded: false },
  
  // Details
  { id: 'isPrime', label: 'Amazon Prime Eligibility', category: 'Details', description: 'Prime badge indicator for Amazon', defaultIncluded: false },
  { id: 'productOverview', label: 'Product Bullets & Specs', category: 'Details', description: 'Key feature bullet points from listing', defaultIncluded: true },
  { id: 'description', label: 'Product Description & Specs', category: 'Details', description: 'Full item description and specifications', defaultIncluded: true },
  { id: 'warranty', label: 'Warranty & Support Details', category: 'Details', description: 'Manufacturer domestic/international warranty', defaultIncluded: true },
];

export default function FetchPage() {
  const router = useRouter();

  // Mode Selection: 'own' (My Products Only) vs 'competitors' (My Products + Competitors)
  const [targetMode, setTargetMode] = useState<'own' | 'competitors'>('competitors');
  const [selectedPlatform, setSelectedPlatform] = useState<'ALL' | 'AMAZON_IN' | 'FLIPKART'>('ALL');

  const [products, setProducts] = useState<any[]>([]);
  const [pincodes, setPincodes] = useState<any[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedPincodes, setSelectedPincodes] = useState<string[]>([]);
  const [includeReviews, setIncludeReviews] = useState<boolean>(false);

  // Selected Attributes
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    AVAILABLE_ATTRIBUTES.forEach((attr) => {
      init[attr.id] = attr.defaultIncluded;
    });
    return init;
  });

  const [attributePreset, setAttributePreset] = useState<'essential' | 'full' | 'custom'>('essential');

  const [quote, setQuote] = useState<any>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(false);
  const [jobStarting, setJobStarting] = useState<boolean>(false);
  const [activeJob, setActiveJob] = useState<any>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [latestSnapshots, setLatestSnapshots] = useState<any[]>([]);
  const [userRole, setUserRole] = useState<string>('editor');

  // Load products and pincodes
  const loadInitial = async () => {
    try {
      const [prodRes, pinRes, meRes] = await Promise.all([
        fetch('/api/v1/products?status=active'),
        fetch('/api/v1/pincodes'),
        fetch('/api/v1/auth/me'),
      ]);
      const [pJson, pinJson, meJson] = await Promise.all([prodRes.json(), pinRes.json(), meRes.json()]);

      if (meJson.data?.workspace?.role) {
        setUserRole(meJson.data.workspace.role);
      }

      const prods = pJson.data || [];
      const pins = pinJson.data || [];

      setProducts(prods);
      setPincodes(pins);

      // Select all own products initially
      const ownProds = prods.filter((p: any) => p.productType === 'own');
      setSelectedProductIds(ownProds.map((p: any) => p.id));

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

  // Filter products based on mode and platform
  const displayedProducts = useMemo(() => {
    let prods = products;
    if (selectedPlatform !== 'ALL') {
      prods = prods.filter((p) => p.marketplace === selectedPlatform);
    }
    return prods.filter((p) => p.productType === 'own');
  }, [products, targetMode, selectedPlatform]);

  // Compute all effective targets to scrape based on selected products, mode, and platform
  const effectiveTargets = useMemo(() => {
    const targets: Array<{
      productId: string;
      marketplace: string;
      identifier: string;
      title: string;
      brand?: string;
      productType: string;
      parentOwnTitle?: string;
      pincodes: string[];
    }> = [];

    let selectedOwn = products.filter((p) => selectedProductIds.includes(p.id));
    if (selectedPlatform !== 'ALL') {
      selectedOwn = selectedOwn.filter((p) => p.marketplace === selectedPlatform);
    }

    for (const own of selectedOwn) {
      // Add own product
      targets.push({
        productId: own.id,
        marketplace: own.marketplace,
        identifier: own.identifier,
        title: own.title,
        brand: own.brand,
        productType: 'own',
        pincodes: selectedPincodes,
      });

      // If mode is 'competitors', also include mapped competitors
      if (targetMode === 'competitors' && own.competitors && own.competitors.length > 0) {
        for (const comp of own.competitors) {
          if (selectedPlatform === 'ALL' || comp.marketplace === selectedPlatform) {
            targets.push({
              productId: comp.id,
              marketplace: comp.marketplace,
              identifier: comp.identifier,
              title: comp.title,
              brand: comp.brand,
              productType: 'competitor',
              parentOwnTitle: own.title,
              pincodes: selectedPincodes,
            });
          }
        }
      }
    }

    return targets;
  }, [products, selectedProductIds, selectedPincodes, targetMode, selectedPlatform]);

  // Recalculate quote whenever selection changes
  useEffect(() => {
    if (effectiveTargets.length === 0 || selectedPincodes.length === 0) {
      setQuote(null);
      return;
    }

    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const res = await fetch('/api/v1/quotes/scrape', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targets: effectiveTargets.map((t) => ({
              productId: t.productId,
              marketplace: t.marketplace,
              identifier: t.identifier,
              pincodes: t.pincodes,
            })),
            includeReviews,
            selectedAttributes,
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
  }, [effectiveTargets, selectedPincodes, includeReviews, selectedAttributes]);

  // Handle Preset Changes
  const applyPreset = (preset: 'essential' | 'full' | 'custom') => {
    setAttributePreset(preset);
    const updated: Record<string, boolean> = {};

    if (preset === 'essential') {
      AVAILABLE_ATTRIBUTES.forEach((a) => {
        updated[a.id] = a.defaultIncluded;
      });
    } else if (preset === 'full') {
      AVAILABLE_ATTRIBUTES.forEach((a) => {
        updated[a.id] = true;
      });
    }
    if (preset !== 'custom') {
      setSelectedAttributes(updated);
    }
  };

  const toggleAttribute = (id: string) => {
    setAttributePreset('custom');
    setSelectedAttributes((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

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
            // Load latest snapshots for live result table
            fetchLatestResults();
          }
        }
      }, 1000);
    } catch (err: any) {
      alert(err.message);
      setJobStarting(false);
    }
  };

  const fetchLatestResults = async () => {
    try {
      const res = await fetch('/api/v1/pricing/matrix');
      const json = await res.json();
      if (json.data?.rows) {
        setLatestSnapshots(json.data.rows);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Marketplace Scrape Engine
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Select your scraping mode, target Indian pincodes, and toggle exact attributes to fetch for your products and competitors.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto">
            <button
              onClick={() => setTargetMode('own')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                targetMode === 'own'
                  ? 'bg-white text-[#0052CC] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>My Products Only</span>
            </button>
            <button
              onClick={() => setTargetMode('competitors')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                targetMode === 'competitors'
                  ? 'bg-white text-[#0052CC] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>My Products + Competitors</span>
            </button>
          </div>
        </div>

        {/* Platform Filter & Overview Bar */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Platform:</span>
              <div className="inline-flex bg-slate-100 p-1 rounded-md border border-slate-200 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('ALL')}
                  className={`px-3 py-1 rounded transition-all ${
                    selectedPlatform === 'ALL'
                      ? 'bg-white text-[#0052CC] shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Platforms ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('AMAZON_IN')}
                  className={`px-3 py-1 rounded transition-all flex items-center gap-1.5 ${
                    selectedPlatform === 'AMAZON_IN'
                      ? 'bg-white text-[#0052CC] shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Amazon India</span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-amber-100 text-amber-900 rounded font-bold">
                    {products.filter((p) => p.marketplace === 'AMAZON_IN').length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('FLIPKART')}
                  className={`px-3 py-1 rounded transition-all flex items-center gap-1.5 ${
                    selectedPlatform === 'FLIPKART'
                      ? 'bg-white text-[#0052CC] shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Flipkart</span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-blue-100 text-blue-900 rounded font-bold">
                    {products.filter((p) => p.marketplace === 'FLIPKART').length}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Execution Mode:</span>
              <span className="font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                Queued Batch Pipeline
              </span>
            </div>
          </div>

          {/* Quick Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Target Products</span>
              <span className="text-base font-bold text-slate-900">{effectiveTargets.length} Items</span>
              <span className="text-[10px] text-slate-500 block">({targetMode === 'own' ? 'Own listings only' : 'Own + mapped comp'})</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Selected Pincodes</span>
              <span className="text-base font-bold text-slate-900">{selectedPincodes.length} Pincodes</span>
              <span className="text-[10px] text-slate-500 block">({selectedPincodes.join(', ') || 'None'})</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Quote Estimate</span>
              <span className="text-base font-bold text-[#0052CC]">
                {quoteLoading ? 'Calculating...' : quote ? `${quote.totalCredits} Credits` : '0 Credits'}
              </span>
              <span className="text-[10px] text-slate-500 block">({effectiveTargets.length * selectedPincodes.length} observation points)</span>
            </div>
            <div className="p-2.5 bg-blue-50/60 rounded border border-blue-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-blue-700 uppercase font-semibold block">Data Depth</span>
                <span className="text-xs font-bold text-blue-900">
                  {includeReviews ? '2x Depth (+Reviews)' : 'Core Pricing & Stock'}
                </span>
                <span className="text-[10px] text-blue-600 block">
                  {includeReviews ? 'Author, date, text, sentiment' : 'Price, MRP, stock, seller'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Job Execution Status Card (if active) */}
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
                    Status: <span className="font-semibold uppercase">{activeJob.status}</span> · {activeJob.uniqueTargets} targets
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
                  Processed: {activeJob.successCount + activeJob.failureCount} / {activeJob.uniqueTargetCount} targets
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
                <span className="text-[11px] text-slate-500 block">Succeeded & Stored</span>
                <span className="text-sm font-bold text-emerald-600">
                  {activeJob.successCount} targets ({activeJob.creditsSettled} cr)
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <span className="text-[11px] text-slate-500 block">Failed / Refunded</span>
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
                  className="px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded shadow-xs"
                >
                  View in Price Intelligence Matrix &rarr;
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Configuration Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1 & 2: Target Selection & Attribute Selector */}
          <div className="lg:col-span-2 space-y-5">
            {/* 1. Attribute Selector Controls */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#0052CC]" />
                  <h3 className="text-sm font-bold text-slate-900">Attribute Selection (What to Scrape)</h3>
                </div>

                {/* Presets */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-400 text-[11px]">Presets:</span>
                  <button
                    onClick={() => applyPreset('essential')}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                      attributePreset === 'essential'
                        ? 'bg-[#DEEBFF] text-[#0052CC]'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Essential Pricing
                  </button>
                  <button
                    onClick={() => applyPreset('full')}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                      attributePreset === 'full'
                        ? 'bg-[#DEEBFF] text-[#0052CC]'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Full Intelligence
                  </button>
                </div>
              </div>

              {/* Attributes Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {AVAILABLE_ATTRIBUTES.map((attr) => {
                  const isChecked = !!selectedAttributes[attr.id];
                  return (
                    <label
                      key={attr.id}
                      onClick={() => toggleAttribute(attr.id)}
                      className={`p-2 rounded-md border text-xs cursor-pointer flex items-start gap-2 transition-all ${
                        isChecked
                          ? 'border-[#0052CC]/50 bg-[#DEEBFF]/20 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="mt-0.5 rounded text-[#0052CC] focus:ring-0"
                      />
                      <div className="min-w-0">
                        <span className="font-semibold block truncate leading-tight text-[12px]">{attr.label}</span>
                        <span className="text-[10px] text-slate-500 block truncate mt-0.5">
                          {attr.description}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* 2. Target Product Selection */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {targetMode === 'own' ? 'Select Own Catalog Products' : 'Select Own Products (Auto-maps Competitors)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {targetMode === 'own'
                      ? 'Scraping will only run against your own selected ASINs/FSNs.'
                      : 'Each selected product will automatically include all mapped competitor listings.'}
                  </p>
                </div>
                <div className="text-xs text-slate-500 shrink-0">
                  <button
                    onClick={() => setSelectedProductIds(displayedProducts.map((p) => p.id))}
                    className="text-[#0052CC] hover:underline mr-2 font-semibold"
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

              {displayedProducts.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">
                  No products in catalog. Please add products in the Catalog tab first.
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {displayedProducts.map((p) => {
                    const isSelected = selectedProductIds.includes(p.id);
                    const compCount = p.competitors ? p.competitors.length : p.competitorsCount || 0;

                    return (
                      <div
                        key={p.id}
                        className={`py-2.5 px-3 rounded-lg transition-colors ${
                          isSelected ? 'bg-[#DEEBFF]/30' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div
                          onClick={() => toggleProduct(p.id)}
                          className="flex items-center justify-between text-xs cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="rounded text-[#0052CC] focus:ring-0"
                            />
                            <Badge variant={p.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                              {p.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}
                            </Badge>
                            <span className="truncate font-semibold text-slate-800">{p.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {targetMode === 'competitors' && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                                {compCount} comp{compCount === 1 ? '' : 's'}
                              </span>
                            )}
                            <span className="font-mono text-[11px] text-slate-500">{p.identifier}</span>
                          </div>
                        </div>

                        {/* If in Competitors mode and mapped competitors exist, preview them */}
                        {targetMode === 'competitors' && isSelected && p.competitors && p.competitors.length > 0 && (
                          <div className="ml-7 mt-2 pt-2 border-t border-slate-200/60 space-y-1">
                            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                              Mapped Competitor Targets (Included):
                            </span>
                            {p.competitors.map((c: any) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between text-[11px] text-slate-600 py-0.5"
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                                  <span className="truncate">{c.title || c.identifier}</span>
                                </div>
                                <span className="font-mono text-[10px] text-slate-400 shrink-0 ml-2">
                                  {c.marketplace.includes('AMAZON') ? 'Amazon' : 'Flipkart'}: {c.identifier}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Pincode Selection */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Select Target Indian Pincodes</h3>
                  <p className="text-[11px] text-slate-500">
                    Pricing, BuyBox winners, and delivery promises vary by pincode.
                  </p>
                </div>
                <Link
                  href="/dashboard/settings"
                  className="text-xs text-[#0052CC] font-semibold hover:underline"
                >
                  Manage Pincodes
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                      <div className="text-[11px] text-slate-500 mt-1 truncate">{pin.label || 'Indian City'}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Optional Reviews Ingestion */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-slate-900 block">
                  Collect Real Customer Reviews (2× credits: 10 cr Amazon / 2 cr Flipkart per target)
                </span>
                <span className="text-[11px] text-slate-500">
                  Ingests verified reviews, reviewer names, helpfulness votes, and auto-detects sentiment tags.
                </span>
              </div>
              <input
                type="checkbox"
                checked={includeReviews}
                onChange={(e) => setIncludeReviews(e.target.checked)}
                className="w-4 h-4 rounded text-[#0052CC] cursor-pointer"
              />
            </div>
          </div>

          {/* Column 3: Server Quote Breakdown & Execution */}
          <div className="space-y-4">
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3 pb-2 border-b border-slate-100 flex items-center justify-between">
                <span>Credit Cost Quote</span>
                <Badge variant="neutral" size="sm">High Concurrency Engine</Badge>
              </h3>

              {quoteLoading ? (
                <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#0052CC]" />
                  <span>Calculating quote & targets...</span>
                </div>
              ) : quote ? (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Total Scrape Targets</span>
                    <span className="font-semibold text-slate-900">{effectiveTargets.length * selectedPincodes.length}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 text-[11px] pl-2">
                    <span>Selected Mode:</span>
                    <span className="font-semibold text-slate-700">
                      {targetMode === 'own' ? 'My Products Only' : 'Products + Competitors'}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500 text-[11px] pl-2">
                    <span>Amazon ({quote.marketplaceBreakdown.amazonCount} @ {includeReviews ? 10 : 5} cr)</span>
                    <span>{quote.marketplaceBreakdown.amazonCount * (includeReviews ? 10 : 5)} cr</span>
                  </div>
                  <div className="flex justify-between text-slate-500 text-[11px] pl-2">
                    <span>Flipkart ({quote.marketplaceBreakdown.flipkartCount} @ {includeReviews ? 2 : 1} cr)</span>
                    <span>{quote.marketplaceBreakdown.flipkartCount * (includeReviews ? 2 : 1)} cr</span>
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
                    {userRole === 'viewer' ? (
                      <div className="p-3 bg-slate-100 border border-slate-200 rounded text-slate-700 text-xs">
                        <strong>Reviewer Mode:</strong> You have read-only access. Only Admins and Editors can trigger scrape jobs and reserve credits.
                      </div>
                    ) : (
                      <button
                        onClick={handleStartJob}
                        disabled={jobStarting || quote.shortfallCredits > 0 || effectiveTargets.length === 0}
                        className="w-full py-2.5 bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-50 text-white font-bold rounded shadow-xs text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-400">
                  Select products to calculate quote.
                </div>
              )}
            </div>

            {/* 50-Concurrent Batch Notice */}
            <div className="p-3.5 bg-blue-50/60 border border-blue-200/80 rounded-lg text-[11px] text-blue-900 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#0052CC]" />
                <span>50-Worker High Concurrency</span>
              </div>
              <p className="text-blue-800/80">
                Jobs run with up to 50 concurrent requests simultaneously, scraping large catalogs and competitor ASINs in seconds.
              </p>
            </div>

            {/* Zero Charge Guarantee */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600 space-y-1.5">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Zero Charge on Failed Targets</span>
              </div>
              <p>
                Credits are reserved atomically. If any marketplace listing fails to respond or is unavailable, reserved credits are immediately released back to your wallet.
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
