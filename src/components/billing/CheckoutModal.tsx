'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import {
  CreditCard,
  CheckCircle2,
  ShieldCheck,
  Zap,
  AlertCircle,
  QrCode,
  Smartphone,
  Building,
  RefreshCw,
  Download,
} from '@/components/ui/icons';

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
  const [paidOrderId, setPaidOrderId] = useState<string | null>(null);

  // Payment mode toggle: Razorpay Standard Modal vs Instant Sandbox
  const [checkoutMode, setCheckoutMode] = useState<'razorpay' | 'sandbox'>('razorpay');

  // Billing form
  const [gstin, setGstin] = useState('');
  const [billingName, setBillingName] = useState('');
  const [billingEmail, setBillingEmail] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPaymentSuccess(false);
      setError(null);
      setPaidOrderId(null);

      // Fetch credit packs and user session for billing prefill
      Promise.all([fetch('/api/v1/billing/credit-packs'), fetch('/api/v1/auth/me')])
        .then(async ([packsRes, authRes]) => {
          const packsJson = await packsRes.json();
          const authJson = await authRes.json();

          if (packsJson.data) {
            setPacks(packsJson.data);
            if (preselectedPackId) {
              setSelectedPackId(preselectedPackId);
            } else if (packsJson.data.length > 1) {
              setSelectedPackId(packsJson.data[1].id); // Default to Basic
            } else if (packsJson.data.length > 0) {
              setSelectedPackId(packsJson.data[0].id);
            }
          }

          if (authJson.data?.user) {
            setBillingName(authJson.data.user.name || '');
            setBillingEmail(authJson.data.user.email || '');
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

  // Handle Checkout Execution
  const handleProceedToPayment = async () => {
    if (!selectedPack) return;
    setPaying(true);
    setError(null);

    try {
      // 1. Create order on backend
      const checkoutRes = await fetch('/api/v1/payments/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packId: selectedPack.id,
          billingDetails: {
            name: billingName || 'Marketplace Seller',
            email: billingEmail || 'billing@example.com',
            gstin: gstin.trim() || undefined,
          },
        }),
      });

      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok) {
        throw new Error(checkoutData.error?.message || 'Failed to initialize payment order');
      }

      const orderData = checkoutData.data;
      setPaidOrderId(orderData.orderId);

      if (checkoutMode === 'razorpay' && !orderData.keyId.includes('demo')) {
        if (typeof window === 'undefined' || !(window as any).Razorpay) {
          throw new Error('Razorpay checkout is still loading. Please try again in a moment.');
        }
        // Launch official Razorpay standard popup
        const options = {
          key: orderData.keyId,
          amount: orderData.amountMinor,
          currency: orderData.currency || 'INR',
          name: 'MarketPulse AI',
          description: `${orderData.creditsToGrant.toLocaleString()} Fetch Credits (${orderData.itemName})`,
          order_id: orderData.providerOrderId,
          prefill: {
            name: billingName || 'Marketplace Seller',
            email: billingEmail || 'seller@brand.in',
            contact: '9999999999',
          },
          theme: {
            color: '#0052CC',
          },
          handler: async function (response: any) {
            // Server-authoritative verification of signature
            try {
              const verifyRes = await fetch('/api/v1/payments/verify-checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  internalOrderId: orderData.orderId,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                }),
              });

              const verifyJson = await verifyRes.json();
              if (!verifyRes.ok) {
                throw new Error(verifyJson.error?.message || 'Payment verification failed on server');
              }

              setCreditsAdded(verifyJson.data.creditsGranted);
              setPaymentSuccess(true);
              if (onSuccess) onSuccess();
            } catch (vErr: any) {
              setError(vErr.message);
            } finally {
              setPaying(false);
            }
          },
          modal: {
            ondismiss: function () {
              setPaying(false);
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', function (resp: any) {
          setError(resp.error?.description || 'Payment failed at gateway');
          setPaying(false);
        });
        rzp.open();
      } else {
        // Sandbox Simulation Mode (Verifies genuine HMAC-SHA256 signature on backend)
        const payRes = await fetch('/api/v1/payments/simulate-sandbox-pay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: orderData.orderId }),
        });

        const payData = await payRes.json();
        if (!payRes.ok) {
          throw new Error(payData.error?.message || 'Payment verification failed');
        }

        setCreditsAdded(payData.data.creditsGranted);
        setPaymentSuccess(true);
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      setError(err.message || 'Payment processing failed');
      setPaying(false);
    } finally {
      if (checkoutMode === 'sandbox') {
        setPaying(false);
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={paymentSuccess ? 'Payment Successful & Credits Added' : 'Checkout & Add Fetch Credits'}
      description={
        paymentSuccess
          ? 'Your transaction has been cryptographically verified and posted to the ledger.'
          : '100% transparent pricing. Purchased credit packs never expire. Failed fetches are never billed.'
      }
      maxWidth="lg"
    >
      {paymentSuccess ? (
        <div className="text-center py-6 space-y-4">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <h4 className="text-xl font-bold text-slate-900">
              +{creditsAdded.toLocaleString()} Credits Granted!
            </h4>
            <p className="text-xs text-slate-600 mt-1.5 max-w-sm mx-auto">
              Order confirmed and verified via server-side HMAC signature. Your wallet balance has been updated in the immutable ledger.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg max-w-sm mx-auto text-xs text-slate-700 flex items-center justify-between">
            <span className="font-semibold">Tax Invoice Generated:</span>
            <span className="font-mono text-[#0052CC] font-bold">18% GST Compliant</span>
          </div>

          <div className="pt-3 flex justify-center gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded shadow-xs transition-colors"
            >
              Start Marketplace Fetches
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Credit Pack Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              1. Select Credit Pack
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
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-[#0052CC] bg-[#DEEBFF]/30 ring-1 ring-[#0052CC]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-semibold text-xs text-slate-900">{pack.name}</span>
                        <span className="font-bold text-xs text-[#0052CC]">{pack.priceFormatted}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge variant="info" size="sm">
                          {pack.credits.toLocaleString()} Credits
                        </Badge>
                        <span className="text-[11px] text-slate-500">{pack.effectiveRateFormatted}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1.5 line-clamp-1">{pack.description}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Billing & Tax Details */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              2. Billing & Tax Invoice Details
            </label>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="text"
                    placeholder="Legal / Business Name *"
                    value={billingName}
                    onChange={(e) => setBillingName(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#0052CC]"
                  />
                </div>
                <div>
                  <input
                    type="email"
                    placeholder="Billing Email *"
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#0052CC]"
                  />
                </div>
              </div>
              <div>
                <input
                  type="text"
                  placeholder="GSTIN (Optional, e.g. 29AAAAA0000A1Z5)"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono uppercase focus:outline-none focus:border-[#0052CC]"
                />
              </div>
            </div>
          </div>

          {/* 3. Payment Gateway Mode Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              3. Payment Gateway
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div
                onClick={() => setCheckoutMode('razorpay')}
                className={`p-2.5 rounded-lg border cursor-pointer flex items-center gap-2.5 transition-all ${
                  checkoutMode === 'razorpay'
                    ? 'border-[#0052CC] bg-[#DEEBFF]/30 font-semibold text-slate-900 ring-1 ring-[#0052CC]'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <Smartphone className="w-4 h-4 text-[#0052CC] shrink-0" />
                <div>
                  <div className="text-xs font-bold text-slate-900">Razorpay Gateway</div>
                  <div className="text-[10px] text-slate-500">UPI, QR, Cards, NetBanking</div>
                </div>
              </div>

              <div
                onClick={() => setCheckoutMode('sandbox')}
                className={`p-2.5 rounded-lg border cursor-pointer flex items-center gap-2.5 transition-all ${
                  checkoutMode === 'sandbox'
                    ? 'border-[#0052CC] bg-[#DEEBFF]/30 font-semibold text-slate-900 ring-1 ring-[#0052CC]'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-slate-900">Test Simulator</div>
                  <div className="text-[10px] text-slate-500">Instant Signed HMAC Test</div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Order Summary with 18% GST */}
          {selectedPack && (
            <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal ({selectedPack.name})</span>
                <span className="font-semibold text-slate-900">
                  ₹{(subtotalMinor / 100).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>GST (18% - 9% CGST + 9% SGST)</span>
                <span>₹{(taxMinor / 100).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total Amount Payable</span>
                <span className="text-[#0052CC]">₹{(totalMinor / 100).toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          {/* 5. Checkout CTA */}
          <div className="pt-2">
            <button
              onClick={handleProceedToPayment}
              disabled={paying || !selectedPack}
              className="w-full py-2.5 bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-60 text-white text-xs font-bold rounded shadow-xs flex items-center justify-center gap-2 transition-colors"
            >
              {paying ? (
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing Payment via Gateway...</span>
                </div>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>
                    Pay ₹{(totalMinor / 100).toLocaleString('en-IN')} & Grant{' '}
                    {selectedPack?.credits.toLocaleString()} Credits
                  </span>
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-2 mt-2 text-[10px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Razorpay Verified • Signed Webhook Accounting • Zero-Charge on Scrape Failure</span>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
