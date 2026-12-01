'use client';

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge, DataTable } from '@/components/ui';
import { CheckoutModal } from '@/components/billing/CheckoutModal';
import {
  Coins,
  CreditCard,
  PlusCircle,
  Download,
  FileText,
  ShieldCheck,
  Check,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from '@/components/ui/icons';

export default function BillingPage() {
  const [wallet, setWallet] = useState<any>(null);
  const [packs, setPacks] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'packs' | 'ledger' | 'invoices'>('packs');

  // Checkout modal
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [selectedPackId, setSelectedPackId] = useState<string | undefined>();
  const [exporting, setExporting] = useState<boolean>(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [wRes, pRes, lRes, iRes] = await Promise.all([
        fetch('/api/v1/billing/wallet'),
        fetch('/api/v1/billing/credit-packs'),
        fetch('/api/v1/billing/ledger?limit=100'),
        fetch('/api/v1/billing/invoices'),
      ]);

      const [wJson, pJson, lJson, iJson] = await Promise.all([
        wRes.json(),
        pRes.json(),
        lRes.json(),
        iRes.json(),
      ]);

      setWallet(wJson.data);
      setPacks(pJson.data || []);
      setLedger(lJson.data || []);
      setInvoices(iJson.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenBuy = (packId?: string) => {
    setSelectedPackId(packId);
    setIsCheckoutOpen(true);
  };

  const handleExportLedger = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/v1/exports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'ledger' }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `marketpulse-credit-ledger-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    } catch (e) {
      console.error(e);
    } finally {
      setExporting(false);
    }
  };

  const availableCredits = wallet?.availableCredits ?? 0;
  const reservedCredits = wallet?.reservedCredits ?? 0;
  const spentThisMonth = wallet?.spentThisMonth ?? 0;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Billing & Credit Wallet</h1>
            <p className="text-xs text-slate-500 mt-1">
              Prepaid fetch credits, atomic reservations, immutable ledger accounting, and tax invoices.
            </p>
          </div>

          <button
            onClick={() => handleOpenBuy()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Buy Credits</span>
          </button>
        </div>

        {/* Wallet Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Available Credits</span>
                <Coins className="w-4 h-4 text-[#0052CC]" />
              </div>
              <div className="text-3xl font-bold text-[#0052CC] mt-2">
                {availableCredits.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500 mt-1">Ready to spend on observation jobs</div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500">
                ~{Math.floor(availableCredits / 5)} Amazon / {availableCredits} Flipkart
              </span>
              <button
                onClick={() => handleOpenBuy()}
                className="font-semibold text-[#0052CC] hover:underline text-xs"
              >
                Top up &rarr;
              </button>
            </div>
          </div>

          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Reserved Credits</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-3xl font-bold text-slate-800 mt-2">
                {reservedCredits.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500 mt-1">Locked in queued or running jobs</div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
              Unused credits released back automatically on job completion
            </div>
          </div>

          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Settled This Month</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-bold text-slate-800 mt-2">
                {spentThisMonth.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500 mt-1">Actual billable successful observations</div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
              Failed fetches are never billed ($0 charge policy)
            </div>
          </div>
        </div>

        {/* 30-Day Auto-Expiration Policy & Expiring Alert Banner */}
        <div className="space-y-2">
          {wallet?.expiringSoonCredits > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Expiration Alert:</strong> You have <strong>{wallet.expiringSoonCredits.toLocaleString()} credits</strong> reaching their 30-day validity window in the next 5 days.
                </span>
              </div>
              <button
                onClick={() => handleOpenBuy()}
                className="text-[11px] font-bold text-[#0052CC] hover:underline shrink-0"
              >
                Top Up or Spend Now &rarr;
              </button>
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0052CC] shrink-0" />
              <span>
                <strong>Credit Validity Policy:</strong> Prepaid purchased credit packs never expire. Subscription and promotional bonus credits are valid for 30 days from grant date.
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">FIFO Credit Accounting</span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-slate-200 flex gap-6 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('packs')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'packs'
                ? 'border-[#0052CC] text-[#0052CC]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Credit Packs & Plans
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'ledger'
                ? 'border-[#0052CC] text-[#0052CC]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Immutable Credit Ledger ({ledger.length})
          </button>
          <button
            onClick={() => setActiveTab('invoices')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'invoices'
                ? 'border-[#0052CC] text-[#0052CC]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Tax Invoices & Receipts ({invoices.length})
          </button>
        </div>

        {/* Tab 1: Credit Packs */}
        {activeTab === 'packs' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Prepaid Credit Packs (Pay-As-You-Go)</h2>
              <p className="text-xs text-slate-500">Purchased credit packs never expire. No contracts or sales calls required.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {packs.map((pack) => (
                <div
                  key={pack.id}
                  className="bg-white rounded-lg border border-slate-200 shadow-xs p-4 flex flex-col justify-between hover:border-slate-300 transition-all text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 block text-sm">{pack.name}</span>
                    <div className="mt-2 text-2xl font-extrabold text-[#0052CC]">
                      {pack.priceFormatted}
                    </div>
                    <div className="mt-1 font-semibold text-slate-700">
                      {pack.credits.toLocaleString()} Credits
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {pack.effectiveRateFormatted}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-3 border-t border-slate-100 pt-2">
                      {pack.description}
                    </p>
                  </div>

                  <div className="mt-5">
                    <button
                      onClick={() => handleOpenBuy(pack.id)}
                      className="w-full py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white font-semibold rounded shadow-xs text-xs transition-colors"
                    >
                      Buy Pack
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Subscriptions Reference */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <h2 className="text-sm font-bold text-slate-900 mb-1">Monthly Subscription Plans</h2>
              <p className="text-xs text-slate-500 mb-4">
                Unlock higher limits, automated 24-hr schedules, multi-pincode tracking, and agency workspaces.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-bold text-base text-slate-900 block">Starter Plan</span>
                      <span className="text-slate-500 text-xs">For independent D2C sellers</span>
                    </div>
                    <span className="text-lg font-bold text-slate-900">₹1,499/mo</span>
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-slate-600">
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>1,000 monthly credits included</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>1 Workspace & 1 Pincode</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>72-hour automated schedule</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleOpenBuy()}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 font-semibold text-slate-800 rounded transition-colors"
                  >
                    Select Starter
                  </button>
                </div>

                <div className="bg-white p-5 rounded-lg border-2 border-[#0052CC] shadow-xs space-y-3 relative">
                  <div className="absolute -top-2.5 right-4 bg-[#0052CC] text-white font-bold text-[10px] uppercase px-2 py-0.5 rounded">
                    Popular
                  </div>
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-bold text-base text-slate-900 block">Growth Plan</span>
                      <span className="text-slate-500 text-xs">Growing brands & teams</span>
                    </div>
                    <span className="text-lg font-bold text-[#0052CC]">₹4,999/mo</span>
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-slate-600">
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>5,000 monthly credits included</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>3 Indian Pincodes</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Daily 24-hr automated schedule</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Action Center & Email alerts</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleOpenBuy()}
                    className="w-full py-2 bg-[#0052CC] hover:bg-[#0747A6] font-semibold text-white rounded transition-colors shadow-xs"
                  >
                    Subscribe to Growth
                  </button>
                </div>

                <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-bold text-base text-slate-900 block">Agency Plan</span>
                      <span className="text-slate-500 text-xs">Agencies managing client brands</span>
                    </div>
                    <span className="text-lg font-bold text-slate-900">₹12,999/mo</span>
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-slate-600">
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>15,000 monthly credits included</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>5 Client Workspaces</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>10 Indian Pincodes</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>6-hour frequency & white-label reports</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleOpenBuy()}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 font-semibold text-slate-800 rounded transition-colors"
                  >
                    Select Agency
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Immutable Credit Ledger */}
        {activeTab === 'ledger' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Audit-Verified Credit Ledger</h3>
                <p className="text-xs text-slate-500">Every wallet credit and debit has an immutable reference entry.</p>
              </div>

              <button
                onClick={handleExportLedger}
                disabled={exporting}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 font-semibold text-xs rounded hover:bg-slate-50 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>{exporting ? 'Exporting...' : 'Export Ledger (CSV)'}</span>
              </button>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden p-2">
              <DataTable
                emptyView="No transactions recorded yet."
                head={[
                  { key: 'date', content: 'Date & Time' },
                  { key: 'type', content: 'Entry Type' },
                  { key: 'amount', content: 'Amount' },
                  { key: 'balance', content: 'Balance After' },
                  { key: 'description', content: 'Description' },
                  { key: 'ref', content: 'Reference ID' },
                ]}
                rows={ledger.map((entry) => {
                  const isCredit = entry.amount > 0;
                  return {
                    key: entry.id,
                    cells: [
                      {
                        key: entry.createdAt,
                        content: (
                          <span className="text-slate-500 font-mono text-[11px]">
                            {new Date(entry.createdAt).toLocaleString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        ),
                      },
                      {
                        key: entry.entryType,
                        content: (
                          <Badge
                            variant={
                              entry.entryType === 'purchase' || entry.entryType === 'promotional_grant'
                                ? 'success'
                                : entry.entryType === 'release'
                                  ? 'warning'
                                  : entry.entryType === 'settlement'
                                    ? 'info'
                                    : entry.entryType === 'expiration'
                                      ? 'danger'
                                      : 'neutral'
                            }
                            size="sm"
                          >
                            {entry.entryType}
                          </Badge>
                        ),
                      },
                      {
                        key: entry.amount,
                        content: (
                          <span className={`font-bold ${isCredit ? 'text-emerald-700' : 'text-slate-800'}`}>
                            {isCredit ? `+${entry.amount}` : entry.amount} cr
                          </span>
                        ),
                      },
                      {
                        key: entry.balanceAfter,
                        content: (
                          <span className="font-semibold text-slate-900">{entry.balanceAfter} cr</span>
                        ),
                      },
                      {
                        key: `desc-${entry.id}`,
                        content: (
                          <span className="font-sans text-slate-600 max-w-xs truncate block">
                            {entry.description}
                          </span>
                        ),
                      },
                      {
                        key: entry.referenceId || entry.id,
                        content: (
                          <span className="text-slate-400 text-[10px] truncate max-w-[120px] block">
                            {entry.referenceId}
                          </span>
                        ),
                      },
                    ],
                  };
                })}
              />
            </div>
          </div>
        )}

        {/* Tab 3: Tax Invoices */}
        {activeTab === 'invoices' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">GST Tax Invoices & Order Receipts</h3>
              <p className="text-xs text-slate-500">Compliant server-generated tax breakdown (18% GST).</p>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden p-2">
              <DataTable
                emptyView="No invoices issued yet."
                head={[
                  { key: 'invoice', content: 'Invoice #' },
                  { key: 'issued', content: 'Date Issued' },
                  { key: 'billed', content: 'Billed To' },
                  { key: 'gstin', content: 'GSTIN' },
                  { key: 'credits', content: 'Credits Granted' },
                  { key: 'amount', content: 'Amount Paid' },
                  { key: 'tax', content: 'Tax Breakdown' },
                ]}
                rows={invoices.map((inv) => ({
                  key: inv.id,
                  cells: [
                    {
                      key: inv.invoiceNumber,
                      content: (
                        <span className="font-mono font-bold text-[#0052CC]">{inv.invoiceNumber}</span>
                      ),
                    },
                    {
                      key: inv.issuedAt,
                      content: (
                        <span className="font-mono text-slate-500 text-[11px]">
                          {new Date(inv.issuedAt).toLocaleDateString('en-IN')}
                        </span>
                      ),
                    },
                    {
                      key: inv.billingName,
                      content: <span className="font-medium text-slate-900">{inv.billingName}</span>,
                    },
                    {
                      key: inv.gstin || 'b2c',
                      content: (
                        <span className="font-mono text-[11px] text-slate-600">
                          {inv.gstin || 'Unregistered B2C'}
                        </span>
                      ),
                    },
                    {
                      key: inv.order.creditsGranted,
                      content: (
                        <span className="font-semibold text-emerald-700">
                          +{inv.order.creditsGranted} cr
                        </span>
                      ),
                    },
                    {
                      key: inv.order.totalFormatted,
                      content: <span className="font-bold text-slate-900">{inv.order.totalFormatted}</span>,
                    },
                    {
                      key: `tax-${inv.id}`,
                      content: (
                        <span className="text-slate-500 text-[11px]">
                          {inv.taxBreakdown?.rate || '18% GST included'}
                        </span>
                      ),
                    },
                  ],
                }))}
              />
            </div>
          </div>
        )}
      </div>

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        preselectedPackId={selectedPackId}
        onSuccess={() => loadData()}
      />
    </AppShell>
  );
}

