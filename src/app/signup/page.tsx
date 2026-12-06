'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Lock, Mail, User, Building, ArrowRight, Eye, EyeOff } from '@/components/ui/icons';
import { EmailDivider, GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { googleAuthErrorMessage } from '@/lib/google-auth-errors';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { PublicThemeCorner } from '@/components/theme/ThemeToggle';

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--mp-bg)]" />}>
      <SignupForm />
    </Suspense>
  );
}

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [profileState, setProfileState] = useState<'email' | 'checking' | 'google'>(
    params.get('google') === '1' ? 'checking' : 'email',
  );
  const googleMode = profileState === 'google';
  const shownError = error || googleAuthErrorMessage(params.get('error'));

  useEffect(() => {
    if (params.get('google') !== '1') return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/v1/auth/google/pending');
        if (cancelled) return;
        if (!res.ok) {
          setError('Google sign-up expired. Continue with Google again.');
          setProfileState('email');
          return;
        }
        const json = await res.json();
        setEmail(typeof json.data?.email === 'string' ? json.data.email : '');
        setName(typeof json.data?.name === 'string' ? json.data.name : '');
        setProfileState('google');
      } catch {
        if (cancelled) return;
        setError('Google sign-up expired. Continue with Google again.');
        setProfileState('email');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(googleMode ? '/api/v1/auth/google/complete' : '/api/v1/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          googleMode
            ? { name: name.trim(), workspaceName: workspaceName.trim() }
            : {
                name: name.trim(),
                email: email.trim(),
                password,
                workspaceName: workspaceName.trim() || undefined,
              },
        ),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Registration failed');
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PublicThemeCorner />
      <div className="min-h-screen bg-[var(--mp-bg)] grid content-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-4">
          <BrandLogo size="lg" href="/" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          {profileState === 'email' ? 'Create your account & workspace' : 'Finish your account'}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {profileState === 'email'
            ? 'Get 50 complimentary preview credits upon signup.'
            : 'This Google account is new. Add your name and workspace to continue.'}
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

          {profileState === 'checking' && (
            <p className="text-slate-500">Checking your Google account...</p>
          )}

          {profileState === 'email' && (
            <>
              <GoogleSignInButton from="signup" />
              <EmailDivider />
            </>
          )}

          {profileState !== 'checking' && (
          <form onSubmit={handleSignup} className="grid gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Your Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Vikram Mehta"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#0052CC]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Work Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  readOnly={googleMode}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vikram@brandname.in"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#0052CC] read-only:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Brand or Organization Name *</label>
              <div className="relative">
                <Building className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  autoComplete="organization"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="e.g. Acme Consumer Brands"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#0052CC]"
                />
              </div>
            </div>

            {!googleMode && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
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
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-60 text-white font-bold rounded shadow-xs text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                {loading ? 'Creating Workspace...' : googleMode ? 'Save details & start free' : 'Create Workspace & Start Free'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
          )}

          <div className="mt-5 text-center text-slate-500 text-[11px]">
            Already have an account?{' '}
            <Link href="/login" className="text-[#0052CC] font-bold hover:underline">
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

