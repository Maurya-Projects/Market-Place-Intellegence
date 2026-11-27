'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  TrendingUp,
  Zap,
  Clock,
  MessageSquare,
  CreditCard,
  Settings,
  ShieldAlert,
  ChevronDown,
  PlusCircle,
  LogOut,
  RefreshCw,
  Coins,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { CheckoutModal } from '../billing/CheckoutModal';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [workspace, setWorkspace] = useState<any>(null);
  const [allWorkspaces, setAllWorkspaces] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [workspaceDropdownOpen, setWorkspaceDropdownOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/v1/auth/me');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const json = await res.json();
      if (json.data) {
        setUser(json.data.user);
        setWorkspace(json.data.workspace);
        setAllWorkspaces(json.data.allWorkspaces || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const handleSwitchWorkspace = async (workspaceId: string) => {
    setWorkspaceDropdownOpen(false);
    await fetch('/api/v1/workspaces/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId }),
    });
    window.location.reload();
  };

  const navItems = [
    { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Products', href: '/dashboard/products', icon: Package },
    { label: 'Price Intelligence', href: '/dashboard/matrix', icon: TrendingUp },
    { label: 'Fetch Jobs', href: '/dashboard/jobs', icon: Clock },
    { label: 'Action Center', href: '/dashboard/actions', icon: Zap },
    { label: 'Reviews', href: '/dashboard/reviews', icon: MessageSquare },
    { label: 'Billing & Credits', href: '/dashboard/billing', icon: CreditCard },
    { label: 'Settings', href: '/dashboard/settings', icon: Settings },
  ];

  if (user?.role === 'platform_admin') {
    navItems.push({ label: 'Platform Admin', href: '/admin', icon: ShieldAlert });
  }

  const availableCredits = workspace?.availableCredits ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7]">
      {/* Top Header */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 lg:hidden"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2 mr-3">
            <div className="w-8 h-8 rounded bg-[#0052CC] text-white flex items-center justify-center font-bold text-sm tracking-tighter">
              MP
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-sm text-slate-900 tracking-tight">MarketPulse</span>
              <span className="text-[10px] font-semibold text-[#0052CC] ml-1 px-1.5 py-0.5 bg-[#DEEBFF] rounded">
                AI
              </span>
            </div>
          </Link>

          {/* Workspace Switcher */}
          <div className="relative">
            <button
              onClick={() => setWorkspaceDropdownOpen(!workspaceDropdownOpen)}
              className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded border border-slate-200 transition-colors"
            >
              <span className="max-w-[130px] truncate">{workspace?.name || 'Workspace'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {workspaceDropdownOpen && (
              <div className="absolute left-0 mt-1 w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-40 text-xs">
                <div className="px-3 py-1.5 font-semibold text-slate-400 uppercase text-[10px]">
                  Workspaces
                </div>
                {allWorkspaces.map((ws) => (
                  <button
                    key={ws.id}
                    onClick={() => handleSwitchWorkspace(ws.id)}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-slate-50 ${
                      ws.id === workspace?.id ? 'text-[#0052CC] font-bold bg-[#DEEBFF]/30' : 'text-slate-700'
                    }`}
                  >
                    <span className="truncate">{ws.name}</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      {ws.availableCredits} cr
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Header items */}
        <div className="flex items-center gap-3">
          {/* Credit Wallet Badge */}
          <div className="flex items-center gap-2 bg-[#DEEBFF]/40 border border-[#B3D4FF] rounded-md px-2.5 py-1">
            <Coins className="w-4 h-4 text-[#0052CC]" />
            <div className="text-xs">
              <span className="font-bold text-[#0747A6]">{availableCredits.toLocaleString()}</span>
              <span className="text-slate-500 ml-1 hidden sm:inline">credits</span>
            </div>
            <button
              onClick={() => setIsCheckoutOpen(true)}
              className="ml-1 text-[11px] font-bold text-white bg-[#0052CC] hover:bg-[#0747A6] px-2 py-0.5 rounded transition-colors flex items-center gap-1 shadow-xs"
            >
              <PlusCircle className="w-3 h-3" />
              <span>Buy</span>
            </button>
          </div>

          {/* User profile & Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-700 text-white font-semibold text-xs flex items-center justify-center">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'w-56' : 'w-0 -translate-x-full lg:w-56 lg:translate-x-0'
          } bg-white border-r border-slate-200 transition-all duration-200 ease-in-out shrink-0 flex flex-col z-20`}
        >
          <div className="p-3 flex-1 overflow-y-auto space-y-1">
            <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Navigation
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#DEEBFF] text-[#0052CC] font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#0052CC]' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Bottom Sidebar Info */}
          <div className="p-3 border-t border-slate-200 bg-slate-50/60 text-[11px] text-slate-500">
            <div className="flex items-center justify-between font-medium">
              <span>Marketplaces</span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1 rounded">LIVE</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-slate-600 text-[10px]">
              <span>Amazon India</span>
              <span>•</span>
              <span>Flipkart</span>
            </div>
          </div>
        </aside>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onSuccess={() => {
          fetchSession();
        }}
      />
    </div>
  );
}

