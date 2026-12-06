import React from 'react';
import Link from 'next/link';
import { PublicThemeCorner } from '@/components/theme/ThemeToggle';

export default function AcceptableUsePage() {
  return (
    <div className="min-h-screen bg-[#F4F5F7] py-12 px-6 font-sans">
      <PublicThemeCorner />
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl border border-slate-200 shadow-xs space-y-6 text-xs text-slate-700 leading-relaxed">
        <Link href="/" className="text-[#0052CC] font-semibold hover:underline">
          &larr; Back to MarketPulse AI
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Data Sourcing & Acceptable Use Disclosure</h1>
        <p className="text-slate-400">Effective Date: November 2026</p>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">1. Marketplace Intelligence Integrity</h2>
          <p>
            MarketPulse AI operates compliant data adapters for public marketplace product listings across Amazon India and Flipkart. Our services are intended for legitimate retail competitive intelligence, brand monitoring, and inventory planning.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">2. Prohibited Uses</h2>
          <p>Users are strictly prohibited from utilizing the platform to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Engage in anticompetitive price-fixing, bid-rigging, or collusive market manipulation.</li>
            <li>Launch denial-of-service, excessive crawling, or disruptive traffic loads against marketplace endpoints.</li>
            <li>Harvest unauthorized personal customer data or engage in unlawful surveillance.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">3. Rate Limiting & Concurrency</h2>
          <p>
            Scrape execution is throttled across scheduled workers to ensure respectful access patterns, low server impact, and compliance with data provider covenants.
          </p>
        </section>
      </div>
    </div>
  );
}

