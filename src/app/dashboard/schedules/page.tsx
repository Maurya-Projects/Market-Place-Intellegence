'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge, DataTable, Modal, Tooltip } from '@/components/ui';
import {
  Calendar,
  Plus,
  Play,
  Pause,
  Trash2,
  RefreshCw,
  Coins,
  AlertTriangle,
  Clock,
  CheckCircle,
} from '@/components/ui/icons';

interface ScheduleRecord {
  id: string;
  name: string;
  frequency: '6h' | 'daily' | 'weekly';
  marketplace: 'ALL' | 'AMAZON_IN' | 'FLIPKART';
  targetMode: 'own' | 'competitors';
  productIds: string[] | null;
  pincodes: string[];
  includeReviews: boolean;
  monthlyCreditCap: number;
  creditsSpentThisMonth: number;
  status: 'active' | 'paused' | 'paused_cap_reached' | 'paused_insufficient_credits';
  lastRunAt: string | null;
  nextRunAt: string;
  lastError: string | null;
}

const FREQUENCY_LABEL: Record<string, string> = {
  '6h': 'Every 6 Hours',
  daily: 'Daily (24h)',
  weekly: 'Weekly (7d)',
};

const MONTHLY_RUNS: Record<string, number> = {
  '6h': 120,
  daily: 30,
  weekly: 4,
};

