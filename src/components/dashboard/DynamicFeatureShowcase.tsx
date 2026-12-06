'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Tooltip } from '@/components/ui';
import {
  TrendingUp,
  Sparkles,
  Zap,
  Clock,
  Layers,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Play,
  ChevronLeft,
  ChevronRight,
  Star,
  MapPin,
  Pause,
} from '@/components/ui/icons';

interface FeatureSlide {
  id: string;
  badge: string;
  badgeColor: string;
  title: string;
  subtitle: string;
  description: string;
  href: string;
  ctaText: string;
  metrics: { label: string; value: string; delta?: string; positive?: boolean }[];
  previewComponent: React.ReactNode;
}

export function DynamicFeatureShowcase({
  theme = 'light',
  className = '',
  centerTabs = false,
}: {
  theme?: 'light' | 'dark';
  className?: string;
  centerTabs?: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);

  const slides: FeatureSlide[] = [
    {
      id: 'sku_pricing',
      badge: 'SKU Pricing History',
      badgeColor: 'bg-blue-100 text-[#0052CC] border-blue-200',
      title: 'Single-SKU Price Trajectory & Competitor Deltas',
      subtitle: 'Dynamic Pricing Curves & Benchmark Analytics',
      description:
        'Trace price history for mapped phone SKUs — iPhone 16, Galaxy S24, OnePlus 13, and Pixel 9. See who cut price, how deep the discount is off MRP, and the gap versus your listing.',
      href: '/dashboard/intelligence',
      ctaText: 'Open SKU Intelligence View',
      metrics: [
        { label: 'Current Price', value: '₹54,999', delta: '₹16,634 Under Avg', positive: true },
        { label: 'Discount MRP', value: '18% Off', delta: 'Vs ₹66,999 MRP', positive: true },
        { label: 'iPhone Gap', value: '+₹24,901', delta: 'Comp is higher', positive: true },
      ],
      previewComponent: (
        <div className="grid gap-3 text-xs">
          <div className="grid gap-1.5 pb-2 border-b border-slate-200/60">
            <div className="grid grid-cols-[auto_auto] items-center gap-2 justify-start">
              <span className="font-bold text-slate-900">[Galaxy S24 256GB]</span>
              <span className="text-[10px] font-mono text-slate-500">B0CS5XW6TN</span>
            </div>
            <div className="grid grid-cols-[auto_auto] items-center justify-start gap-1.5 text-[10px] text-[#0052CC] bg-blue-50 px-2 py-0.5 rounded font-bold border border-blue-200 w-fit">
              <TrendingUp className="w-3 h-3" />
              <span>iPhone 16: ₹79,900 vs Ours: ₹54,999</span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
            {[
              { brand: 'iPhone 16', sku: 'B0DGJH8J6X', price: '₹79,900' },
              { brand: 'Galaxy S24', sku: 'B0CS5XW6TN', price: '₹54,999' },
              { brand: 'OnePlus 13', sku: 'B0DQ8Y7K2P', price: '₹64,999' },
              { brand: 'Pixel 9', sku: 'B0D7V5C3N8', price: '₹69,999' },
            ].map((row) => (
              <div key={row.sku} className="rounded border border-slate-100 bg-slate-50 px-2 py-1.5">
                <span className="block font-semibold text-slate-800">{row.brand}</span>
                <span className="block font-mono text-slate-500">{row.sku}</span>
                <span className="block font-bold text-slate-900">{row.price}</span>
              </div>
            ))}
          </div>
          <div className="h-28 w-full bg-slate-50/80 rounded border border-slate-100 p-2 grid content-between">
            <div className="text-[9px] text-slate-400 font-mono grid grid-cols-3">
              <span>₹85,000</span>
              <span className="text-orange-600 font-bold text-center">--- iPhone 16 (₹79,900)</span>
              <span className="text-blue-700 font-bold text-right">━━ Galaxy S24 (₹54,999)</span>
            </div>
            <svg className="w-full h-16 overflow-visible" preserveAspectRatio="none" viewBox="0 0 400 60">
              {/* Competitor dashed orange */}
              <path d="M 50 15 L 200 15 L 380 15" fill="none" stroke="#F97316" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx="50" cy="15" r="3" fill="#F97316" />
              <circle cx="200" cy="15" r="3" fill="#F97316" />
              <circle cx="380" cy="15" r="3" fill="#F97316" />
              {/* Our product solid blue */}
              <path d="M 180 50 L 260 50 L 330 38 L 380 38" fill="none" stroke="#0052CC" strokeWidth="2.5" />
              <circle cx="180" cy="50" r="3" fill="#0052CC" />
              <circle cx="260" cy="50" r="3" fill="#0052CC" />
              <circle cx="330" cy="38" r="3" fill="#0052CC" />
              <circle cx="380" cy="38" r="3" fill="#0052CC" />
            </svg>
            <div className="grid grid-cols-5 text-[8px] font-mono text-slate-400 border-t border-slate-200 pt-1">
              <span>30 Oct</span>
              <span className="text-center">12 Nov</span>
              <span className="text-center">18 Nov</span>
              <span className="text-center">25 Nov</span>
              <span className="text-right">29 Nov</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'matrix',
      badge: 'Price & BuyBox Matrix',
      badgeColor: 'bg-blue-100 text-[#0052CC] border-blue-200',
      title: 'Cross-Pincode Competitor Pricing Matrix',
      subtitle: 'Regional Price Discrimination & Seller Defense',
      description:
        'Compare Galaxy S24 (B0CS5XW6TN) with iPhone 16, OnePlus 13, and Pixel 9 across Bengaluru 560001, Mumbai 400001, and Delhi 110001. Catch undercuts before they take the BuyBox.',
      href: '/dashboard/matrix',
      ctaText: 'Open Live Price Matrix',
      metrics: [
        { label: 'Our Price', value: '₹54,999', delta: '₹16,634 Cheaper', positive: true },
        { label: 'Comp Avg', value: '₹71,633', delta: 'iPhone · OnePlus · Pixel' },
        { label: 'BuyBox Status', value: '94% Won', delta: 'Active Lead', positive: true },
      ],
      previewComponent: (
        <div className="grid gap-3 text-xs">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pb-2 border-b border-slate-200/60">
            <div className="grid grid-cols-[auto_auto] items-center gap-2 justify-start">
              <span className="font-bold text-slate-900">[Galaxy S24]</span>
              <span className="text-[10px] font-mono text-slate-500">B0CS5XW6TN</span>
            </div>
            <div className="grid grid-cols-[auto_auto] items-center gap-1.5 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
              <CheckCircle2 className="w-3 h-3" />
              <span>BuyBox Won (Samsung Official)</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { city: 'Bengaluru (560001)', price: '₹54,999', delta: '-31% vs iPhone' },
              { city: 'Mumbai (400001)', price: '₹55,499', delta: '-31% vs iPhone' },
              { city: 'Delhi (110001)', price: '₹54,999', delta: '-31% vs iPhone' },
            ].map((cell) => (
              <div key={cell.city} className="p-2 bg-slate-50 rounded border border-slate-100">
                <span className="text-[9px] text-slate-400 block font-semibold">{cell.city}</span>
                <span className="font-bold text-slate-900 text-sm">{cell.price}</span>
                <span className="text-[9px] text-emerald-600 block font-bold">{cell.delta}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] text-slate-600">
            <span className="font-mono">iPhone 16 · B0DGJH8J6X</span>
            <span className="font-mono text-center">OnePlus 13 · B0DQ8Y7K2P</span>
            <span className="font-mono text-right">Pixel 9 · B0D7V5C3N8</span>
          </div>
        </div>
      ),
    },
    {
      id: 'sentiment',
      badge: 'Sentiment & Defect Radar',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      title: 'Customer Rating & Critical Defect Mining',
      subtitle: 'Comparative 5★ to 1★ Distribution & CSAT Analysis',
      description:
        'Compare 5-star mix for Galaxy S24 against iPhone 16 and Pixel 9. Spot defect spikes such as battery heat, and turn them into listing bullets.',
      href: '/dashboard/matrix?tab=sku',
      ctaText: 'Inspect SKU Intelligence',
      metrics: [
        { label: 'Customer Rating', value: '4.6 ★', delta: '+0.1★ vs iPhone', positive: true },
        { label: '5★ Sentiment', value: '72%', delta: 'Healthy' },
        { label: 'Critical Risk', value: '6%', delta: '-5% vs iPhone', positive: true },
      ],
      previewComponent: (
        <div className="space-y-2.5 text-xs">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center text-[11px]">
            <span className="font-bold text-slate-800">Galaxy S24 vs iPhone 16</span>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <span className="text-[#0052CC] font-bold">● Galaxy (72%)</span>
              <span className="text-amber-500 font-bold">● iPhone (68%)</span>
            </div>
          </div>
          {[
            { star: 5, ours: 72, comp: 68 },
            { star: 4, ours: 18, comp: 16 },
            { star: 1, ours: 4, comp: 9 },
          ].map((s) => (
            <div key={s.star} className="flex items-center gap-2 text-[11px]">
              <span className="font-mono font-bold w-6">{s.star}★</span>
              <div className="flex-1 space-y-0.5">
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#0052CC] rounded-full" style={{ width: `${s.ours}%` }} />
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full" style={{ width: `${s.comp}%` }} />
                </div>
              </div>
              <span className="text-[10px] font-mono text-slate-500 w-16 text-right">
                {s.ours}% vs {s.comp}%
              </span>
            </div>
          ))}
          <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[10px] text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>AI Defect Signal: iPhone 16 shows 11% battery-heat complaints. Highlight vapor-chamber cooling.</span>
          </div>
        </div>
      ),
    },
    {
      id: 'scraper',
      badge: '50-Worker High Concurrency',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      title: 'High-Concurrency Batch Scrape Engine',
      subtitle: 'Granular Attribute Controls & Live Telemetry',
      description:
        'Scrape dozens of Amazon ASINs and Flipkart FSNs concurrently with retries and atomic credit settlement. Select exact data attributes (Pricing, BuyBox, Seller Name, Customer Reviews, Warranty) and only pay when targets resolve.',
      href: '/dashboard/fetch',
      ctaText: 'Configure Scrape Job',
      metrics: [
        { label: 'Core Amazon', value: '5 cr', delta: '10 cr w/ reviews' },
        { label: 'Core Flipkart', value: '1 cr', delta: '2 cr w/ reviews', positive: true },
        { label: 'Failed Targets', value: '0 cr', delta: 'Auto-released', positive: true },
      ],
      previewComponent: (
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 text-[11px]">
            <span className="font-semibold text-slate-700">Live Worker Pipeline: Bounded Concurrency</span>
            <span className="text-[10px] font-mono text-emerald-600 font-bold">ATOMIC SETTLEMENT</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 bg-blue-50/70 border border-blue-200 rounded">
              <span className="font-bold text-[#0052CC] block">Amazon India</span>
              <span className="text-slate-600 text-[10px]">JSON extraction: ASIN, BuyBox, Prime, 5★ Star Ratios</span>
            </div>
            <div className="p-2 bg-sky-50/70 border border-sky-200 rounded">
              <span className="font-bold text-sky-800 block">Flipkart FSN</span>
              <span className="text-slate-600 text-[10px]">HTML & JSON-LD: Special Offers, FSP Pincode Delivery</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[9px] font-semibold text-slate-600">
            <span className="px-1.5 py-0.5 bg-slate-100 rounded">✓ iPhone 16 · B0DGJH8J6X</span>
            <span className="px-1.5 py-0.5 bg-slate-100 rounded">✓ Galaxy S24 · B0CS5XW6TN</span>
            <span className="px-1.5 py-0.5 bg-slate-100 rounded">✓ OnePlus 13 · B0DQ8Y7K2P</span>
            <span className="px-1.5 py-0.5 bg-slate-100 rounded">✓ Pixel 9 · B0D7V5C3N8</span>
          </div>
        </div>
      ),
    },
    {
      id: 'actions',
      badge: 'Repricing & Action Center',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      title: 'Automated Repricing Moves & Margin Defense',
      subtitle: 'Human-in-the-Loop Safe Execution',
      description:
        'Never get blindsided by midnight competitor flash sales. MarketPulse AI monitors price undercuts and suggests calibrated price updates to protect BuyBox margins without destructive price wars.',
      href: '/dashboard/actions',
      ctaText: 'View Repricing Recommendations',
      metrics: [
        { label: 'Active Alerts', value: '2 Pending', delta: 'Requires Review' },
        { label: 'Margin Headroom', value: '+₹1,500', delta: 'Safe to Increase', positive: true },
        { label: 'Safeguard', value: '100% Manual', delta: 'Zero accidental cuts', positive: true },
      ],
      previewComponent: (
        <div className="space-y-2 text-xs">
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-rose-900 text-[11px] flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-rose-600" /> Undercut Alert: OnePlus 13
              </span>
              <span className="text-[9px] font-mono font-bold text-rose-700">B0DQ8Y7K2P</span>
            </div>
            <p className="text-[10px] text-rose-800">
              OnePlus 13 dropped to ₹62,999. Recommended action: match Galaxy S24 at ₹62,990 to keep the BuyBox.
            </p>
          </div>
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-900 text-[11px] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Margin Upside Opportunity
              </span>
              <span className="text-[9px] font-mono font-bold text-emerald-700">+₹1,500 Headroom</span>
            </div>
            <p className="text-[10px] text-emerald-800">
              iPhone 16 (B0DGJH8J6X) is ₹79,900. Galaxy S24 can move to ₹56,499 without losing the price gap.
            </p>
          </div>
        </div>
      ),
    },
  ];

  // Auto-advance timer (every 5 seconds)
  useEffect(() => {
    if (isPaused) return;

    const interval = 50; // ms
    const totalDuration = 5000; // ms
    const increment = (interval / totalDuration) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setActiveIdx((curr) => (curr + 1) % slides.length);
          return 0;
        }
        return prev + increment;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const handleSelectSlide = (idx: number) => {
    setActiveIdx(idx);
    setProgress(0);
  };
  

  const handleNext = () => {
    setActiveIdx((curr) => (curr + 1) % slides.length);
    setProgress(0);
  };

  const handlePrev = () => {
    setActiveIdx((curr) => (curr - 1 + slides.length) % slides.length);
    setProgress(0);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Product features"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`rounded-[var(--mp-radius-lg)] border transition-colors ${
        theme === 'dark'
          ? 'bg-slate-900/90 border-slate-800 text-white'
          : 'bg-white border-[var(--mp-border)] text-[var(--mp-ink)]'
      } ${className}`}
    >
      <div
        className={`border-b border-[var(--mp-border-subtle)] p-2 sm:p-2.5 gap-2 ${
          centerTabs
            ? 'grid grid-cols-[4.5rem_minmax(0,1fr)_4.5rem] items-center'
            : 'flex items-center justify-between overflow-x-auto'
        }`}
      >
        {centerTabs ? <div aria-hidden="true" /> : null}
        <div
          className={`flex items-center gap-1.5 py-0.5 ${
            centerTabs ? 'flex-wrap justify-center' : 'overflow-x-auto scrollbar-none'
          }`}
        >
          {slides.map((s, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={s.id}
                onClick={() => handleSelectSlide(idx)}
                className={`px-2.5 py-1.5 rounded-[var(--mp-radius)] text-[12px] font-semibold transition-colors flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'bg-[var(--mp-brand)] text-white'
                    : 'bg-[var(--mp-bg)] hover:bg-[var(--mp-border-subtle)] text-[var(--mp-ink-muted)]'
                }`}
              >
                <span>{s.badge}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-0.5 text-[var(--mp-ink-subtle)] shrink-0">
          <Tooltip content="Previous feature">
          <button
            onClick={handlePrev}
            className="p-1 rounded-[var(--mp-radius)] hover:bg-[var(--mp-border-subtle)] hover:text-[var(--mp-ink)] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          </Tooltip>
          <Tooltip content="Next feature">
          <button
            onClick={handleNext}
            className="p-1 rounded-[var(--mp-radius)] hover:bg-[var(--mp-border-subtle)] hover:text-[var(--mp-ink)] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          </Tooltip>
        </div>
      </div>

      <div className="w-full h-0.5 bg-[var(--mp-border-subtle)] overflow-hidden">
        <div
          className="h-full bg-[var(--mp-brand)] transition-all duration-75 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="overflow-hidden" aria-live="polite">
        <div
          className="grid grid-flow-col auto-cols-[100%] transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIdx * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div key={slide.id} className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start content-start" aria-hidden={idx !== activeIdx}>
              <div className="lg:col-span-7 grid gap-3 content-start">
                <div className="grid grid-cols-[auto_auto] items-center justify-start gap-2">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[var(--mp-radius)] bg-[var(--mp-brand-soft)] text-[var(--mp-brand)] border border-[var(--mp-brand-soft-border)]">
                    {slide.badge}
                  </span>
                  <span className="text-[11px] text-[var(--mp-ink-subtle)]">
                    {idx + 1} / {slides.length}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-[var(--mp-ink)] tracking-tight leading-snug">
                    {slide.title}
                  </h3>
                  <p className="text-[12px] font-medium text-[var(--mp-brand)] mt-0.5">
                    {slide.subtitle}
                  </p>
                </div>

                <p className="text-[13px] text-[var(--mp-ink-muted)] leading-relaxed max-w-xl">
                  {slide.description}
                </p>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  {slide.metrics.map((m) => (
                    <div key={m.label} className="p-2.5 rounded-[var(--mp-radius)] bg-[var(--mp-bg)] border border-[var(--mp-border-subtle)]">
                      <span className="text-[11px] text-[var(--mp-ink-subtle)] font-medium block">
                        {m.label}
                      </span>
                      <span className="text-[13px] font-semibold text-[var(--mp-ink)] block mt-0.5 tabular-nums">
                        {m.value}
                      </span>
                      {m.delta && (
                        <span
                          className={`text-[11px] font-medium block ${
                            m.positive ? 'text-emerald-600' : 'text-[var(--mp-ink-subtle)]'
                          }`}
                        >
                          {m.delta}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="pt-1">
                  <Link href={slide.href} className="mp-btn-primary text-[12px]" tabIndex={idx === activeIdx ? 0 : -1}>
                    <span>{slide.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 bg-[var(--mp-bg)] p-4 rounded-[var(--mp-radius-lg)] border border-[var(--mp-border)]">
                <div className="grid grid-cols-2 items-center pb-2 mb-2 border-b border-[var(--mp-border-subtle)] text-[11px] font-medium text-[var(--mp-ink-subtle)]">
                  <span className="text-[var(--mp-ink-muted)]">Preview</span>
                  <span className="text-right">{isPaused ? 'Paused' : 'Moves every 5s'}</span>
                </div>
                {slide.previewComponent}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
