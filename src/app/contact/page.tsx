'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  MessageSquare,
  HelpCircle,
} from 'lucide-react';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Custom Volume / Enterprise Inquiry',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to send message. Please try again.');
      }

      setSuccess(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: 'Custom Volume / Enterprise Inquiry',
        message: '',
      });
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-slate-800 flex flex-col font-sans selection:bg-[#DEEBFF] selection:text-[#0052CC]">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-40">
        <BrandLogo size="md" href="/" />

        <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-600">
          <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
          <Link href="/#features" className="hover:text-slate-900 transition-colors">Features</Link>
          <Link href="/#calculator" className="hover:text-slate-900 transition-colors">Cost Calculator</Link>
          <Link href="/#pricing" className="hover:text-slate-900 transition-colors">Pricing (₹99+)</Link>
          <Link href="/contact" className="text-[#0052CC] font-bold">Contact Us</Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded transition-colors"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors shadow-xs"
          >
            Start Free
          </Link>
        </div>
      </header>

      {/* Main Hero & Form Container */}
      <main className="flex-1 py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full">
        {/* Page Title */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DEEBFF] text-[#0052CC] text-xs font-bold uppercase tracking-wider">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Direct Founder & Engineering Support</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            We are here to help you dominate your marketplaces
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Have questions about high-volume ASIN tracking, pincode logistics simulation, custom integrations, or billing? Reach out and we will respond within 24 hours.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Contact Form (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
              <span>Send us a message</span>
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Fill in your details below and our team will get back to you promptly.
            </p>

            {success && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-3 animate-in fade-in">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-sm">Message Sent Successfully!</div>
                  <div>Thank you for reaching out. Your inquiry has been forwarded directly to our team at <strong>abhishekmauryareck@gmail.com</strong>. We will get back to you within 24 hours.</div>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 animate-in fade-in">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Submission Failed</div>
                  <div>{error}</div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">
                    Your Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:border-[#0052CC] focus:ring-1 focus:ring-[#0052CC] outline-none text-slate-900 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">
                    Work Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="rahul@brand.com"
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:border-[#0052CC] focus:ring-1 focus:ring-[#0052CC] outline-none text-slate-900 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">
                    Phone / WhatsApp <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:border-[#0052CC] focus:ring-1 focus:ring-[#0052CC] outline-none text-slate-900 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">
                    Inquiry Topic
                  </label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:border-[#0052CC] focus:ring-1 focus:ring-[#0052CC] outline-none text-slate-900 bg-white transition-colors"
                  >
                    <option value="Custom Volume / Enterprise Inquiry">Custom Volume / Enterprise Inquiry</option>
                    <option value="Pincode Logistics & Delivery Setup">Pincode Logistics & Delivery Setup</option>
                    <option value="API Access & Automated Exports">API Access & Automated Exports</option>
                    <option value="UPI / GST Invoice / Billing Inquiry">UPI / GST Invoice / Billing Inquiry</option>
                    <option value="General Question / Feedback">General Question / Feedback</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">
                  Your Message <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={5}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Tell us about the products, marketplaces (Amazon/Flipkart), or specific requirements you have..."
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:border-[#0052CC] focus:ring-1 focus:ring-[#0052CC] outline-none text-slate-900 transition-colors resize-y"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-xs"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Sending Message...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Message</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right: Info, Guarantees & FAQ (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Quick Contact Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Direct Contact Channels</h3>

              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <Mail className="w-4 h-4 text-[#0052CC] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">Email Support</div>
                    <a
                      href="mailto:abhishekmauryareck@gmail.com"
                      className="text-[#0052CC] hover:underline font-medium break-all"
                    >
                      abhishekmauryareck@gmail.com
                    </a>
                    <div className="text-[11px] text-slate-500 mt-0.5">Response within 24 hours</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <Clock className="w-4 h-4 text-[#0052CC] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">Operational Hours</div>
                    <div className="text-slate-700">Monday – Saturday</div>
                    <div className="text-[11px] text-slate-500">9:30 AM – 7:30 PM IST</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <MapPin className="w-4 h-4 text-[#0052CC] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">Headquarters</div>
                    <div className="text-slate-700">Bengaluru, Karnataka, India</div>
                    <div className="text-[11px] text-slate-500">Serving e-commerce brands across India</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Guarantees Box */}
            <div className="bg-gradient-to-br from-[#0747A6] to-[#0052CC] text-white rounded-2xl p-6 shadow-md space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <ShieldCheck className="w-5 h-5 text-emerald-300" />
                <span>Our E-Commerce Guarantees</span>
              </div>
              <ul className="text-xs space-y-2 text-blue-100 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-300 font-bold">✓</span>
                  <span><strong>Zero-Waste Billing:</strong> Unresolved scrapes are automatically refunded 100% back to your credit wallet.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-300 font-bold">✓</span>
                  <span><strong>18% GST Compliant:</strong> Instant downloadable tax invoices with your business GSTIN for input credit.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-300 font-bold">✓</span>
                  <span><strong>No Monthly Lock-in:</strong> Top up with UPI or QR starting at ₹99 anytime you need fresh data.</span>
                </li>
              </ul>
              <div className="pt-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-white text-[#0052CC] px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors shadow-xs"
                >
                  <span>Create Free Account</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 px-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <BrandLogo size="sm" href="/" />
            <div className="text-[11px] text-slate-400 mt-1">
              Competitor Intelligence & Revenue Action Platform for Indian E-Commerce
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px]">
            <Link href="/terms" className="hover:text-slate-800">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-slate-800">Privacy Policy</Link>
            <Link href="/refund-policy" className="hover:text-slate-800">Refund Policy</Link>
            <Link href="/contact" className="text-[#0052CC] font-bold">Contact Us</Link>
          </div>

          <div className="text-[11px] text-slate-400">
            © {new Date().getFullYear()} MarketPulse AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
