'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import {
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Clock,
  Download,
  MessageSquare,
  Check,
} from '@/components/ui/icons';
import { DynamicFeatureShowcase } from '@/components/dashboard/DynamicFeatureShowcase';

export default function LandingPage() {
  // Interactive Calculator State
  const [amazonCount, setAmazonCount] = useState<number>(20);
  const [flipkartCount, setFlipkartCount] = useState<number>(10);
  const [pincodeCount, setPincodeCount] = useState<number>(1);
  const [frequency, setFrequency] = useState<'once' | 'weekly' | 'daily' | '6h'>('daily');
  const [includeReviews, setIncludeReviews] = useState<boolean>(false);

  // Frequency multiplier (runs per month)
  const frequencyRuns = {
    once: 1,
    weekly: 4,
    daily: 30,
    '6h': 120,
  }[frequency];

  // Base credits per check: Amazon = 5cr, Flipkart = 1cr.
  // If reviews enabled: true 2x rate (10 cr Amazon / 2 cr Flipkart).
  const amazonUnitRate = includeReviews ? 10 : 5;
  const flipkartUnitRate = includeReviews ? 2 : 1;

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
    <div className="min-h-screen text-[var(--mp-ink)] flex flex-col">
      <div className="bg-[var(--mp-brand-fill)] text-white text-[12px] py-2 px-4 text-center font-medium">
        UPI top-ups live — monitor 50 ASINs from ₹99 with CSV export.{' '}
        <a href="#pricing" className="underline underline-offset-2 font-semibold hover:text-white/90">
          View packs
        </a>
      </div>

      <header className="h-16 bg-white/90 backdrop-blur-md border-b border-[var(--mp-border)] px-6 flex items-center justify-between sticky top-0 z-40">
        <BrandLogo size="md" href="/" />

        <nav className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[var(--mp-ink-muted)]">
          <a href="#preview" className="hover:text-[var(--mp-ink)] transition-colors">Tour</a>
          <a href="#features" className="hover:text-[var(--mp-ink)] transition-colors">Features</a>
          <a href="#calculator" className="hover:text-[var(--mp-ink)] transition-colors">Calculator</a>
          <a href="#pricing" className="hover:text-[var(--mp-ink)] transition-colors">Pricing</a>
          <Link href="/contact" className="hover:text-[var(--mp-brand)] transition-colors">Contact</Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="mp-btn-ghost">
            Log in
          </Link>
          <Link href="/signup" className="mp-btn-primary">
            Start free
          </Link>
        </div>
      </header>

      <section className="pt-20 pb-14 px-6 max-w-5xl mx-auto text-center space-y-5">
        <p className="text-[13px] font-medium text-[var(--mp-brand)]">
          Competitor intelligence for Amazon India & Flipkart
        </p>

        <h1 className="text-4xl sm:text-5xl font-semibold text-[var(--mp-ink)] tracking-tight max-w-3xl mx-auto leading-[1.12]">
          Know price moves before they cost you BuyBox
        </h1>

        <p className="text-[15px] sm:text-base text-[var(--mp-ink-muted)] max-w-xl mx-auto leading-relaxed">
          Track prices, BuyBox, stock, and reviews by Indian pincode. Start at{' '}
          <strong className="font-semibold text-[var(--mp-ink)]">₹99</strong> via UPI — pay only for successful fetches.
        </p>

        <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link href="/signup" className="mp-btn-primary px-5 py-2.5 text-[13px]">
            <span>Create workspace</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a href="#preview" className="mp-btn-ghost border border-[var(--mp-border)] bg-white px-5 py-2.5 text-[13px]">
            See product tour
          </a>
        </div>

        <div className="pt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-[var(--mp-ink-muted)]">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            No lock-in
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Failures not billed
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Pincode-level delivery
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            UPI & cards
          </span>
        </div>
      </section>

      {/* PLATFORM SNAPSHOT TOUR (Interactive Dynamic Feature Carousel) */}
      <section id="preview" className="py-14 px-6 max-w-6xl mx-auto space-y-6">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <p className="text-[13px] font-medium text-[var(--mp-brand)]">Inside the product</p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--mp-ink)] tracking-tight">
            From scrape to pricing decision
          </h2>
          <p className="text-[13px] text-[var(--mp-ink-muted)]">
            Matrices, SKU history, review signals, and action alerts — built for marketplace operators.
          </p>
        </div>

        {/* Dynamic Animated Auto-Advancing Feature Cards */}
        <DynamicFeatureShowcase theme="light" centerTabs />
      </section>


      <section id="two-plans" className="py-14 px-6 bg-white border-y border-[var(--mp-border)]">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <p className="text-[13px] font-medium text-[var(--mp-brand)]">Data depth</p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--mp-ink)] tracking-tight">
              Pay for the depth you need
            </h2>
            <p className="text-[13px] text-[var(--mp-ink-muted)]">
              Standard price & stock tracking, or add review mining with verified buyers and sentiment tags.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
            <div className="mp-surface p-5 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-[var(--mp-ink)] text-[15px]">Core price intel</h3>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[var(--mp-radius)] bg-[var(--mp-brand-soft)] text-[var(--mp-brand)]">
                    Standard
                  </span>
                </div>
                <p className="text-[12px] text-[var(--mp-ink-muted)]">
                  Pricing parity, stock, BuyBox, and competitor undercuts.
                </p>
                <ul className="pt-2 border-t border-[var(--mp-border-subtle)] space-y-2 text-[var(--mp-ink)]">
                  {[
                    'Selling price, MRP & discount %',
                    'Availability (in stock / limited / OOS)',
                    'BuyBox merchant & rating',
                    'Delivery date & Prime status',
                    'Star rating & review count',
                    'Star distribution (1★–5★)',
                    'Description, specs & warranty',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-2.5 bg-[var(--mp-bg)] border border-[var(--mp-border-subtle)] rounded-[var(--mp-radius)] text-center text-[12px]">
                <span className="text-[var(--mp-ink-muted)]">Per check · </span>
                <span className="font-semibold text-[var(--mp-ink)]">5 cr Amazon</span>
                <span className="text-[var(--mp-ink-subtle)]"> / </span>
                <span className="font-semibold text-[var(--mp-ink)]">1 cr Flipkart</span>
              </div>
            </div>

            <div className="mp-surface p-5 flex flex-col justify-between gap-5 border-[var(--mp-brand)] ring-1 ring-[var(--mp-brand-soft)]">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-[var(--mp-ink)] text-[15px]">Core + reviews</h3>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[var(--mp-radius)] bg-[var(--mp-brand)] text-white">
                    2× depth
                  </span>
                </div>
                <p className="text-[12px] text-[var(--mp-ink-muted)]">
                  Full review text, sentiment, and defect signals on top of core attributes.
                </p>
                <ul className="pt-2 border-t border-[var(--mp-border-subtle)] space-y-2 text-[var(--mp-ink)]">
                  {[
                    'Everything in Core',
                    'Verified buyer reviews (headline + body)',
                    'Reviewer name & profile',
                    'Timestamp & verified purchase',
                    'Sentiment (positive / neutral / negative)',
                    'Helpful votes & review images',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[var(--mp-brand)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-2.5 bg-[var(--mp-brand-soft)] border border-[var(--mp-brand-soft-border)] rounded-[var(--mp-radius)] text-center text-[12px]">
                <span className="text-[var(--mp-ink-muted)]">Per check · </span>
                <span className="font-semibold text-[var(--mp-brand-hover)]">10 cr Amazon</span>
                <span className="text-[var(--mp-ink-subtle)]"> / </span>
                <span className="font-semibold text-[var(--mp-brand-hover)]">2 cr Flipkart</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-14 px-6 max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <p className="text-[13px] font-medium text-[var(--mp-brand)]">Built for India</p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--mp-ink)] tracking-tight">
            What operators actually use
          </h2>
          <p className="text-[13px] text-[var(--mp-ink-muted)]">
            Pincode logistics and Flipkart FSNs — not a US tool with India bolted on.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            {
              icon: TrendingUp,
              title: 'Price & BuyBox',
              body: 'Live selling prices, MRP, discounts. See when a competitor undercuts your BuyBox.',
            },
            {
              icon: MapPin,
              title: 'Pincode tracking',
              body: 'Regional price, fulfillment, and delivery dates across metros and tier-2 hubs.',
            },
            {
              icon: MessageSquare,
              title: 'Review mining',
              body: 'Verified buyer text, names, timestamps — and recurring defect themes.',
            },
            {
              icon: Clock,
              title: 'Scheduled jobs',
              body: 'Run every 6 hours, daily, or weekly. Fresh data without babysitting scrapes.',
            },
            {
              icon: Download,
              title: 'CSV & Excel export',
              body: 'Normalized attributes ready for Sheets, Excel, or your BI stack.',
            },
            {
              icon: ShieldCheck,
              title: 'Human-in-the-loop',
              body: 'Suggested repricing only. Nothing changes on Amazon or Flipkart without you.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="mp-surface p-5 space-y-2.5">
              <div className="w-8 h-8 rounded-[var(--mp-radius)] bg-[var(--mp-brand-soft)] text-[var(--mp-brand)] flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-[var(--mp-ink)] text-[14px]">{title}</h3>
              <p className="text-[13px] text-[var(--mp-ink-muted)] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="calculator" className="py-14 px-6 bg-white border-y border-[var(--mp-border)]">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <p className="text-[13px] font-medium text-[var(--mp-brand)]">Cost calculator</p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--mp-ink)] tracking-tight">
              Estimate monthly credits
            </h2>
            <p className="text-[13px] text-[var(--mp-ink-muted)]">
              Catalog size, schedule, and depth — then a pack that covers it.
            </p>
          </div>

          <div className="mp-surface p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start bg-[var(--mp-bg)]">
            <div className="space-y-4 text-[13px]">
              <div>
                <div className="flex justify-between font-medium text-[var(--mp-ink)] mb-1.5">
                  <span>Amazon ({includeReviews ? '10' : '5'} cr/item)</span>
                  <span className="text-[var(--mp-brand)] font-semibold tabular-nums">{amazonCount} ASINs</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={amazonCount}
                  onChange={(e) => setAmazonCount(parseInt(e.target.value))}
                  className="w-full accent-[var(--mp-brand)]"
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-[var(--mp-ink)] mb-1.5">
                  <span>Flipkart ({includeReviews ? '2' : '1'} cr/item)</span>
                  <span className="text-[var(--mp-brand)] font-semibold tabular-nums">{flipkartCount} FSNs</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={flipkartCount}
                  onChange={(e) => setFlipkartCount(parseInt(e.target.value))}
                  className="w-full accent-[var(--mp-brand)]"
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-[var(--mp-ink)] mb-1.5">
                  <span>Delivery pincodes</span>
                  <span className="text-[var(--mp-brand)] font-semibold tabular-nums">{pincodeCount}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={pincodeCount}
                  onChange={(e) => setPincodeCount(parseInt(e.target.value))}
                  className="w-full accent-[var(--mp-brand)]"
                />
              </div>

              <div>
                <label className="block font-medium text-[var(--mp-ink)] mb-1.5">Schedule</label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'once' as const, label: 'One-time', hint: '1 run' },
                      { id: 'weekly' as const, label: 'Weekly', hint: '4 / mo' },
                      { id: 'daily' as const, label: 'Daily', hint: '30 / mo' },
                      { id: '6h' as const, label: 'Every 6h', hint: '120 / mo' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFrequency(opt.id)}
                      className={`p-2 rounded-[var(--mp-radius)] border text-left transition-colors ${
                        frequency === opt.id
                          ? 'bg-white border-[var(--mp-brand)] text-[var(--mp-brand)] font-semibold'
                          : 'bg-white border-[var(--mp-border)] text-[var(--mp-ink-muted)] hover:border-[var(--mp-ink-subtle)]'
                      }`}
                    >
                      <div className="text-[12px]">{opt.label}</div>
                      <div className="text-[11px] text-[var(--mp-ink-subtle)] font-normal">{opt.hint}</div>
                    </button>
                  ))}
                </div>
              </div>

              <label
                className={`flex items-start gap-2.5 p-2.5 rounded-[var(--mp-radius)] border cursor-pointer transition-colors ${
                  includeReviews
                    ? 'bg-[var(--mp-brand-soft)] border-[var(--mp-brand-soft-border)] text-[var(--mp-ink)]'
                    : 'bg-white border-[var(--mp-border)] text-[var(--mp-ink)] hover:bg-[var(--mp-border-subtle)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={includeReviews}
                  onChange={(e) => setIncludeReviews(e.target.checked)}
                  className="mt-0.5 accent-[var(--mp-brand)] rounded"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[12px]">Include review mining</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-white border border-[var(--mp-border)] text-[var(--mp-brand)] rounded-[var(--mp-radius)]">
                      2× depth
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--mp-ink-muted)] mt-0.5">
                    Verified reviews + sentiment (2× credits per item).
                  </p>
                </div>
              </label>
            </div>

            <div className="bg-white p-5 rounded-[var(--mp-radius-lg)] border border-[var(--mp-border)] text-center space-y-4">
              <p className="text-[12px] font-medium text-[var(--mp-ink-subtle)]">Estimated monthly credits</p>

              <div className="text-3xl font-semibold text-[var(--mp-brand)] tabular-nums tracking-tight">
                {totalMonthlyCredits.toLocaleString()}{' '}
                <span className="text-[13px] font-medium text-[var(--mp-ink-muted)]">credits</span>
              </div>

              <div className="text-[12px] text-[var(--mp-ink-muted)] space-y-1 bg-[var(--mp-bg)] p-2.5 rounded-[var(--mp-radius)] border border-[var(--mp-border-subtle)] text-left">
                <div className="flex justify-between"><span>Per run</span><strong className="text-[var(--mp-ink)] font-semibold">{creditsPerRun}</strong></div>
                <div className="flex justify-between"><span>Runs / month</span><strong className="text-[var(--mp-ink)] font-semibold">{frequencyRuns}</strong></div>
                <div className="flex justify-between"><span>Depth</span><strong className="text-[var(--mp-ink)] font-semibold">{includeReviews ? 'Reviews' : 'Core'}</strong></div>
              </div>

              <div className="p-3 bg-[var(--mp-brand-soft)] border border-[var(--mp-brand-soft-border)] rounded-[var(--mp-radius)] text-[12px] space-y-1">
                <div className="text-[11px] font-medium text-[var(--mp-brand)]">Recommended pack</div>
                <div className="font-semibold text-[var(--mp-ink)] text-[14px]">
                  {recommendedPack.name} · {recommendedPack.price}
                </div>
                <div className="text-[11px] text-[var(--mp-brand-hover)]">
                  {recommendedPack.credits.toLocaleString()} credits · never expire
                </div>
              </div>

              <Link href="/signup" className="mp-btn-primary w-full py-2.5 text-[13px]">
                <span>Get {recommendedPack.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <p className="text-[11px] text-[var(--mp-ink-subtle)]">
                Failed scrapes not billed · UPI & cards
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="py-14 px-6 max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <p className="text-[13px] font-medium text-[var(--mp-brand)]">Pricing</p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--mp-ink)] tracking-tight">
            Prepaid credit packs
          </h2>
          <p className="text-[13px] text-[var(--mp-ink-muted)]">
            No subscription lock-in. Purchased credit packs never expire.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-[13px]">
          {[
            {
              name: 'Starter',
              price: '₹99',
              rate: '₹0.39 / credit',
              credits: '250 credits',
              blurb: '50 Amazon ASINs or 250 Flipkart FSNs.',
              featured: false,
              cta: 'Get for ₹99',
            },
            {
              name: 'Growth',
              price: '₹299',
              rate: '₹0.30 / credit',
              credits: '1,000 credits',
              blurb: '200 Amazon ASINs or 1,000 Flipkart FSNs.',
              featured: false,
              cta: 'Get for ₹299',
            },
            {
              name: 'Pro',
              price: '₹699',
              rate: '₹0.23 / credit',
              credits: '3,000 credits',
              blurb: '600 Amazon ASINs with daily schedules.',
              featured: true,
              cta: 'Get Pro',
            },
            {
              name: 'Business',
              price: '₹1,499',
              rate: '₹0.19 / credit',
              credits: '8,000 credits',
              blurb: '1,600 Amazon ASINs for multi-brand catalogs.',
              featured: false,
              cta: 'Get for ₹1,499',
            },
            {
              name: 'Scale',
              price: '₹3,999',
              rate: '₹0.16 / credit',
              credits: '25,000 credits',
              blurb: 'Agency volume + review exports.',
              featured: false,
              cta: 'Get for ₹3,999',
            },
          ].map((pack) => (
            <div
              key={pack.name}
              className={`mp-surface p-4 flex flex-col justify-between gap-4 ${
                pack.featured ? 'border-[var(--mp-brand)] ring-1 ring-[var(--mp-brand-soft)]' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--mp-ink)] text-[13px]">{pack.name}</span>
                  {pack.featured && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[var(--mp-radius)] bg-[var(--mp-brand)] text-white">
                      Best value
                    </span>
                  )}
                </div>
                <div className={`text-2xl font-semibold mt-1.5 tracking-tight tabular-nums ${pack.featured ? 'text-[var(--mp-brand)]' : 'text-[var(--mp-ink)]'}`}>
                  {pack.price}
                </div>
                <span className="text-[11px] text-[var(--mp-ink-subtle)]">{pack.rate}</span>
                <div className="mt-3 pt-3 border-t border-[var(--mp-border-subtle)] font-semibold text-[var(--mp-ink)] text-[12px]">
                  {pack.credits}
                </div>
                <p className="text-[12px] text-[var(--mp-ink-muted)] mt-1.5 leading-relaxed">{pack.blurb}</p>
              </div>
              <Link
                href="/signup"
                className={pack.featured ? 'mp-btn-primary w-full py-2' : 'mp-btn-ghost w-full py-2 border border-[var(--mp-border)] bg-[var(--mp-bg)]'}
              >
                {pack.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section id="comparison" className="py-14 px-6 bg-[var(--mp-bg)] border-t border-[var(--mp-border)]">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <p className="text-[13px] font-medium text-[var(--mp-brand)]">Compare</p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--mp-ink)] tracking-tight">
              vs global tools & DIY scripts
            </h2>
            <p className="text-[13px] text-[var(--mp-ink-muted)]">
              Keepa, Helium 10, Prisync — and home-grown scrapers.
            </p>
          </div>

          <div className="mp-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="bg-[var(--mp-bg)] border-b border-[var(--mp-border)] text-[11px] font-semibold text-[var(--mp-ink-subtle)]">
                    <th className="py-2.5 px-4 font-semibold">Capability</th>
                    <th className="py-2.5 px-4 text-[var(--mp-brand)]">MarketPulse</th>
                    <th className="py-2.5 px-4">US tools</th>
                    <th className="py-2.5 px-4">DIY scripts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--mp-border-subtle)] text-[var(--mp-ink)]">
                  {[
                    ['Amazon.in + Flipkart', 'Both', 'Amazon only', 'Fragile'],
                    ['Pincode delivery', 'Yes (e.g. 560001)', 'Global ZIP', 'Hard'],
                    ['Entry price', '₹99 one-time', '$49–199/mo', 'Proxy + eng'],
                    ['Reviews + sentiment', '2× depth', 'Add-on / limited', 'CAPTCHA'],
                    ['Payments', 'UPI, RuPay, cards', 'USD cards', '—'],
                    ['Failed scrapes', '0 credits charged', 'Fee anyway', 'Proxy waste'],
                  ].map(([cap, mp, us, diy]) => (
                    <tr key={cap}>
                      <td className="py-2.5 px-4 font-medium">{cap}</td>
                      <td className="py-2.5 px-4 font-semibold text-emerald-700">{mp}</td>
                      <td className="py-2.5 px-4 text-[var(--mp-ink-subtle)]">{us}</td>
                      <td className="py-2.5 px-4 text-[var(--mp-ink-subtle)]">{diy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section id="compliance" className="py-12 px-6 border-t border-[var(--mp-border)]">
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex items-center gap-2 text-[var(--mp-ink)] font-semibold text-[14px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Engineering guarantees</span>
          </div>
          <ul className="space-y-2 text-[12px] text-[var(--mp-ink-muted)] leading-relaxed">
            <li>
              <strong className="text-[var(--mp-ink)] font-semibold">Signed webhooks.</strong> Credits only after HMAC-verified payment webhooks — never from browser redirects.
            </li>
            <li>
              <strong className="text-[var(--mp-ink)] font-semibold">Append-only ledger.</strong> Every debit, reserve, settle, and refund is recorded with balance snapshots.
            </li>
            <li>
              <strong className="text-[var(--mp-ink)] font-semibold">Failed work free.</strong> Unresolved targets release reserved credits immediately.
            </li>
            <li>
              <strong className="text-[var(--mp-ink)] font-semibold">Human review.</strong> Recommendations never change Amazon or Flipkart prices without you.
            </li>
          </ul>
        </div>
      </section>

      <footer className="bg-white border-t border-[var(--mp-border)] py-8 px-6 text-[12px] text-[var(--mp-ink-muted)]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <BrandLogo size="sm" href="/" />
            <p className="text-[11px] text-[var(--mp-ink-subtle)] mt-1">
              Marketplace intelligence for Amazon India & Flipkart
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px]">
            <Link href="/terms" className="hover:text-[var(--mp-ink)]">Terms</Link>
            <Link href="/privacy" className="hover:text-[var(--mp-ink)]">Privacy</Link>
            <Link href="/refund-policy" className="hover:text-[var(--mp-ink)]">Refunds</Link>
            <Link href="/contact" className="hover:text-[var(--mp-brand)] font-semibold">Contact</Link>
            <Link href="/acceptable-use" className="hover:text-[var(--mp-ink)]">Data sourcing</Link>
          </div>

          <p className="text-[11px] text-[var(--mp-ink-subtle)]">
            © {new Date().getFullYear()} MarketPulse AI
          </p>
        </div>
      </footer>
    </div>
  );
}
