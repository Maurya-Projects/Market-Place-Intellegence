import React from 'react';
import Link from 'next/link';
import { PublicThemeCorner } from '@/components/theme/ThemeToggle';

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F4F5F7] py-12 px-6 font-sans">
      <PublicThemeCorner />
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl border border-slate-200 shadow-xs space-y-6 text-xs text-slate-700 leading-relaxed">
        <Link href="/" className="text-[#0052CC] font-semibold hover:underline">
          &larr; Back to MarketPulse AI
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Refund & Cancellation Policy</h1>
        <p className="text-slate-400">Effective Date: November 2026</p>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">1. Failed Target Observations ($0 Charge Policy)</h2>
          <p>
            If a scheduled or manual scrape job fails to retrieve a product due to network timeouts, unsupported marketplace listings, or transient errors, no credits are deducted. All reserved credits for unfulfilled targets are automatically restored to your workspace wallet balance.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">2. Unused Purchased Credit Packs</h2>
          <p>
            If you have purchased a credit pack and have not consumed any credits, you may request a full refund to your original payment method within 7 days of purchase. Once credits from a pack have been partially consumed, the consumed portion is non-refundable.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">3. Monthly Subscriptions</h2>
          <p>
            You may cancel your monthly subscription at any time via the Billing tab. Cancellation takes effect at the end of the current billing cycle. Unused monthly bundled credits do not roll over, but your separately purchased prepaid wallet credits remain valid indefinitely.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">4. Support & Disputes</h2>
          <p>
            To request a refund or dispute an invoice, contact our billing operations team at billing@marketpulse.ai with your Order Number and registered workspace slug.
          </p>
        </section>
      </div>
    </div>
  );
}

