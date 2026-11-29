'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
} from 'lucide-react';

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
}: {
  theme?: 'light' | 'dark';
  className?: string;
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
        'Trace your historical price changes alongside mapped competitor brands like Coirfit, Wakeup India, and Centuary. Detect who triggered price cuts, compare discount depth off MRP, and audit historical deltas in real-time.',
      href: '/dashboard/intelligence',
      ctaText: 'Open SKU Intelligence View',
      metrics: [
        { label: 'Current Price', value: '₹11,037', delta: '₹6,605 Under Avg', positive: true },
        { label: 'Discount MRP', value: '48% Off', delta: '+27% Deeper', positive: true },
        { label: 'Coirfit Gap', value: '+₹40,945', delta: 'Comp is higher', positive: true },
      ],
      previewComponent: (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">[Ortho SpineX Grey]</span>
              <span className="text-[10px] font-mono text-slate-500">B0FF4R79R7</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-[#0052CC] bg-blue-50 px-2 py-0.5 rounded font-bold border border-blue-200">
              <TrendingUp className="w-3 h-3" />
              <span>Coirfit: ₹51,982 vs Ours: ₹11,037</span>
            </div>
          </div>
          <div className="h-28 w-full bg-slate-50/80 rounded border border-slate-100 p-2 relative flex flex-col justify-between">
            <div className="text-[9px] text-slate-400 font-mono flex justify-between">
              <span>₹60,000</span>
              <span className="text-orange-600 font-bold">--- Coirfit (₹51,982)</span>
              <span className="text-blue-700 font-bold">━━ Our Product (₹11,037)</span>
            </div>
            <svg className="w-full h-16 overflow-visible" preserveAspectRatio="none" viewBox="0 0 400 60">
              {/* Coirfit dashed orange */}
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
            <div className="flex justify-between text-[8px] font-mono text-slate-400 border-t border-slate-200 pt-1">
              <span>30 Oct</span>
              <span>12 Nov</span>
              <span>18 Nov</span>
              <span>25 Nov</span>
              <span>29 Nov</span>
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
        'Compare your catalog prices against mapped competitor ASINs and FSNs across Indian fulfillment hubs (Bengaluru 560001, Mumbai 400001, Delhi 110001). Detect seller undercutting before it hurts BuyBox share.',
      href: '/dashboard/matrix',
      ctaText: 'Open Live Price Matrix',
      metrics: [
        { label: 'Our Price', value: '₹11,037', delta: '₹6,605 Cheaper', positive: true },
        { label: 'Comp Avg', value: '₹17,642', delta: '+21% MRP' },
        { label: 'BuyBox Status', value: '94% Won', delta: 'Active Lead', positive: true },
      ],
      previewComponent: (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">[Ortho SpineX]</span>
              <span className="text-[10px] font-mono text-slate-500">B0FF4R79R7</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
              <CheckCircle2 className="w-3 h-3" />
              <span>BuyBox Won (Appario Retail)</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 bg-slate-50 rounded border border-slate-100">
              <span className="text-[9px] text-slate-400 block font-semibold">Bengaluru (560001)</span>
              <span className="font-bold text-slate-900 text-sm">₹11,037</span>
              <span className="text-[9px] text-emerald-600 block font-bold">-37% vs Comp</span>
            </div>
            <div className="p-2 bg-slate-50 rounded border border-slate-100">
              <span className="text-[9px] text-slate-400 block font-semibold">Mumbai (400001)</span>
              <span className="font-bold text-slate-900 text-sm">₹11,299</span>
              <span className="text-[9px] text-emerald-600 block font-bold">-35% vs Comp</span>
            </div>
            <div className="p-2 bg-slate-50 rounded border border-slate-100">
              <span className="text-[9px] text-slate-400 block font-semibold">Delhi (110001)</span>
              <span className="font-bold text-slate-900 text-sm">₹11,037</span>
              <span className="text-[9px] text-emerald-600 block font-bold">-38% vs Comp</span>
            </div>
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
        'Track customer sentiment over time. Compare 5-star ratios against competitor listings, detect defect spikes (heating, stitching tears), and turn competitor review weaknesses into advertising bullet points.',
      href: '/dashboard/matrix?tab=sku',
      ctaText: 'Inspect SKU Intelligence',
      metrics: [
        { label: 'Customer Rating', value: '4.4 ★', delta: '+0.3★ Lead', positive: true },
        { label: '5★ Sentiment', value: '59%', delta: 'Healthy' },
        { label: 'Critical Risk', value: '23%', delta: '-9% vs Comp', positive: true },
      ],
      previewComponent: (
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-800">5-Star Distribution vs Competitor</span>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="text-[#0052CC] font-bold">● Ours (59%)</span>
              <span className="text-amber-500 font-bold">● Centuary (62%)</span>
            </div>
          </div>
          {[
            { star: 5, ours: 59, comp: 62 },
            { star: 4, ours: 15, comp: 17 },
            { star: 1, ours: 21, comp: 11 },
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
            <span>AI Defect Signal: Competitor has 14% summer overheating complaints. Highlight mesh airflow.</span>
          </div>
        </div>
      ),
    },
    {
      id: 'scraper',
      badge: '50-Worker High Concurrency',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      title: 'MarketPulse 50x High-Speed Batch Crawler',
      subtitle: 'Granular Attribute Controls & Live Telemetry',
      description:
        'Crawl up to 50 Amazon ASINs and Flipkart FSNs simultaneously in seconds. Select exact data attributes (Pricing, BuyBox, Seller Name, Customer Reviews, Warranty) and only pay for what you need.',
      href: '/dashboard/fetch',
      ctaText: 'Configure Scrape Job',
      metrics: [
        { label: 'Batch Speed', value: '50 req/sec', delta: 'Ultra High' },
        { label: 'Amazon Cost', value: '5 cr', delta: '₹1.95/target' },
        { label: 'Flipkart Cost', value: '1 cr', delta: '₹0.39/target', positive: true },
      ],
      previewComponent: (
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 text-[11px]">
            <span className="font-semibold text-slate-700">Live Worker Pipeline: 50 Workers Active</span>
            <span className="text-[10px] font-mono text-emerald-600 font-bold">100% SUCCESS RATE</span>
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
          <div className="flex flex-wrap gap-1.5 text-[9px] font-semibold text-slate-600">
            <span className="px-1.5 py-0.5 bg-slate-100 rounded">✓ Pricing & MRP</span>
            <span className="px-1.5 py-0.5 bg-slate-100 rounded">✓ BuyBox Seller</span>
            <span className="px-1.5 py-0.5 bg-slate-100 rounded">✓ Reviews & Sentiment</span>
            <span className="px-1.5 py-0.5 bg-slate-100 rounded">✓ Warranty Tag</span>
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
        { label: 'Active Alerts', value: '3 Pending', delta: 'Requires Review' },
        { label: 'Margin Headroom', value: '+₹500', delta: 'Safe to Increase', positive: true },
        { label: 'Safeguard', value: '100% Manual', delta: 'Zero accidental cuts', positive: true },
      ],
      previewComponent: (
        <div className="space-y-2 text-xs">
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-rose-900 text-[11px] flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-rose-600" /> Undercut Alert: Wakefit
              </span>
              <span className="text-[9px] font-mono font-bold text-rose-700">-₹400 below floor</span>
            </div>
            <p className="text-[10px] text-rose-800">
              Competitor lowered price to ₹10,499. Recommended action: Match at ₹10,490 to retain BuyBox rank.
            </p>
          </div>
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-900 text-[11px] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Margin Upside Opportunity
              </span>
              <span className="text-[9px] font-mono font-bold text-emerald-700">+₹500 Headroom</span>
            </div>
            <p className="text-[10px] text-emerald-800">
              Centuary is priced at ₹17,642. You can safely increase price to ₹11,537 without conversion impact.
            </p>
          </div>
        </div>
      ),
    },
  ];

  // Auto-advance timer (every 4.5 seconds)
  useEffect(() => {
    if (isPaused) return;

    const interval = 50; // ms
    const totalDuration = 4500; // ms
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

  const activeSlide = slides[activeIdx];

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`rounded-2xl border transition-all duration-300 ${
        theme === 'dark'
          ? 'bg-slate-900/90 border-slate-800 text-white'
          : 'bg-white border-slate-200 shadow-md text-slate-900'
      } ${className}`}
    >
      {/* Top Carousel Navigation Tabs */}
      <div className="border-b border-slate-100 p-2 sm:p-3 flex items-center justify-between overflow-x-auto gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none py-1">
          {slides.map((s, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={s.id}
                onClick={() => handleSelectSlide(idx)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'bg-slate-100/70 hover:bg-slate-200/80 text-slate-600'
                }`}
              >
                <span>{s.badge}</span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        {/* Carousel Prev/Next & Pause Indicator */}
        <div className="flex items-center gap-1 text-slate-400 shrink-0">
          <button
            onClick={handlePrev}
            className="p-1 rounded hover:bg-slate-100 hover:text-slate-700 transition-colors"
            title="Previous Feature"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={handleNext}
            className="p-1 rounded hover:bg-slate-100 hover:text-slate-700 transition-colors"
            title="Next Feature"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Auto-Rotating Dynamic Progress Bar */}
      <div className="w-full h-1 bg-slate-100 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#0052CC] via-[#00C7E6] to-[#0052CC] transition-all duration-75 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Active Feature Slide Presentation */}
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Information Column (7 Cols) */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${activeSlide.badgeColor}`}
            >
              {activeSlide.badge}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              Live Interactive Feature {activeIdx + 1} of {slides.length}
            </span>
          </div>

          <div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-snug">
              {activeSlide.title}
            </h3>
            <div className="text-xs font-semibold text-[#0052CC] mt-0.5">
              {activeSlide.subtitle}
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
            {activeSlide.description}
          </p>

          {/* Quick Benchmark Stats */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
            {activeSlide.metrics.map((m, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 font-semibold block uppercase tracking-wider">
                  {m.label}
                </span>
                <span className="text-sm font-black text-slate-900 block mt-0.5">
                  {m.value}
                </span>
                {m.delta && (
                  <span
                    className={`text-[10px] font-bold block ${
                      m.positive ? 'text-emerald-600' : 'text-slate-500'
                    }`}
                  >
                    {m.delta}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* CTA Button */}
          <div className="pt-2">
            <Link
              href={activeSlide.href}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <span>{activeSlide.ctaText}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Interactive Preview Card Column (5 Cols) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-50 to-blue-50/40 p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/70 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              Live Platform Mockup
            </span>
            <span>Real Data View</span>
          </div>

          {/* Slide Preview Widget */}
          {activeSlide.previewComponent}
        </div>
      </div>
    </div>
  );
}
