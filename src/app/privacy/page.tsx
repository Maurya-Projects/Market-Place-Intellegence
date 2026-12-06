import React from 'react';
import Link from 'next/link';
import { PublicThemeCorner } from '@/components/theme/ThemeToggle';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F4F5F7] py-12 px-6 font-sans">
      <PublicThemeCorner />
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl border border-slate-200 shadow-xs space-y-6 text-xs text-slate-700 leading-relaxed">
        <Link href="/" className="text-[#0052CC] font-semibold hover:underline">
          &larr; Back to MarketPulse AI
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="text-slate-400">Effective Date: November 2026</p>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">1. Information We Collect</h2>
          <p>
            We collect account credentials, organization names, billing details (including GSTIN where applicable), and user-submitted product identifiers (Amazon ASINs and Flipkart FSNs). We do not store credit card numbers, CVVs, or UPI PINs; payments are securely handled by certified payment gateways.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">2. Tenant Isolation & Data Security</h2>
          <p>
            Each organization operates within strict tenant isolation. Your catalog mappings, custom price floors, and wallet ledger records are inaccessible to other organizations. All data in transit is encrypted using TLS.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">3. Review and Marketplace Content</h2>
          <p>
            Marketplace review tracking is restricted to publicly accessible customer reviews for your authorized catalog items. We minimize storage of reviewer personal identifiers.
          </p>
        </section>
      </div>
    </div>
  );
}

