'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import {
  Coins,
  Package,
  AlertTriangle,
  Play,
  Clock,
} from '@/components/ui/icons';
import { CheckoutModal } from '@/components/billing/CheckoutModal';
import { DynamicFeatureShowcase } from '@/components/dashboard/DynamicFeatureShowcase';

export default function DashboardPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [wallet, setWallet] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  const loadData = async () => {
    try {
      const [walletRes, prodRes, jobsRes, alertsRes] = await Promise.all([
        fetch('/api/v1/billing/wallet'),
        fetch('/api/v1/products?limit=5'),
        fetch('/api/v1/scrape-jobs?limit=5'),
        fetch('/api/v1/actions?status=new'),
      ]);

      const [wJson, pJson, jJson, aJson] = await Promise.all([
        walletRes.json(),
        prodRes.json(),
        jobsRes.json(),
        alertsRes.json(),
      ]);

      setWallet(wJson.data);
      setProducts(pJson.data || []);
      setJobs(jJson.data || []);
      setAlerts(aJson.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const availableCredits = wallet?.availableCredits ?? 0;
  const reservedCredits = wallet?.reservedCredits ?? 0;
  const spentThisMonth = wallet?.spentThisMonth ?? 0;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="mp-page-title">Overview</h1>
            <p className="mp-page-sub">
              Competitor prices, BuyBox moves, and scrape health across Amazon India & Flipkart.
            </p>
          </div>
          <Link href="/dashboard/fetch" className="mp-btn-primary">
            <Play className="w-3.5 h-3.5" />
            <span>Start fetch</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="mp-surface p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[var(--mp-ink-muted)]">
                <span className="font-medium">Available credits</span>
                <Coins className="w-4 h-4 text-[var(--mp-brand)]" />
              </div>
              <div className="text-[1.75rem] font-semibold text-[var(--mp-ink)] mt-2 tabular-nums tracking-tight">
                {availableCredits.toLocaleString()}
              </div>
              <div className="text-[12px] text-[var(--mp-ink-subtle)] mt-1 flex items-center gap-2">
                <span>Reserved {reservedCredits}</span>
                <span aria-hidden>·</span>
                <span>Spent {spentThisMonth}</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)] flex items-center justify-between">
              <span className="text-[11px] text-[var(--mp-ink-subtle)]">
                ~{Math.floor(availableCredits / 5)} Amazon checks
              </span>
              <button
                onClick={() => setIsCheckoutOpen(true)}
                className="text-[12px] font-semibold text-[var(--mp-brand)] hover:underline"
              >
                Top up →
              </button>
            </div>
          </div>

          <div className="mp-surface p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[var(--mp-ink-muted)]">
                <span className="font-medium">Monitored catalog</span>
                <Package className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-[1.75rem] font-semibold text-[var(--mp-ink)] mt-2 tabular-nums tracking-tight">
                {products.length}
              </div>
              <div className="text-[12px] text-[var(--mp-ink-subtle)] mt-1">Amazon & Flipkart items tracked</div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)]">
              <Link href="/dashboard/products" className="text-[12px] font-semibold text-[var(--mp-brand)] hover:underline">
                Manage catalog →
              </Link>
            </div>
          </div>

          <div className="mp-surface p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[var(--mp-ink-muted)]">
                <span className="font-medium">Active alerts</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-[1.75rem] font-semibold text-[var(--mp-ink)] mt-2 tabular-nums tracking-tight">
                {alerts.length}
              </div>
              <div className="text-[12px] text-[var(--mp-ink-subtle)] mt-1">Undercuts & stockouts</div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)]">
              <Link href="/dashboard/actions" className="text-[12px] font-semibold text-[var(--mp-brand)] hover:underline">
                Action center →
              </Link>
            </div>
          </div>

          <div className="mp-surface p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[var(--mp-ink-muted)]">
                <span className="font-medium">Recent scrapes</span>
                <Clock className="w-4 h-4 text-[var(--mp-ink-subtle)]" />
              </div>
              <div className="text-[1.75rem] font-semibold text-[var(--mp-ink)] mt-2 tabular-nums tracking-tight">
                {jobs.length}
              </div>
              <div className="text-[12px] text-[var(--mp-ink-subtle)] mt-1">Jobs in recent history</div>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)]">
              <Link href="/dashboard/jobs" className="text-[12px] font-semibold text-[var(--mp-brand)] hover:underline">
                Job history →
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-[var(--mp-ink)]">What you can run</h2>
            <span className="text-[12px] text-[var(--mp-ink-subtle)] hidden sm:inline">
              Hover a card to pause
            </span>
          </div>
          <DynamicFeatureShowcase theme="light" />
        </div>

        {alerts.length > 0 && (
          <div className="mp-surface p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--mp-ink)]">Action alerts</h2>
                <Badge variant="danger" size="sm">{alerts.length}</Badge>
              </div>
              <Link href="/dashboard/actions" className="text-[12px] text-[var(--mp-brand)] font-semibold hover:underline">
                View all →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {alerts.slice(0, 2).map((alert) => (
                <div
                  key={alert.id}
                  className="p-3.5 bg-[var(--mp-bg)] rounded-[var(--mp-radius)] border border-[var(--mp-border)] text-[13px] space-y-2"
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-semibold text-[var(--mp-ink)]">{alert.title}</span>
                    <Badge variant={alert.severity === 'high' ? 'danger' : 'warning'} size="sm">
                      {alert.alertType.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-[var(--mp-ink-muted)] text-[12px]">{alert.message}</p>
                  <div className="p-2 bg-white rounded-[var(--mp-radius)] border border-[var(--mp-border-subtle)] text-[12px] text-[var(--mp-ink)]">
                    <span className="font-semibold text-[var(--mp-brand)]">Action: </span>
                    {alert.recommendedAction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="mp-surface p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[15px] font-semibold text-[var(--mp-ink)]">Catalog</h3>
                <Link href="/dashboard/products" className="text-[12px] text-[var(--mp-brand)] font-semibold hover:underline">
                  Full catalog →
                </Link>
              </div>

              {products.length === 0 ? (
                <div className="text-center py-8 text-[13px] text-[var(--mp-ink-subtle)]">
                  No products yet. Add an ASIN or FSN to start.
                </div>
              ) : (
                <div className="divide-y divide-[var(--mp-border-subtle)]">
                  {products.slice(0, 4).map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between text-[13px]">
                      <div className="min-w-0 pr-3">
                        <div className="font-semibold text-[var(--mp-ink)] truncate max-w-xs">{p.title}</div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[var(--mp-ink-subtle)]">
                          <Badge variant={p.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                            {p.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}
                          </Badge>
                          <span>{p.identifier}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-semibold text-[var(--mp-ink)] tabular-nums">
                          {p.latestSnapshot?.sellingPriceMinor
                            ? `₹${(p.latestSnapshot.sellingPriceMinor / 100).toLocaleString('en-IN')}`
                            : 'Unfetched'}
                        </div>
                        {p.latestSnapshot && (
                          <div className="text-[11px] text-emerald-600 font-medium">
                            {p.latestSnapshot.availabilityStatus}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)] flex justify-between items-center text-[12px]">
              <span className="text-[var(--mp-ink-subtle)]">Manual add or CSV upload</span>
              <Link href="/dashboard/products" className="font-semibold text-[var(--mp-brand)] hover:underline">
                + Add product
              </Link>
            </div>
          </div>

          <div className="mp-surface p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[15px] font-semibold text-[var(--mp-ink)]">Recent jobs</h3>
                <Link href="/dashboard/jobs" className="text-[12px] text-[var(--mp-brand)] font-semibold hover:underline">
                  All jobs →
                </Link>
              </div>

              {jobs.length === 0 ? (
                <div className="text-center py-8 text-[13px] text-[var(--mp-ink-subtle)]">
                  No fetch runs yet. Start a fetch above.
                </div>
              ) : (
                <div className="divide-y divide-[var(--mp-border-subtle)]">
                  {jobs.slice(0, 4).map((j) => (
                    <div key={j.id} className="py-2.5 flex items-center justify-between text-[13px]">
                      <div>
                        <div className="font-semibold text-[var(--mp-ink)]">{j.id}</div>
                        <div className="text-[11px] text-[var(--mp-ink-subtle)]">
                          {new Date(j.createdAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[var(--mp-ink-subtle)]">
                          {j.successCount}/{j.uniqueTargets} targets
                        </span>
                        <Badge
                          variant={j.status === 'completed' ? 'success' : j.status === 'partial' ? 'warning' : 'info'}
                          size="sm"
                        >
                          {j.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--mp-border-subtle)] flex justify-between items-center text-[12px]">
              <span className="text-[var(--mp-ink-subtle)]">Settled on success only</span>
              <Link href="/dashboard/fetch" className="font-semibold text-[var(--mp-brand)] hover:underline">
                New quote →
              </Link>
            </div>
          </div>
        </div>
      </div>

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onSuccess={() => loadData()}
      />
    </AppShell>
  );
}

