'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/dashboard/AppShell';
import { SkuIntelligenceView } from '@/components/dashboard/SkuIntelligenceView';

function IntelligenceContent() {
  const searchParams = useSearchParams();
  const productId = searchParams.get('productId') || undefined;

  return <SkuIntelligenceView initialProductId={productId} />;
}

export default function SkuIntelligencePage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
            Loading SKU Intelligence Deep Dive...
          </div>
        }
      >
        <IntelligenceContent />
      </Suspense>
    </AppShell>
  );
}
