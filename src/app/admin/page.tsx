'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import {
  ShieldAlert,
  Coins,
  Users,
  Building2,
  TrendingUp,
  Activity,
  Edit2,
  Check,
  AlertCircle,
  FileText,
} from 'lucide-react';

export default function AdminPage() {
  const [data, setData] = useState<any>(null);
  const [ratesData, setRatesData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Manual Adjustment Modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState<boolean>(false);
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>('');
  const [adjustmentAmount, setAdjustmentAmount] = useState<string>('');
  const [adjustmentReason, setAdjustmentReason] = useState<string>('');
  const [adjusting, setAdjusting] = useState<boolean>(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  // Rate Editing
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [editingRateVal, setEditingRateVal] = useState<string>('');

  const loadAdmin = async () => {
    try {
      setLoading(true);
      const [adminRes, ratesRes, wsRes] = await Promise.all([
        fetch('/api/v1/admin/overview'),
        fetch('/api/v1/admin/rates'),
        fetch('/api/v1/workspaces'),
      ]);

      const [aJson, rJson, wJson] = await Promise.all([
        adminRes.json(),
        ratesRes.json(),
        wsRes.json(),
      ]);

      setData(aJson.data);
      setRatesData(rJson.data);
      setWorkspaces(wJson.data || []);
      if (wJson.data?.length > 0) {
        setSelectedWorkspaceId(wJson.data[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const handleAdjustCredits = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjusting(true);
    setAdjustError(null);

    try {
      const res = await fetch('/api/v1/admin/credits/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: selectedWorkspaceId,
          amount: parseInt(adjustmentAmount),
          reason: adjustmentReason.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Adjustment failed');

      setIsAdjustModalOpen(false);
      setAdjustmentAmount('');
      setAdjustmentReason('');
      loadAdmin();
    } catch (err: any) {
      setAdjustError(err.message);
    } finally {
      setAdjusting(false);
    }
  };

  const handleSaveRate = async (rateId: string) => {
    try {
      const res = await fetch('/api/v1/admin/rates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rateId,
          creditsPerTarget: parseInt(editingRateVal),
        }),
      });
      if (res.ok) {
        setEditingRateId(null);
        loadAdmin();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="py-12 text-center text-xs text-slate-400">Loading platform admin controls...</div>
      </AppShell>
    );
  }

  const stats = data?.stats;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-indigo-600" />
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Platform Administration</h1>
              <Badge variant="info" size="sm">Admin Only</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Cross-tenant reconciliation, financial ledgers, rate card management, and audit inspection.
            </p>
          </div>

          <button
            onClick={() => setIsAdjustModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded shadow-xs transition-colors"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Manual Credit Adjustment</span>
          </button>
        </div>

        {/* Global Financial Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Gross Platform Revenue
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              ₹{(stats?.totalGrossRevenueRupees || 0).toLocaleString('en-IN')}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">From verified paid orders</span>
          </div>

          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Total Credits Sold
            </span>
            <div className="text-2xl font-bold text-indigo-600 mt-1">
              {(stats?.totalCreditsSold || 0).toLocaleString()}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Purchased credit volume</span>
          </div>

          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Active Tenants / Workspaces
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {stats?.workspacesCount || 0}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              {stats?.usersCount || 0} registered users
            </span>
          </div>

          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Provider Health Status
            </span>
            <div className="text-lg font-bold text-emerald-600 mt-2 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Operational ({data?.providerHealth?.latencyMs || 2}ms)</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Amazon IN & Flipkart scraper</span>
          </div>
        </div>

        {/* Live Rate Card Configuration */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Configurable Marketplace Credit Rates</h3>
              <p className="text-xs text-slate-500">
                Adjust credit consumption rates live without code redeployment.
              </p>
            </div>
            <Badge variant="neutral" size="sm">{ratesData?.version || 'v1.0'}</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {ratesData?.rates?.map((rate: any) => {
              const isEditing = editingRateId === rate.id;
              return (
                <div key={rate.id} className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-bold text-slate-900 block">{rate.marketplace}</span>
                      <span className="text-[10px] text-slate-500">{rate.requestType}</span>
                    </div>
                    {isEditing ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={editingRateVal}
                          onChange={(e) => setEditingRateVal(e.target.value)}
                          className="w-14 px-1.5 py-0.5 text-xs border border-slate-300 rounded font-bold"
                        />
                        <button
                          onClick={() => handleSaveRate(rate.id)}
                          className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="text-base font-bold text-[#0052CC]">
                          {rate.creditsPerTarget} cr
                        </span>
                        <button
                          onClick={() => {
                            setEditingRateId(rate.id);
                            setEditingRateVal(rate.creditsPerTarget.toString());
                          }}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Est. Unit Cost: ₹{(rate.providerCostEstimateMinor / 100).toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Audit Logs Table */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Platform Security & Adjustment Audit Trail</h3>
            <span className="text-xs text-slate-500">Immutable admin records</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Workspace</th>
                  <th className="py-2.5 px-4">Actor</th>
                  <th className="py-2.5 px-4">Details / Audit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {data?.auditLogs?.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  data?.auditLogs?.map((log: any) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 text-slate-500 font-mono text-[11px]">
                        {new Date(log.createdAt).toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge variant="warning" size="sm">{log.action}</Badge>
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">
                        {log.workspace?.name || 'Platform'}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                        {log.actorType}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 max-w-sm truncate text-[11px]">
                        {log.afterJson}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Manual Credit Adjustment Modal */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title="Admin Manual Credit Adjustment"
        description="Grants or revokes tenant wallet credits. Mandatory audit reason required."
      >
        <form onSubmit={handleAdjustCredits} className="space-y-4 text-xs">
          {adjustError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-700">
              {adjustError}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Tenant Workspace *</label>
            <select
              value={selectedWorkspaceId}
              onChange={(e) => setSelectedWorkspaceId(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded focus:border-indigo-600 focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name} ({ws.availableCredits} cr currently)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Credit Amount (Positive to add, Negative to deduct) *
            </label>
            <input
              type="number"
              required
              placeholder="e.g. 500 or -200"
              value={adjustmentAmount}
              onChange={(e) => setAdjustmentAmount(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded focus:border-indigo-600 focus:outline-none font-bold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Mandatory Audit Reason / Support Case Reference *
            </label>
            <textarea
              required
              rows={2}
              placeholder="e.g. Compensation for customer ticket #4012; approved by ops lead."
              value={adjustmentReason}
              onChange={(e) => setAdjustmentReason(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdjustModalOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adjusting}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-semibold disabled:opacity-60"
            >
              {adjusting ? 'Committing...' : 'Commit Ledger Adjustment'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

