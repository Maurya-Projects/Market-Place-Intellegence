'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import {
  Clock,
  Play,
  CheckCircle,
  AlertCircle,
  XCircle,
  RefreshCw,
  Coins,
  ArrowRight,
} from 'lucide-react';

export default function JobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/scrape-jobs?limit=50');
      const json = await res.json();
      setJobs(json.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const openJobDetails = async (jobId: string) => {
    setDetailsLoading(true);
    try {
      const res = await fetch(`/api/v1/scrape-jobs/${jobId}`);
      const json = await res.json();
      setSelectedJob(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleCancelJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to cancel this job? Unperformed targets will be released immediately.')) {
      return;
    }
    try {
      await fetch(`/api/v1/scrape-jobs/${jobId}/cancel`, { method: 'POST' });
      loadJobs();
      if (selectedJob?.id === jobId) {
        openJobDetails(jobId);
      }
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
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Scrape Jobs & Settlement History</h1>
            <p className="text-xs text-slate-500 mt-1">
              Audit log of all marketplace observation runs, target successes, and atomic credit settlements.
            </p>
          </div>

          <Link
            href="/dashboard/fetch"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded shadow-xs transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>New Fetch Job</span>
          </Link>
        </div>

        {/* Jobs Table */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Job ID</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Targets</th>
                  <th className="py-3 px-4">Credits Reserved</th>
                  <th className="py-3 px-4">Settled (Billed)</th>
                  <th className="py-3 px-4">Released (Returned)</th>
                  <th className="py-3 px-4 text-right">Drilldown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      Loading scrape jobs...
                    </td>
                  </tr>
                ) : jobs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No jobs recorded yet.{' '}
                      <Link href="/dashboard/fetch" className="text-[#0052CC] font-semibold underline">
                        Run your first fetch
                      </Link>
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {job.id}
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                        {new Date(job.createdAt).toLocaleString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            job.status === 'completed'
                              ? 'success'
                              : job.status === 'partial'
                              ? 'warning'
                              : job.status === 'failed' || job.status === 'cancelled'
                              ? 'danger'
                              : 'info'
                          }
                          size="sm"
                        >
                          {job.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900">{job.successCount}</span>
                        <span className="text-slate-400"> / {job.uniqueTargets} success</span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {job.creditsEstimated} cr
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-700">
                        {job.creditsSettled} cr
                      </td>
                      <td className="py-3 px-4 font-medium text-amber-700">
                        {job.creditsReleased > 0 ? `+${job.creditsReleased} cr returned` : '0 cr'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openJobDetails(job.id)}
                          className="text-[#0052CC] font-semibold hover:underline"
                        >
                          View Details &rarr;
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Job Details Modal */}
      <Modal
        isOpen={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Job Audit Drilldown: ${selectedJob.id}` : 'Job Details'}
        description="Itemized targets, provider latency, HTTP responses, and credit settlement."
        maxWidth="2xl"
      >
        {selectedJob && (
          <div className="space-y-4 text-xs">
            {/* Summary cards */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                <span className="text-[10px] text-slate-400 block uppercase">Status</span>
                <span className="font-bold text-slate-900 uppercase">{selectedJob.status}</span>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                <span className="text-[10px] text-slate-400 block uppercase">Reserved</span>
                <span className="font-bold text-slate-900">{selectedJob.creditsEstimated} cr</span>
              </div>
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-emerald-800">
                <span className="text-[10px] text-emerald-600 block uppercase">Billed</span>
                <span className="font-bold">{selectedJob.creditsSettled} cr</span>
              </div>
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-amber-800">
                <span className="text-[10px] text-amber-600 block uppercase">Released Back</span>
                <span className="font-bold">{selectedJob.creditsReleased} cr</span>
              </div>
            </div>

            {/* Items list */}
            <div>
              <h4 className="font-bold text-slate-800 mb-2">Target Items ({selectedJob.items?.length || 0})</h4>
              <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto border border-slate-200 rounded">
                {selectedJob.items?.map((it: any) => (
                  <div key={it.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                        <Badge variant={it.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                          {it.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}
                        </Badge>
                        <span className="font-mono">{it.identifier}</span>
                        <span className="text-slate-400 font-normal">PIN: {it.pincode}</span>
                      </div>
                      {it.errorMessageSafe && (
                        <div className="text-[11px] text-rose-600 mt-0.5">{it.errorMessageSafe}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-500">
                        Cost: {it.creditsSettled} cr
                      </span>
                      <Badge
                        variant={it.status === 'succeeded' ? 'success' : it.status === 'failed' ? 'danger' : 'info'}
                        size="sm"
                      >
                        {it.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cancel option if still running or queued */}
            {(selectedJob.status === 'queued' || selectedJob.status === 'running') && (
              <div className="pt-2 flex justify-between items-center border-t border-slate-200">
                <span className="text-slate-500 text-[11px]">Job is currently active</span>
                <button
                  onClick={() => handleCancelJob(selectedJob.id)}
                  className="px-3 py-1.5 bg-rose-600 text-white rounded text-xs font-semibold hover:bg-rose-700"
                >
                  Cancel Job & Release Unfinished Targets
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AppShell>
  );
}

