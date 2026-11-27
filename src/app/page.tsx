'use client';

import React, { useState } from 'react';
import Link from 'next/link';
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
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

export default function LandingPage() {
  // Interactive Calculator State
  const [amazonCount, setAmazonCount] = useState<number>(10);
  const [flipkartCount, setFlipkartCount] = useState<number>(10);
  const [pincodeCount, setPincodeCount] = useState<number>(1);

  // Calculation: Amazon = 5cr, Flipkart = 1cr per pincode
  const totalCredits = (amazonCount * 5 + flipkartCount * 1) * pincodeCount;

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-slate-800 flex flex-col font-sans">
      {/* Top Navigation */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-[#0052CC] text-white flex items-center justify-center font-bold text-sm tracking-tighter">
            MP
          </div>
          <span className="font-bold text-base text-slate-900 tracking-tight">MarketPulse AI</span>
          <span className="text-[10px] font-semibold text-[#0052CC] ml-1 px-1.5 py-0.5 bg-[#DEEBFF] rounded">
            India SaaS
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
          <a href="#features" className="hover:text-slate-900">Features</a>
          <a href="#calculator" className="hover:text-slate-900">Credit Calculator</a>
          <a href="#pricing" className="hover:text-slate-900">Pricing</a>
          <a href="#compliance" className="hover:text-slate-900">Compliance & FAQ</a>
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
            Start Free Preview &rarr;
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-6 max-w-6xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DEEBFF] text-[#0052CC] text-xs font-bold border border-[#B3D4FF]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Purpose-Built for Amazon India & Flipkart Marketplace Sellers</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
          Competitor Intelligence & Price Action Platform for Indian E-Commerce
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Monitor marketplace prices, stockouts, Buy Box shifts, and review sentiments by Indian pincode.
          Pay per successful observation with prepaid credits—no long sales calls or lock-in contracts.
        </p>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/signup"
            className="w-full sm:w-auto px-6 py-3.5 bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <span>Create Workspace & Start Monitoring</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#calculator"
            className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-lg border border-slate-300 shadow-2xs transition-all"
          >
            Calculate Credit Quote
          </a>
        </div>

        {/* Marketplace trust badges */}
        <div className="pt-8 flex items-center justify-center gap-6 text-xs text-slate-500 font-semibold">
          <span>Supported Marketplaces:</span>
          <span className="px-3 py-1 bg-white border border-slate-200 rounded text-slate-800 shadow-2xs">
            🛒 Amazon.in (ASIN)
          </span>
          <span className="px-3 py-1 bg-white border border-slate-200 rounded text-slate-800 shadow-2xs">
            🛍️ Flipkart (FSN)
          </span>
        </div>
      </section>

      {/* Interactive Credit Cost Calculator */}
      <section id="calculator" className="py-16 px-6 bg-white border-y border-slate-200">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Interactive Scrape Quote Calculator
            </h2>
            <p className="text-xs text-slate-500">
              Calculate exact credit costs upfront before any work begins. Fully transparent unit pricing.
            </p>
          </div>

          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Inputs */}
            <div className="space-y-5 text-xs">
              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1.5">
                  <span>Amazon India ASINs (5 credits/check)</span>
                  <span className="text-[#0052CC] font-bold">{amazonCount} Products</span>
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

              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1.5">
                  <span>Flipkart FSNs (1 credit/check)</span>
                  <span className="text-[#0052CC] font-bold">{flipkartCount} Products</span>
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

              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1.5">
                  <span>Target Pincodes (e.g. 560001, 110001, 400001)</span>
                  <span className="text-[#0052CC] font-bold">{pincodeCount} Pincodes</span>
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
            </div>

            {/* Calculated Quote Output */}
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm text-center space-y-4">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Estimated Single Run Cost
              </span>
              <div className="text-4xl font-extrabold text-[#0052CC]">
                {totalCredits} <span className="text-base font-semibold text-slate-600">credits</span>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Amazon: {amazonCount * 5 * pincodeCount} credits</div>
                <div>Flipkart: {flipkartCount * 1 * pincodeCount} credits</div>
              </div>

              <div className="p-3 bg-[#DEEBFF]/30 border border-[#B3D4FF] rounded text-xs text-[#0747A6]">
                <span className="font-bold">Recommended Pack: </span>
                {totalCredits <= 100
                  ? 'Trial Top-up (₹199 / 100 cr)'
                  : totalCredits <= 500
                  ? 'Basic Pack (₹799 / 500 cr)'
                  : totalCredits <= 2000
                  ? 'Pro Pack (₹2,499 / 2,000 cr)'
                  : 'Business Pack (₹4,999 / 5,000 cr)'}
              </div>

              <Link
                href="/signup"
                className="w-full py-2.5 bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-xs rounded shadow-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Sign Up & Claim 50 Trial Credits</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Cards Section */}
      <section id="pricing" className="py-20 px-6 max-w-6xl mx-auto space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Transparent Prepaid Credit Packs
          </h2>
          <p className="text-xs text-slate-500">
            Zero subscription lock-in. Credits are valid indefinitely. Zero charge on failed fetches.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          {/* Trial */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <span className="font-bold text-slate-900 text-base">Trial Top-up</span>
              <div className="text-3xl font-black text-slate-900 mt-2">₹199</div>
              <span className="text-[11px] text-slate-500 block mt-0.5">₹1.99 / credit</span>
              <div className="mt-4 pt-4 border-t border-slate-100 font-semibold text-slate-800">
                100 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Great for a quick evaluation. Check 20 Amazon or 100 Flipkart listings.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center rounded transition-colors"
            >
              Get Started
            </Link>
          </div>

          {/* Basic */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <span className="font-bold text-slate-900 text-base">Basic Pack</span>
              <div className="text-3xl font-black text-slate-900 mt-2">₹799</div>
              <span className="text-[11px] text-slate-500 block mt-0.5">₹1.60 / credit</span>
              <div className="mt-4 pt-4 border-t border-slate-100 font-semibold text-slate-800">
                500 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Ideal for independent D2C sellers monitoring their core 10-20 SKUs.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center rounded transition-colors"
            >
              Get Started
            </Link>
          </div>

          {/* Pro */}
          <div className="bg-white p-6 rounded-xl border-2 border-[#0052CC] shadow-md flex flex-col justify-between space-y-4 relative">
            <div className="absolute -top-3 right-5 bg-[#0052CC] text-white text-[10px] font-bold px-2.5 py-0.5 rounded uppercase">
              Best Value
            </div>
            <div>
              <span className="font-bold text-slate-900 text-base">Pro Pack</span>
              <div className="text-3xl font-black text-[#0052CC] mt-2">₹2,499</div>
              <span className="text-[11px] text-slate-500 block mt-0.5">₹1.25 / credit</span>
              <div className="mt-4 pt-4 border-t border-slate-100 font-semibold text-slate-800">
                2,000 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                For active marketplace teams running daily competitor audits across pincodes.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2.5 bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-center rounded shadow-xs transition-colors"
            >
              Get Pro Pack
            </Link>
          </div>

          {/* Business */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <span className="font-bold text-slate-900 text-base">Business Pack</span>
              <div className="text-3xl font-black text-slate-900 mt-2">₹4,999</div>
              <span className="text-[11px] text-slate-500 block mt-0.5">₹1.00 / credit</span>
              <div className="mt-4 pt-4 border-t border-slate-100 font-semibold text-slate-800">
                5,000 Credits included
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                High-volume tracking for brands and agencies across multiple regional fulfillment clusters.
              </p>
            </div>
            <Link
              href="/signup"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center rounded transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </section>

      {/* Compliance & Trust Disclosure */}
      <section id="compliance" className="py-16 px-6 bg-slate-100 border-t border-slate-200 text-xs text-slate-600">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>Non-Negotiable Engineering Guarantees</span>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-[11px] leading-relaxed">
            <li>
              <strong>Verified Server Webhooks:</strong> Credits are granted only after a signed payment-provider webhook is verified with HMAC-SHA256. Browser redirects are never trusted for granting money or credits.
            </li>
            <li>
              <strong>Immutable Credit Ledger:</strong> Every debit, reservation, settlement, and refund movement is written to an append-only transaction ledger.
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
            <div className="font-bold text-slate-900 text-sm">MarketPulse AI</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Competitor Intelligence & Revenue Action Platform for India
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px]">
            <Link href="/terms" className="hover:text-slate-800">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-slate-800">Privacy Policy</Link>
            <Link href="/refund-policy" className="hover:text-slate-800">Refund Policy</Link>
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

