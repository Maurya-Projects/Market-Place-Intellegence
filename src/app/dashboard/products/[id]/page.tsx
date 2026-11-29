'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/dashboard/AppShell';
import { SkuIntelligenceView } from '@/components/dashboard/SkuIntelligenceView';
import { ArrowLeft } from '@/components/ui/icons';

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params?.id as string;

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <Link
            href="/dashboard/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0052CC] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Catalog Overview
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/matrix"
              className="text-xs font-medium text-slate-600 hover:text-[#0052CC] transition-colors"
            >
              Catalog Matrix View
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-semibold text-slate-900">Single-SKU Intelligence</span>
          </div>
        </div>

        {/* Full Rich Single-SKU Intelligence & Sentiment View matching the UI Screenshots */}
        <SkuIntelligenceView initialProductId={productId} />
      </div>
    </AppShell>
  );
}
