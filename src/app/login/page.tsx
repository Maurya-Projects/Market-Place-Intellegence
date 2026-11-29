'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { EmailDivider, GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { googleAuthErrorMessage } from '@/lib/google-auth-errors';

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F5F7]" />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const shownError = error || googleAuthErrorMessage(params.get('error'));

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Login failed');
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePrefillDemo = () => {
    setEmail('demo@marketpulse.ai');
    setPassword('Password123!');
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2 mb-4">
          <div className="w-10 h-10 rounded-lg bg-[#0052CC] text-white flex items-center justify-center font-bold text-base tracking-tighter">
            MP
          </div>
          <span className="font-extrabold text-xl text-slate-900 tracking-tight">MarketPulse AI</span>
        </Link>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          Log in to your workspace
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Indian Marketplace Competitor Intelligence Platform
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-xl sm:px-10 text-xs">
          {shownError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{shownError}</span>
            </div>
          )}

          <GoogleSignInButton from="login" />
          <EmailDivider />

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#0052CC]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-9 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#0052CC]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-60 text-white font-bold rounded shadow-xs text-xs flex items-center justify-center gap-1.5 transition-colors mt-2"
            >
              {loading ? 'Authenticating...' : 'Log In to Workspace'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {process.env.NODE_ENV !== 'production' && (
            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={handlePrefillDemo}
                className="px-3 py-1.5 bg-[#DEEBFF] text-[#0052CC] hover:bg-[#B3D4FF] rounded text-[11px] font-bold transition-colors inline-flex items-center gap-1"
              >
                <span>⚡ Click to Fill Demo Admin Credentials</span>
              </button>
            </div>
          )}

          <div className="mt-4 text-center text-slate-500 text-[11px]">
            Don't have an account yet?{' '}
            <Link href="/signup" className="text-[#0052CC] font-bold hover:underline">
              Sign up free
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

