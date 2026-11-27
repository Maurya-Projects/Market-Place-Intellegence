'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import {
  Zap,
  CheckCircle,
  XCircle,
  Eye,
  AlertTriangle,
  TrendingDown,
  ShieldCheck,
  Package,
} from 'lucide-react';

export default function ActionCenterPage() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterStatus, setFilterStatus] = useState<string>('new');

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const url = new URL('/api/v1/actions', window.location.origin);
      if (filterStatus !== 'ALL') url.searchParams.set('status', filterStatus);

      const res = await fetch(url.toString());
      const json = await res.json();
      setAlerts(json.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [filterStatus]);

  const handleAction = async (id: string, action: 'acknowledge' | 'resolve' | 'dismiss') => {
    try {
      await fetch(`/api/v1/actions/${id}/${action}`, { method: 'POST' });
      loadAlerts();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Revenue Action Center</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Automated commercial recommendations triggered by competitor price drops, stockouts, and review shifts.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Filter Status:</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white font-medium text-slate-800 focus:outline-none"
            >
              <option value="new">New Actions</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
              <option value="ALL">All Actions</option>
            </select>
          </div>
        </div>

        {/* Action Center Policy Banner */}
        <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-lg flex items-start gap-2.5 text-xs text-blue-900">
          <ShieldCheck className="w-4 h-4 text-[#0052CC] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Human-In-The-Loop Pricing Protection:</span> Recommendations are strictly
            informational and never automatically change your marketplace selling prices. All actions require manual team confirmation and respect your configured price floors.
          </div>
        </div>

        {/* Alerts Grid */}
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
              Evaluating intelligence rules...
            </div>
          ) : alerts.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-lg border border-slate-200 text-xs text-slate-400">
              <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <div className="font-semibold text-slate-700">All clear! No open commercial alerts.</div>
              <p className="text-slate-400 mt-1">
                Your monitored products have no detected competitor undercuts or stockouts.
              </p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Badge
                      variant={
                        alert.severity === 'high'
                          ? 'danger'
                          : alert.severity === 'medium'
                          ? 'warning'
                          : 'neutral'
                      }
                    >
                      {alert.alertType.replace('_', ' ')}
                    </Badge>
                    <h3 className="font-bold text-sm text-slate-900">{alert.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span>
                      Detected:{' '}
                      {new Date(alert.createdAt).toLocaleString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <Badge variant={alert.status === 'new' ? 'danger' : 'neutral'} size="sm">
                      {alert.status.toUpperCase()}
                    </Badge>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{alert.message}</p>

                {/* Evidence metadata */}
                {alert.evidence && (
                  <div className="bg-slate-50 p-3 rounded border border-slate-200 text-[11px] grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">
                    {alert.evidence.ourPrice && (
                      <div>
                        <span className="text-slate-400 block">Our Price</span>
                        <span className="font-bold">₹{alert.evidence.ourPrice}</span>
                      </div>
                    )}
                    {alert.evidence.competitorPrice && (
                      <div>
                        <span className="text-slate-400 block">Competitor Price</span>
                        <span className="font-bold text-rose-600">₹{alert.evidence.competitorPrice}</span>
                      </div>
                    )}
                    {alert.evidence.difference !== undefined && (
                      <div>
                        <span className="text-slate-400 block">Difference</span>
                        <span className="font-bold text-rose-600">
                          -₹{Math.abs(alert.evidence.difference)} ({alert.evidence.diffPct}%)
                        </span>
                      </div>
                    )}
                    {alert.evidence.pincode && (
                      <div>
                        <span className="text-slate-400 block">Observed Pincode</span>
                        <span className="font-mono font-medium">{alert.evidence.pincode}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Recommended Action */}
                <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded text-xs text-amber-900">
                  <span className="font-bold text-amber-950">Recommended Action: </span>
                  {alert.recommendedAction}
                </div>

                {/* Card Controls */}
                <div className="pt-2 flex items-center justify-between">
                  {alert.product ? (
                    <Link
                      href={`/dashboard/products/${alert.product.id || ''}`}
                      className="text-xs text-[#0052CC] font-semibold hover:underline"
                    >
                      View Product Snapshot &rarr;
                    </Link>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2">
                    {alert.status === 'new' && (
                      <button
                        onClick={() => handleAction(alert.id, 'acknowledge')}
                        className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded"
                      >
                        Acknowledge
                      </button>
                    )}
                    {alert.status !== 'resolved' && (
                      <button
                        onClick={() => handleAction(alert.id, 'resolve')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded shadow-2xs"
                      >
                        Mark Resolved
                      </button>
                    )}
                    {alert.status !== 'dismissed' && (
                      <button
                        onClick={() => handleAction(alert.id, 'dismiss')}
                        className="px-3 py-1.5 text-slate-400 hover:text-slate-600 text-xs"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}