function formatStatusBadge(status: ScheduleRecord['status']) {
  switch (status) {
    case 'active':
      return { variant: 'success' as const, label: 'Active' };
    case 'paused_cap_reached':
      return { variant: 'warning' as const, label: 'Cap Reached (Paused)' };
    case 'paused_insufficient_credits':
      return { variant: 'danger' as const, label: 'Low Credits (Paused)' };
    default:
      return { variant: 'neutral' as const, label: 'Paused' };
  }
}

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [pincodes, setPincodes] = useState<Array<{ id: string; pincode: string; label?: string; isDefault?: boolean }>>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [availableCredits, setAvailableCredits] = useState<number>(0);
  const [userRole, setUserRole] = useState<string>('viewer');
  const [loading, setLoading] = useState<boolean>(true);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create modal state
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [name, setName] = useState<string>('');
  const [frequency, setFrequency] = useState<'6h' | 'daily' | 'weekly'>('daily');
  const [marketplace, setMarketplace] = useState<'ALL' | 'AMAZON_IN' | 'FLIPKART'>('ALL');
  const [targetMode, setTargetMode] = useState<'own' | 'competitors'>('competitors');
  const [selectedPincodes, setSelectedPincodes] = useState<string[]>(['560001']);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [includeReviews, setIncludeReviews] = useState<boolean>(false);
  const [monthlyCreditCap, setMonthlyCreditCap] = useState<number>(5000);
  const [creating, setCreating] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canMutate = userRole !== 'viewer';

  const loadData = async () => {
    try {
      setLoading(true);
      const [schedRes, pinRes, prodRes, meRes] = await Promise.all([
        fetch('/api/v1/schedules'),
        fetch('/api/v1/pincodes'),
        fetch('/api/v1/products?status=active'),
        fetch('/api/v1/auth/me'),
      ]);

      const [schedJson, pinJson, prodJson, meJson] = await Promise.all([
        schedRes.json(),
        pinRes.json(),
        prodRes.json(),
        meRes.json(),
      ]);

      setSchedules(schedJson.data || []);
      const pins = pinJson.data || [];
      setPincodes(pins);
      if (pins.length > 0 && selectedPincodes.length === 1 && selectedPincodes[0] === '560001') {
        const defPin = pins.find((p: any) => p.isDefault)?.pincode || pins[0].pincode;
        setSelectedPincodes([defPin]);
      }
      setProducts(prodJson.data || []);
      setUserRole(meJson.data?.workspace?.role || 'viewer');
      setAvailableCredits(meJson.data?.workspace?.availableCredits ?? 0);
    } catch (e: any) {
      setBanner({ type: 'error', message: e.message || 'Failed to load schedules' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Client-side preview matching src/lib/schedules/runner.ts + 2× review pricing
  const estimation = useMemo(() => {
    const activeOwn = products.filter(
      (p) =>
        p.productType === 'own' &&
        (marketplace === 'ALL' || p.marketplace === marketplace) &&
        (selectedProductIds.length === 0 || selectedProductIds.includes(p.id))
    );

    const includedIds = new Map<string, any>();
    for (const own of activeOwn) {
      includedIds.set(own.id, own);
      if (targetMode === 'competitors' && Array.isArray(own.competitors)) {
        for (const comp of own.competitors) {
          if (marketplace === 'ALL' || comp.marketplace === marketplace) {
            includedIds.set(comp.id, comp);
          }
        }
      }
    }

    const pinCount = Math.max(selectedPincodes.length, 1);
    let creditsPerRun = 0;
    for (const item of includedIds.values()) {
      const base = item.marketplace === 'AMAZON_IN' ? 5 : 1;
      creditsPerRun += (includeReviews ? base * 2 : base) * pinCount;
    }

    const runsPerMonth = MONTHLY_RUNS[frequency] || 30;
    return {
      skuCount: includedIds.size,
      pinCount,
      creditsPerRun,
      estimatedMonthly: creditsPerRun * runsPerMonth,
    };
  }, [products, marketplace, targetMode, selectedProductIds, selectedPincodes, includeReviews, frequency]);

  const handleTogglePincode = (pin: string) => {
    setSelectedPincodes((prev) =>
      prev.includes(pin) ? (prev.length > 1 ? prev.filter((p) => p !== pin) : prev) : [...prev, pin]
    );
  };

  const handleToggleProduct = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('Schedule name is required.');
      return;
    }
    if (selectedPincodes.length === 0) {
      setFormError('Select at least one pincode.');
      return;
    }

    try {
      setCreating(true);
      const res = await fetch('/api/v1/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          frequency,
          marketplace,
          targetMode,
          productIds: selectedProductIds.length > 0 ? selectedProductIds : undefined,
          pincodes: selectedPincodes,
          includeReviews,
          monthlyCreditCap: Number(monthlyCreditCap) || 5000,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error?.message || 'Failed to create schedule');
        return;
      }

      setIsCreateOpen(false);
      setName('');
      setSelectedProductIds([]);
      setBanner({ type: 'success', message: `Schedule "${json.data.name}" created and armed.` });
      await loadData();
    } catch (e: any) {
      setFormError(e.message || 'Failed to create schedule');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (s: ScheduleRecord) => {
    const nextStatus = s.status === 'active' ? 'paused' : 'active';
    try {
      setActionBusyId(s.id);
      const res = await fetch(`/api/v1/schedules/${s.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', message: json.error?.message || 'Could not update schedule status' });
        return;
      }
      setBanner({
        type: 'success',
        message: nextStatus === 'active' ? `"${s.name}" resumed.` : `"${s.name}" paused.`,
      });
      await loadData();
    } catch (e: any) {
      setBanner({ type: 'error', message: e.message || 'Failed to update schedule' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRunNow = async (s: ScheduleRecord) => {
    try {
      setActionBusyId(s.id);
      const res = await fetch(`/api/v1/schedules/${s.id}/run`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        setBanner({
          type: 'error',
          message: json.error?.message || 'Schedule skipped due to cap or insufficient credits.',
        });
        await loadData();
        return;
      }
      setBanner({
        type: 'success',
        message: `Run started for "${s.name}" (${json.data.creditsEstimated} cr reserved). View in Scrape Jobs.`,
      });
      await loadData();
    } catch (e: any) {
      setBanner({ type: 'error', message: e.message || 'Failed to trigger schedule' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRunDue = async () => {
    try {
      setActionBusyId('run-due');
      const res = await fetch('/api/v1/schedules/run-due', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', message: json.error?.message || 'Failed to dispatch due schedules' });
        return;
      }
      const processed = json.data?.processed ?? 0;
      const started = (json.data?.results || []).filter((r: any) => r.ran).length;
      setBanner({
        type: 'success',
        message:
          processed === 0
            ? 'No active schedules are due yet.'
            : `Checked ${processed} due schedule(s); dispatched ${started} scrape job(s).`,
      });
      await loadData();
    } catch (e: any) {
      setBanner({ type: 'error', message: e.message || 'Failed to check due schedules' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDelete = async (s: ScheduleRecord) => {
    if (!confirm(`Delete schedule "${s.name}"? This will not delete past jobs or snapshots.`)) return;
    try {
      setActionBusyId(s.id);
      const res = await fetch(`/api/v1/schedules/${s.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const json = await res.json();
        setBanner({ type: 'error', message: json.error?.message || 'Failed to delete schedule' });
        return;
      }
      setBanner({ type: 'success', message: `Deleted schedule "${s.name}".` });
      await loadData();
    } catch (e: any) {
      setBanner({ type: 'error', message: e.message || 'Failed to delete schedule' });
    } finally {
      setActionBusyId(null);
    }
  };

  const activeCount = schedules.filter((s) => s.status === 'active').length;
  const pausedWarningCount = schedules.filter(
    (s) => s.status === 'paused_cap_reached' || s.status === 'paused_insufficient_credits'
  ).length;
  const totalSpentMonth = schedules.reduce((acc, s) => acc + (s.creditsSpentThisMonth || 0), 0);
  const totalCapMonth = schedules.reduce((acc, s) => acc + (s.monthlyCreditCap || 0), 0);
  const ownProductsList = products.filter(
    (p) => p.productType === 'own' && (marketplace === 'ALL' || p.marketplace === marketplace)
  );

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="mp-page-title">Scheduled Scrapes &amp; Spend Caps</h1>
            <p className="mp-page-sub">
              Automate 6-hourly, daily, or weekly tracking with hard monthly credit caps and automatic low-balance pauses.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRunDue}
              disabled={!canMutate || actionBusyId === 'run-due'}
              className="mp-btn-ghost text-xs disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${actionBusyId === 'run-due' ? 'animate-spin' : ''}`} />
              <span>Run Due Check</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              disabled={!canMutate}
              className="mp-btn-primary text-xs disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Schedule</span>
            </button>
          </div>
        </div>

        {/* Role Notice */}
        {!canMutate && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>You have Viewer access in this workspace. Creating, running, or pausing schedules requires Editor or Admin permissions.</span>
          </div>
        )}

        {/* Action Banner */}
        {banner && (
          <div
            className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-3 ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {banner.type === 'success' ? (
                <CheckCircle className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{banner.message}</span>
            </div>
            <button type="button" onClick={() => setBanner(null)} className="text-[11px] font-semibold underline">
              Dismiss
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="mp-surface p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Active Schedules</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{activeCount}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{schedules.length} total configured</div>
          </div>

          <div className="mp-surface p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Wallet Available</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 flex items-center gap-1.5">
              <Coins className="w-5 h-5 text-amber-500" />
              <span>{availableCredits.toLocaleString()} cr</span>
            </div>
            <Link href="/dashboard/billing" className="text-[11px] text-[#0052CC] font-medium hover:underline mt-0.5 inline-block">
              Top up credits →
            </Link>
          </div>

          <div className="mp-surface p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Monthly Cap Usage</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {totalSpentMonth.toLocaleString()}
              <span className="text-sm font-normal text-slate-400"> / {totalCapMonth.toLocaleString()} cr</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Hard ceiling across schedules</div>
          </div>

          <div className="mp-surface p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Safety Pauses</div>
            <div className={`text-2xl font-bold mt-1 ${pausedWarningCount > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
              {pausedWarningCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {pausedWarningCount > 0 ? 'Needs top-up or cap raise' : 'Zero blocked schedules'}
            </div>
          </div>
        </div>

        {/* Schedules Table */}
        <div className="mp-surface overflow-hidden p-2">
          <DataTable
            isLoading={loading}
            emptyView={
              <div className="py-8 text-center">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <div className="text-sm font-semibold text-slate-800">No recurring schedules configured yet</div>
                <p className="text-xs text-slate-500 mt-1">
                  Set up automated daily or 6-hourly price checks with strict monthly credit limits.
                </p>
                {canMutate && (
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(true)}
                    className="mt-3 mp-btn-primary text-xs inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create First Schedule</span>
                  </button>
                )}
              </div>
            }
            head={[
              { key: 'name', content: 'Schedule & Scope' },
              { key: 'cadence', content: 'Cadence & Next Run' },
              { key: 'cap', content: 'Monthly Spend Cap' },
              { key: 'status', content: 'Status' },
              { key: 'actions', content: 'Controls' },
            ]}
            rows={schedules.map((s) => {
              const badge = formatStatusBadge(s.status);
              const pct = Math.min(100, Math.round(((s.creditsSpentThisMonth || 0) / Math.max(s.monthlyCreditCap, 1)) * 100));
              const isBusy = actionBusyId === s.id;

              return {
                key: s.id,
                cells: [
                  {
                    key: `name-${s.id}`,
                    content: (
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900">{s.name}</div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                            {s.marketplace === 'ALL' ? 'Amazon + Flipkart' : s.marketplace}
                          </span>
                          <span>• {s.targetMode === 'own' ? 'Our SKUs only' : 'Our SKUs + Competitors'}</span>
                          <span>• {s.pincodes.length} pin(s)</span>
                          {s.includeReviews && (
                            <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded font-semibold">
                              2× Reviews
                            </span>
                          )}
                        </div>
                        {s.lastError && (
                          <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded px-2 py-0.5 mt-1">
                            {s.lastError}
                          </div>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: `cadence-${s.id}`,
                    content: (
                      <div className="text-xs space-y-0.5">
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{FREQUENCY_LABEL[s.frequency] || s.frequency}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Next: {new Date(s.nextRunAt).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Last: {s.lastRunAt ? new Date(s.lastRunAt).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Never'}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: `cap-${s.id}`,
                    content: (
                      <div className="w-40 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-800">{s.creditsSpentThisMonth} cr</span>
                          <span className="text-slate-400">/ {s.monthlyCreditCap} cr</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct >= 90 ? 'bg-amber-500' : 'bg-[#0052CC]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: `status-${s.id}`,
                    content: <Badge variant={badge.variant} size="sm">{badge.label}</Badge>,
                  },
                  {
                    key: `actions-${s.id}`,
                    content: (
                      <div className="flex items-center gap-1.5">
                        <Tooltip content="Run schedule immediately">
                        <button
                          type="button"
                          onClick={() => handleRunNow(s)}
                          disabled={!canMutate || isBusy}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded disabled:opacity-40"
                        >
                          <Play className="w-3 h-3" />
                          <span>Run Now</span>
                        </button>
                        </Tooltip>
                        <Tooltip content={s.status === 'active' ? 'Pause schedule' : 'Resume schedule'}>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(s)}
                          disabled={!canMutate || isBusy}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded disabled:opacity-40"
                        >
                          {s.status === 'active' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          <span>{s.status === 'active' ? 'Pause' : 'Resume'}</span>
                        </button>
                        </Tooltip>
                        <Tooltip content="Delete schedule">
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          disabled={!canMutate || isBusy}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        </Tooltip>
                      </div>
                    ),
                  },
                ],
              };
            })}
          />
        </div>
      </div>

      {/* Create Schedule Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          setFormError(null);
        }}
        title="Create Scheduled Scrape"
        description="Configure recurring marketplace refreshes with a hard monthly credit budget."
      >
        <form onSubmit={handleCreateSchedule} className="space-y-4 text-xs">
          {formError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-700">{formError}</div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Schedule Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Daily Price + Competitor Check"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#0052CC]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as '6h' | 'daily' | 'weekly')}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
              >
                <option value="6h">Every 6 hours</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Marketplace</label>
              <select
                value={marketplace}
                onChange={(e) => {
                  setMarketplace(e.target.value as 'ALL' | 'AMAZON_IN' | 'FLIPKART');
                  setSelectedProductIds([]);
                }}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
              >
                <option value="ALL">Amazon.in + Flipkart</option>
                <option value="AMAZON_IN">Amazon.in only (5 cr/pin)</option>
                <option value="FLIPKART">Flipkart only (1 cr/pin)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Scope</label>
              <select
                value={targetMode}
                onChange={(e) => setTargetMode(e.target.value as 'own' | 'competitors')}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
              >
                <option value="competitors">Own + Competitors</option>
                <option value="own">Own SKUs Only</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Monitored Pincodes *</label>
            <div className="flex flex-wrap gap-2">
              {(pincodes.length > 0 ? pincodes : [{ id: 'default', pincode: '560001', label: 'Default' }]).map((p) => {
                const active = selectedPincodes.includes(p.pincode);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleTogglePincode(p.pincode)}
                    className={`px-2.5 py-1.5 rounded-md border font-mono text-[11px] transition-colors ${
                      active
                        ? 'bg-[#0052CC] border-[#0052CC] text-white font-semibold'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {p.pincode} {p.label ? `(${p.label})` : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {ownProductsList.length > 0 && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Filter Own SKUs <span className="font-normal text-slate-400">(leave empty to track all {ownProductsList.length} matching SKUs)</span>
              </label>
              <div className="max-h-28 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1 bg-slate-50">
                {ownProductsList.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedProductIds.includes(p.id)}
                      onChange={() => handleToggleProduct(p.id)}
                    />
                    <span className="truncate font-medium">{p.title}</span>
                    <span className="font-mono text-slate-400 shrink-0">{p.identifier}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={includeReviews}
                onChange={(e) => setIncludeReviews(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <div className="font-semibold text-slate-900">Include Customer Reviews (2× credits)</div>
                <div className="text-[11px] text-slate-500">
                  10 cr/pin Amazon • 2 cr/pin Flipkart
                </div>
              </div>
            </label>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Monthly Credit Cap *</label>
              <input
                type="number"
                min={1}
                max={1000000}
                required
                value={monthlyCreditCap}
                onChange={(e) => setMonthlyCreditCap(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900"
              />
              <div className="text-[11px] text-slate-400 mt-1">Auto-pauses if next run exceeds this monthly cap.</div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="flex items-center justify-between text-slate-700">
              <span>Estimated Cost Per Run ({estimation.skuCount} SKUs × {estimation.pinCount} pin)</span>
              <span className="font-bold text-slate-900">{estimation.creditsPerRun} cr</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Projected Monthly Consumption ({MONTHLY_RUNS[frequency]} runs/mo)</span>
              <span className="font-semibold text-slate-800">{estimation.estimatedMonthly.toLocaleString()} cr</span>
            </div>
            {estimation.creditsPerRun > availableCredits && (
              <div className="text-[11px] text-amber-700 pt-1">
                Note: A single run ({estimation.creditsPerRun} cr) exceeds current balance ({availableCredits} cr); schedule will auto-pause until topped up.
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-1.5 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-semibold shadow-xs disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
