'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { CreditCard, CheckCircle2, ShieldCheck, Zap, AlertCircle } from 'lucide-react';

interface Pack {
  id: string;
  name: string;
  credits: number;
  priceMinor: number;
  priceFormatted: string;
  effectiveRateFormatted: string;
  description: string;
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  preselectedPackId?: string;
}

export function CheckoutModal({
  isOpen,
  onClose,
  onSuccess,
  preselectedPackId,
}: CheckoutModalProps) {
  const [packs, setPacks] = useState<Pack[]>([]);
  const [selectedPackId, setSelectedPackId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [paying, setPaying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<boolean>(false);
  const [creditsAdded, setCreditsAdded] = useState<number>(0);

  // Billing form
  const [gstin, setGstin] = useState('');
  const [billingName, setBillingName] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPaymentSuccess(false);
      setError(null);
      fetch('/api/v1/billing/credit-packs')
        .then((res) => res.json())
        .then((json) => {
          if (json.data) {
            setPacks(json.data);
            if (preselectedPackId) {
              setSelectedPackId(preselectedPackId);
            } else if (json.data.length > 1) {
              setSelectedPackId(json.data[1].id); // Default to Basic pack
            } else if (json.data.length > 0) {
              setSelectedPackId(json.data[0].id);
            }
          }
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isOpen, preselectedPackId]);

  const selectedPack = packs.find((p) => p.id === selectedPackId);
  const subtotalMinor = selectedPack ? selectedPack.priceMinor : 0;
  const taxMinor = Math.round(subtotalMinor * 0.18);
  const totalMinor = subtotalMinor + taxMinor;

  const handleCheckoutAndPay = async () => {
    if (!selectedPack) return;
    setPaying(true);
    setError(null);

    try {
      // 1. Create checkout order on backend
      const checkoutRes = await fetch('/api/v1/payments/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packId: selectedPack.id,
          billingDetails: {
            name: billingName || 'Acme Seller',
            gstin: gstin.trim() || undefined,
          },
        }),
      });

      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok) throw new Error(checkoutData.error?.message || 'Failed to initialize order');

      const orderId = checkoutData.data.orderId;

      // 2. Simulate payment completion in sandbox with genuine HMAC-SHA256 signature verification
      const payRes = await fetch('/api/v1/payments/simulate-sandbox-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });

      const payData = await payRes.json();
      if (!payRes.ok) throw new Error(payData.error?.message || 'Payment simulation failed');

      setCreditsAdded(payData.data.creditsGranted);
      setPaymentSuccess(true);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Payment processing failed');
    } finally {
      setPaying(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={paymentSuccess ? 'Payment Successful' : 'Buy Fetch Credits'}
      description={
        paymentSuccess
          ? 'Your wallet has been credited and verified.'
          : 'Credits never expire. Only successful fetches are billed.'
      }
      maxWidth="lg"
    >
      {paymentSuccess ? (
        <div className="text-center py-6">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-200">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h4 className="text-lg font-bold text-slate-900">
            +{creditsAdded.toLocaleString()} Credits Added to Wallet!
          </h4>
          <p className="text-sm text-slate-600 mt-2 max-w-sm mx-auto">
            Your transaction has been recorded in the immutable credit ledger. You can now execute marketplace observation jobs.
          </p>

          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-[#0052CC] hover:bg-[#0747A6] text-white text-sm font-semibold rounded shadow-sm transition-colors"
            >
              Start Fetching Data
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Pack Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Select Credit Pack
            </label>
            {loading ? (
              <div className="p-4 text-center text-xs text-slate-400">Loading packs...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {packs.map((pack) => {
                  const isSelected = pack.id === selectedPackId;
                  return (
                    <div
                      key={pack.id}
                      onClick={() => setSelectedPackId(pack.id)}
                      className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-[#0052CC] bg-[#DEEBFF]/30 ring-1 ring-[#0052CC]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-semibold text-sm text-slate-900">{pack.name}</span>
                        <span className="font-bold text-sm text-[#0052CC]">{pack.priceFormatted}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge variant="info" size="sm">
                          {pack.credits.toLocaleString()} Credits
                        </Badge>
                        <span className="text-[11px] text-slate-500">{pack.effectiveRateFormatted}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-2 line-clamp-1">{pack.description}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Billing Info */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-3">
            <span className="text-xs font-semibold text-slate-700">Billing & Tax Invoice (Optional)</span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <input
                  type="text"
                  placeholder="Business / Legal Name"
                  value={billingName}
                  onChange={(e) => setBillingName(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#0052CC]"
                />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="GSTIN (e.g. 29AAAAA0000A1Z5)"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#0052CC]"
                />
              </div>
            </div>
          </div>

          {/* Order Summary */}
          {selectedPack && (
            <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal ({selectedPack.name})</span>
                <span className="font-medium text-slate-900">
                  ₹{(subtotalMinor / 100).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>GST (18% CGST + SGST)</span>
                <span>₹{(taxMinor / 100).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total Payable</span>
                <span className="text-[#0052CC]">₹{(totalMinor / 100).toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          {/* Checkout CTA */}
          <div className="pt-2">
            <button
              onClick={handleCheckoutAndPay}
              disabled={paying || !selectedPack}
              className="w-full py-2.5 bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-60 text-white text-sm font-semibold rounded shadow-sm flex items-center justify-center gap-2 transition-colors"
            >
              {paying ? (
                <span>Verifying Payment...</span>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Pay ₹{(totalMinor / 100).toLocaleString('en-IN')} & Add Credits</span>
                </>
              )}
            </button>
            <div className="flex items-center justify-center gap-2 mt-2.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Razorpay Verified Sandbox Gateway • 100% Guaranteed Settlement</span>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
