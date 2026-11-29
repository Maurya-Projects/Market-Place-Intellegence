'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import {
  TrendingUp,
  ShieldCheck,
  Coins,
  CheckCircle2,
  ArrowRight,
  Zap,
  MapPin,
  Layers,
  Clock,
  Sparkles,
  Download,
  Star,
  MessageSquare,
  BarChart3,
  Calendar,
  RefreshCw,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  Sliders,
  Check,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { DynamicFeatureShowcase } from '@/components/dashboard/DynamicFeatureShowcase';

export default function LandingPage() {
  // Snapshot preview tabs
  const [activeTab, setActiveTab] = useState<'matrix' | 'reviews' | 'schedule'>('matrix');

  // Interactive Calculator State
  const [amazonCount, setAmazonCount] = useState<number>(20);
  const [flipkartCount, setFlipkartCount] = useState<number>(10);
  const [pincodeCount, setPincodeCount] = useState<number>(1);
  const [frequency, setFrequency] = useState<'once' | 'weekly' | 'daily' | 'twice_daily'>('daily');
  const [includeReviews, setIncludeReviews] = useState<boolean>(false);

  // Frequency multiplier (runs per month)
  const frequencyRuns = {
    once: 1,
    weekly: 4,
    daily: 30,
    twice_daily: 60,
  }[frequency];

  // Base credits per check: Amazon = 5cr, Flipkart = 1cr.
  // If reviews enabled: 2x rate / +2 credits review fee.
  const amazonUnitRate = includeReviews ? 7 : 5;
  const flipkartUnitRate = includeReviews ? 3 : 1;

  const creditsPerRun = (amazonCount * amazonUnitRate + flipkartCount * flipkartUnitRate) * pincodeCount;
  const totalMonthlyCredits = creditsPerRun * frequencyRuns;

  // Recommended Pack calculation
  const getRecommendedPack = (credits: number) => {
    if (credits <= 250) return { name: 'Starter Pack', price: '₹99', credits: 250, badge: 'Budget Friendly' };
    if (credits <= 1000) return { name: 'Growth Pack', price: '₹299', credits: 1000, badge: 'Recommended' };
    if (credits <= 3000) return { name: 'Pro Pack', price: '₹699', credits: 3000, badge: 'Best Value' };
    if (credits <= 8000) return { name: 'Business Pack', price: '₹1,499', credits: 8000, badge: 'High Volume' };
    return { name: 'Scale Pack', price: '₹3,999', credits: 25000, badge: 'Enterprise' };
  };

  const recommendedPack = getRecommendedPack(totalMonthlyCredits);

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-slate-800 flex flex-col font-sans selection:bg-[#DEEBFF] selection:text-[#0052CC]">
      {/* Top Announcement Bar */}
      <div className="bg-[#0747A6] text-white text-[11px] py-1.5 px-4 text-center font-medium flex items-center justify-center gap-2">
        <span className="bg-[#0052CC] text-white text-[9px] uppercase font-bold px-1.5 py-0.5 rounded">NEW</span>
        <span>Instant UPI & QR Top-ups: Start monitoring 50 ASINs for just ₹99 with 1-click CSV export!</span>
        <a href="#pricing" className="underline font-bold hover:text-blue-100 ml-1">
          View Packs &rarr;
        </a>
      </div>

      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-40">
        <BrandLogo size="md" href="/" />

        <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-slate-600">
          <a href="#preview" className="hover:text-slate-900 transition-colors">Platform Tour</a>
          <a href="#features" className="hover:text-slate-900 transition-colors">Features</a>
          <a href="#two-plans" className="hover:text-slate-900 transition-colors">Core vs 2x Reviews</a>
          <a href="#calculator" className="hover:text-slate-900 transition-colors">Cost Calculator</a>
          <a href="#pricing" className="hover:text-slate-900 transition-colors">Pricing (₹99+)</a>
          <a href="#comparison" className="hover:text-slate-900 transition-colors">Why MarketPulse</a>
          <Link href="/contact" className="hover:text-[#0052CC] transition-colors font-bold">Contact Us</Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded transition-colors"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="text-xs font-semibold text-white bg-[#0052CC] hover:bg-[#0747A6] px-4 py-2 rounded shadow-xs transition-colors"
          >
            Start Free (50 Credits) &rarr;
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-16 pb-12 px-6 max-w-6xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DEEBFF] text-[#0052CC] text-xs font-bold border border-[#B3D4FF]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>The Competitor Intelligence & Action Engine for Amazon India & Flipkart</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
          Track Competitor Prices, BuyBox Shifts & Review Sentiments in Real Time
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Monitor marketplace prices, regional pincode delivery SLAs, stockouts, and customer reviews.
          Top up starting at just <strong className="text-slate-900 font-bold">₹99 for 50 ASINs</strong> via UPI,
          schedule automated audits, and export instant CSV reports.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/signup"
            className="w-full sm:w-auto px-6 py-3.5 bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <span>Create Workspace & Claim 50 Free Credits</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#preview"
            className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-lg border border-slate-300 shadow-2xs transition-all flex items-center justify-center gap-1.5"
          >
            <span>Explore Platform Snapshot</span>
          </a>
        </div>

        {/* Value Pills */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>₹99 Starter Top-up (No Lock-in)</span>
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Zero Charge on Failed Fetches</span>
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Hyperlocal Indian Pincode Tracking</span>
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Instant UPI, Cards & NetBanking</span>
          </span>
        </div>
      </section>

      {/* PLATFORM SNAPSHOT TOUR (Interactive Dynamic Feature Carousel) */}
      <section id="preview" className="py-12 px-6 max-w-6xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold text-[#0052CC] uppercase tracking-wider">Live Platform Capabilities</div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            See Exactly What You Get Inside MarketPulse AI
          </h2>
          <p className="text-xs text-slate-500 max-w-xl mx-auto">
            A specialized B2B dashboard built to turn raw marketplace data into high-margin pricing decisions.
          </p>
        </div>

        {/* Dynamic Animated Auto-Advancing Feature Cards */}
        <DynamicFeatureShowcase theme="light" />
      </section>


      {/* TWO PLAN COMPARISON: Core vs 2x Customer Reviews */}
      <section id="two-plans" className="py-16 px-6 bg-white border-y border-slate-200">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold text-[#0052CC] uppercase tracking-wider">Transparent Data Architecture</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Pay Only for the Depth of Intelligence You Need
            </h2>
            <p className="text-xs text-slate-500 max-w-xl mx-auto">
              Choose standard product tracking or upgrade to 2x depth for full customer review mining with verified badges, reviewer names, and sentiment tags.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
            {/* Plan 1: Core Details */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900 text-lg">1. Core Product & Price Intel</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                    Standard 1x Rate
                  </span>
                </div>
                <p className="text-slate-600 text-[11px]">
                  Everything you need for pricing parity, stock monitoring, BuyBox tracking, and competitor price alerts.
                </p>

                <div className="pt-2 border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Real-time Selling Price, Strikethrough MRP & Discount %</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Availability Status (In Stock, Limited, Out of Stock)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>BuyBox Winning Merchant & Merchant Rating</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Delivery Speed, Guaranteed Date & Prime Status</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Overall Star Rating (e.g. 4.3★) & Total Review Count</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>1★ to 5★ Star Percentage Distribution</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Product Description, Key Specs & Manufacturer Warranty</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded text-center">
                <span className="text-slate-500 text-[11px]">Cost per Check: </span>
                <strong className="text-slate-900 font-bold">5 credits (Amazon)</strong> / <strong className="text-slate-900 font-bold">1 credit (Flipkart)</strong>
              </div>
            </div>

            {/* Plan 2: Deep Intel with Customer Reviews */}
            <div className="bg-white rounded-xl border-2 border-[#0052CC] p-6 shadow-md flex flex-col justify-between space-y-6 relative">
              <div className="absolute -top-3 right-6 bg-[#0052CC] text-white text-[10px] font-bold px-2.5 py-0.5 rounded uppercase">
                Deep Intelligence
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900 text-lg">2. Deep Intel + Customer Reviews</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                    2x Deep Intel
                  </span>
                </div>
                <p className="text-slate-600 text-[11px]">
                  Uncover real customer feedback, sentiment trends, product pain points, and defect signals across competitors.
                </p>

                <div className="pt-2 border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-slate-700 font-semibold">
                    <Check className="w-4 h-4 text-[#0052CC] shrink-0" />
                    <span>Includes ALL Core Attributes (Price, MRP, Buybox, Stock, Specs)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Verified Buyer Full Reviews (Headline + Complete Comment Text)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Reviewer Identity & Profile Name</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Exact Timestamp & Verified Purchase Status</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Automated Sentiment Classification (Positive / Neutral / Negative)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-medium">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Helpful Upvote Counts & Customer Uploaded Images</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[#DEEBFF]/30 border border-[#B3D4FF] rounded text-center">
                <span className="text-slate-600 text-[11px]">Cost per Check: </span>
                <strong className="text-[#0747A6] font-bold">7 credits (Amazon)</strong> / <strong className="text-[#0747A6] font-bold">3 credits (Flipkart)</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE FEATURES GRID */}
      <section id="features" className="py-20 px-6 max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold text-[#0052CC] uppercase tracking-wider">Engineered for Indian E-Commerce</span>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Everything Required to Dominate Amazon.in & Flipkart
          </h2>
          <p className="text-xs text-slate-500 max-w-xl mx-auto">
            Traditional US/EU tools don't understand Indian pincode logistics or Flipkart FSN catalogs. MarketPulse AI is built natively for India.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
          {/* Feature 1 */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3 hover:border-slate-300 transition-colors">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#0052CC] flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Real-Time Price & BuyBox Intelligence</h3>
            <p className="text-slate-600 leading-relaxed">
              Track live selling prices, strikethrough MRPs, and discount percentages. Detect instantly when a competitor undercuts your BuyBox price.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3 hover:border-slate-300 transition-colors">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Hyperlocal Indian Pincode Tracking</h3>
            <p className="text-slate-600 leading-relaxed">
              Logistics in India vary by region. Monitor regional pricing, fulfillment availability, and delivery dates across Bangalore, Delhi, Mumbai, and tier-2 hubs.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3 hover:border-slate-300 transition-colors">
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">2x Customer Review Sentiment Mining</h3>
            <p className="text-slate-600 leading-relaxed">
              Extract verified buyer reviews with full text, reviewer names, and timestamps. Uncover recurring defects in competitor products to position your brand.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3 hover:border-slate-300 transition-colors">
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Automated Recurring Job Schedules</h3>
            <p className="text-slate-600 leading-relaxed">
              Run audits automatically every 6 hours, daily, or weekly. Wake up to fresh marketplace data in your dashboard without touching a button.
            </p>
          </div>

          {/* Feature 5 */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3 hover:border-slate-300 transition-colors">
            <div className="w-9 h-9 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">1-Click Instant CSV & Excel Exports</h3>
            <p className="text-slate-600 leading-relaxed">
              Export clean, normalized datasets with all scraped attributes ready for Excel, Google Sheets, or your internal business intelligence tools.
            </p>
          </div>

          {/* Feature 6 */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3 hover:border-slate-300 transition-colors">
            <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Human-in-the-Loop Safe Repricing</h3>
            <p className="text-slate-600 leading-relaxed">
              MarketPulse AI suggests optimal repricing moves and stockout defenses, but never changes your marketplace prices without explicit human review.
            </p>
          </div>
        </div>
      </section>

      {/* INTERACTIVE MONTHLY SCHEDULING & BUDGET CALCULATOR */}
      <section id="calculator" className="py-16 px-6 bg-white border-y border-slate-200">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <div className="text-xs font-bold text-[#0052CC] uppercase tracking-wider">Predictable Budgeting</div>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Interactive Monthly Scheduling & Cost Calculator
            </h2>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              Tell us your catalog size, audit frequency, and data depth. We will calculate the exact credits needed and recommend the most cost-effective pack.
            </p>
          </div>

          <div className="bg-slate-50 p-6 sm:p-8 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Controls */}
            <div className="space-y-5 text-xs">
              {/* Amazon slider */}
              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1.5">
                  <span>Amazon India Products ({includeReviews ? '7 cr' : '5 cr'}/item)</span>
                  <span className="text-[#0052CC] font-bold">{amazonCount} ASINs</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={amazonCount}
                  onChange={(e) => setAmazonCount(parseInt(e.target.value))}
                  className="w-full accent-[#0052CC]"
                />
              </div>

              {/* Flipkart slider */}
              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1.5">
                  <span>Flipkart Products ({includeReviews ? '3 cr' : '1 cr'}/item)</span>
                  <span className="text-[#0052CC] font-bold">{flipkartCount} FSNs</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={flipkartCount}
                  onChange={(e) => setFlipkartCount(parseInt(e.target.value))}
                  className="w-full accent-[#0052CC]"
                />
              </div>

              {/* Pincode slider */}
              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1.5">
                  <span>Indian Delivery Pincodes</span>
                  <span className="text-[#0052CC] font-bold">{pincodeCount} {pincodeCount === 1 ? 'Pincode' : 'Pincodes'}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={pincodeCount}
                  onChange={(e) => setPincodeCount(parseInt(e.target.value))}
                  className="w-full accent-[#0052CC]"
                />
              </div>

              {/* Frequency selection */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Audit Schedule Frequency</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFrequency('once')}
                    className={`p-2 rounded border text-left transition-colors ${
                      frequency === 'once'
                        ? 'bg-white border-[#0052CC] text-[#0052CC] font-bold shadow-xs'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-white'
                    }`}
                  >
                    <div>One-Time</div>
                    <div className="text-[10px] text-slate-400 font-normal">Single run</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrequency('weekly')}
                    className={`p-2 rounded border text-left transition-colors ${
                      frequency === 'weekly'
                        ? 'bg-white border-[#0052CC] text-[#0052CC] font-bold shadow-xs'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-white'
                    }`}
                  >
                    <div>Weekly</div>
                    <div className="text-[10px] text-slate-400 font-normal">4 runs/mo</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrequency('daily')}
                    className={`p-2 rounded border text-left transition-colors ${
                      frequency === 'daily'
                        ? 'bg-white border-[#0052CC] text-[#0052CC] font-bold shadow-xs'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-white'
                    }`}
                  >
                    <div>Daily (Popular)</div>
                    <div className="text-[10px] text-slate-400 font-normal">30 runs/mo</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrequency('twice_daily')}
                    className={`p-2 rounded border text-left transition-colors ${
                      frequency === 'twice_daily'
                        ? 'bg-white border-[#0052CC] text-[#0052CC] font-bold shadow-xs'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-white'
                    }`}
                  >
                    <div>Every 12 Hours</div>
                    <div className="text-[10px] text-slate-400 font-normal">60 runs/mo</div>
                  </button>
                </div>
              </div>

              {/* Data depth toggle */}
              <div className="pt-1">
                <label className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  includeReviews
                    ? 'bg-purple-50/70 border-purple-300 text-purple-950'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}>
                  <input
                    type="checkbox"
                    checked={includeReviews}
                    onChange={(e) => setIncludeReviews(e.target.checked)}
                    className="mt-0.5 text-purple-600 rounded focus:ring-0"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold">Include 2x Customer Review Mining</span>
                      <span className="text-[9px] font-bold px-1.5 py-0.2 bg-purple-200 text-purple-800 rounded">
                        2x Depth
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Extracts verified customer reviews with sentiment tags (+2 credits per target item).
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Calculated Output Card */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center space-y-4">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Estimated Monthly Requirement
              </span>

              <div className="text-4xl font-extrabold text-[#0052CC]">
                {totalMonthlyCredits.toLocaleString()} <span className="text-base font-semibold text-slate-600">credits</span>
              </div>

              <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-2.5 rounded border border-slate-100">
                <div>Single Run: <strong>{creditsPerRun} credits</strong></div>
                <div>Frequency: <strong>{frequencyRuns} runs / month</strong></div>
                <div>Depth: <strong>{includeReviews ? 'Deep (With Reviews)' : 'Core (Price/Stock)'}</strong></div>
              </div>

              <div className="p-3.5 bg-[#DEEBFF]/40 border border-[#B3D4FF] rounded-lg text-xs space-y-1">
                <div className="text-[10px] uppercase font-bold text-[#0052CC]">Recommended Credit Pack</div>
                <div className="font-bold text-slate-900 text-sm">
                  {recommendedPack.name} ({recommendedPack.price})
                </div>
                <div className="text-[11px] text-[#0747A6]">
                  Provides <strong>{recommendedPack.credits.toLocaleString()} credits</strong>. Never expires.
                </div>
              </div>

              <Link
                href="/signup"
                className="w-full py-3 bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-xs rounded-lg shadow-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Get Started with {recommendedPack.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <div className="text-[10px] text-slate-400">
                0 credits charged on failed scrapes • Instant UPI & QR Checkout
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING PACKS SECTION (Starting at ₹99) */}
      <section id="pricing" className="py-20 px-6 max-w-6xl mx-auto space-y-10">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold text-[#0052CC] uppercase tracking-wider">Unbeatable Micro-Pricing</div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Transparent Prepaid Credit Packs
          </h2>
          <p className="text-xs text-slate-500 max-w-xl mx-auto">
            Zero subscription lock-in. Pay once, download your CSV data, and leave. Credits never expire.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          {/* Starter Top-up (₹99) */}
          <div className="bg-white p-5 rounded-xl border-2 border-emerald-500 shadow-sm flex flex-col justify-between space-y-4 relative">
            <div className="absolute -top-2.5 right-4 bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase">
              Instant Scrape
            </div>
            <div>
              <span className="font-bold text-slate-900 text-sm">Starter Top-up</span>
              <div className="text-3xl font-black text-slate-900 mt-1.5">₹99</div>
              <span className="text-[10px] text-slate-500 block mt-0.5">₹0.39 / credit</span>

              <div className="mt-3 pt-3 border-t border-slate-100 font-bold text-slate-800">
                250 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                Check <strong>50 Amazon ASINs</strong> or <strong>250 Flipkart FSNs</strong>. Pay via UPI & download CSV immediately.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-center rounded text-xs transition-colors shadow-2xs"
            >
              Get for ₹99
            </Link>
          </div>

          {/* Growth Pack (₹299) */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <span className="font-bold text-slate-900 text-sm">Growth Pack</span>
              <div className="text-3xl font-black text-slate-900 mt-1.5">₹299</div>
              <span className="text-[10px] text-slate-500 block mt-0.5">₹0.30 / credit</span>

              <div className="mt-3 pt-3 border-t border-slate-100 font-bold text-slate-800">
                1,000 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                Check <strong>200 Amazon ASINs</strong> or <strong>1,000 Flipkart FSNs</strong>. Great for weekly catalog audits.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center rounded text-xs transition-colors"
            >
              Get for ₹299
            </Link>
          </div>

          {/* Pro Pack (₹699) - BEST VALUE */}
          <div className="bg-white p-5 rounded-xl border-2 border-[#0052CC] shadow-md flex flex-col justify-between space-y-4 relative">
            <div className="absolute -top-2.5 right-4 bg-[#0052CC] text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase">
              Best Value
            </div>
            <div>
              <span className="font-bold text-slate-900 text-sm">Pro Pack</span>
              <div className="text-3xl font-black text-[#0052CC] mt-1.5">₹699</div>
              <span className="text-[10px] text-slate-500 block mt-0.5">₹0.23 / credit</span>

              <div className="mt-3 pt-3 border-t border-slate-100 font-bold text-slate-800">
                3,000 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                Check <strong>600 Amazon ASINs</strong> with automated daily scheduling across key pincodes.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-center rounded text-xs shadow-xs transition-colors"
            >
              Get Pro Pack
            </Link>
          </div>

          {/* Business Pack (₹1,499) */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <span className="font-bold text-slate-900 text-sm">Business Pack</span>
              <div className="text-3xl font-black text-slate-900 mt-1.5">₹1,499</div>
              <span className="text-[10px] text-slate-500 block mt-0.5">₹0.19 / credit</span>

              <div className="mt-3 pt-3 border-t border-slate-100 font-bold text-slate-800">
                8,000 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                Check <strong>1,600 Amazon ASINs</strong>. High-frequency tracking for multi-brand Indian sellers.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center rounded text-xs transition-colors"
            >
              Get for ₹1,499
            </Link>
          </div>

          {/* Scale Pack (₹3,999) */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <span className="font-bold text-slate-900 text-sm">Scale Pack</span>
              <div className="text-3xl font-black text-slate-900 mt-1.5">₹3,999</div>
              <span className="text-[10px] text-slate-500 block mt-0.5">₹0.16 / credit</span>

              <div className="mt-3 pt-3 border-t border-slate-100 font-bold text-slate-800">
                25,000 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                Agency and enterprise volume with 50-worker concurrency and deep customer review exports.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center rounded text-xs transition-colors"
            >
              Get for ₹3,999
            </Link>
          </div>
        </div>
      </section>

      {/* COMPETITOR COMPARISON TABLE */}
      <section id="comparison" className="py-16 px-6 bg-slate-100/70 border-t border-slate-200 text-xs">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold text-[#0052CC] uppercase tracking-wider">Unmatched In India</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Why Indian Brands Choose MarketPulse AI Over Global Tools
            </h2>
            <p className="text-xs text-slate-500">
              Comparing MarketPulse AI against US tools (Keepa, Helium 10, Prisync) and DIY scraping scripts.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-semibold">
                    <th className="py-3 px-4">Feature / Capability</th>
                    <th className="py-3 px-4 text-[#0052CC] font-bold">MarketPulse AI</th>
                    <th className="py-3 px-4 text-slate-500">US Tools (Keepa, Prisync)</th>
                    <th className="py-3 px-4 text-slate-500">DIY Custom Scripts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="py-3 px-4 font-semibold">Amazon India & Flipkart Native Support</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">✓ Both Supported</td>
                    <td className="py-3 px-4 text-slate-400">✗ Amazon only (No Flipkart)</td>
                    <td className="py-3 px-4 text-slate-500">Fragile / Constant breaks</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold">Indian Pincode Logistics & Delivery Dates</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">✓ Pincode Specific (e.g. 560001)</td>
                    <td className="py-3 px-4 text-slate-400">✗ Global zip only</td>
                    <td className="py-3 px-4 text-slate-400">✗ Very hard to simulate</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold">Entry Pricing Model</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">✓ ₹99 One-Time (No Sub Lock-in)</td>
                    <td className="py-3 px-4 text-slate-400">✗ $49–$199/month minimum</td>
                    <td className="py-3 px-4 text-slate-500">High proxy & dev costs</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold">Verified Customer Reviews + AI Sentiment</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">✓ 2x Depth Included</td>
                    <td className="py-3 px-4 text-slate-400">Limited / Extra add-on</td>
                    <td className="py-3 px-4 text-slate-400">✗ CAPTCHA blocked</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold">Payment Methods</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">✓ Instant UPI, QR, RuPay, NetBanking</td>
                    <td className="py-3 px-4 text-slate-400">✗ International USD Cards only</td>
                    <td className="py-3 px-4 text-slate-400">N/A</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold">Charge Guarantee on Failed Scrapes</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">✓ 0 Cr Charged (Atomic Refund)</td>
                    <td className="py-3 px-4 text-slate-400">Monthly fee charged anyway</td>
                    <td className="py-3 px-4 text-slate-400">Proxy tokens wasted</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* NON-NEGOTIABLE TRUST & ENGINEERING GUARANTEES */}
      <section id="compliance" className="py-16 px-6 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>Non-Negotiable Engineering Guarantees</span>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-[11px] leading-relaxed">
            <li>
              <strong>Verified Server Webhooks:</strong> Credits are granted only after a signed payment-provider webhook is verified with HMAC-SHA256. Browser redirects are never trusted for granting money or credits.
            </li>
            <li>
              <strong>Immutable Credit Ledger:</strong> Every debit, reservation, settlement, and refund movement is recorded in an append-only transaction ledger with balance snapshots.
            </li>
            <li>
              <strong>Zero-Charge on Failed Work:</strong> If a target marketplace identifier fails to resolve, all reserved credits for that target are immediately released back to your wallet balance.
            </li>
            <li>
              <strong>Human-in-the-Loop Safeguard:</strong> MarketPulse AI recommendations are informational and never change your actual Amazon or Flipkart selling prices without explicit manual review.
            </li>
          </ul>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 px-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <BrandLogo size="sm" href="/" />
            <div className="text-[11px] text-slate-400 mt-1">
              Competitor Intelligence & Revenue Action Platform for Indian E-Commerce
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px]">
            <Link href="/terms" className="hover:text-slate-800">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-slate-800">Privacy Policy</Link>
            <Link href="/refund-policy" className="hover:text-slate-800">Refund Policy</Link>
            <Link href="/contact" className="hover:text-[#0052CC] font-semibold">Contact Us</Link>
            <Link href="/acceptable-use" className="hover:text-slate-800">Data Sourcing Disclosure</Link>
          </div>

          <div className="text-[11px] text-slate-400">
            © {new Date().getFullYear()} MarketPulse AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
