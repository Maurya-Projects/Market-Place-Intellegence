'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  TrendingUp,
  TrendingDown,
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
  Sparkles,
  Users,
  Edit2,
  Plus,
  Building2,
  Check,
} from 'lucide-react';
import { CheckoutModal } from '../billing/CheckoutModal';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Modal } from '@/components/ui/Modal';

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
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  // Workspace Rename & Creation
  const [isRenameModalOpen, setIsRenameModalOpen] = useState<boolean>(false);
  const [newWsName, setNewWsName] = useState<string>('');
  const [renamingWs, setRenamingWs] = useState<boolean>(false);
  const [renameError, setRenameError] = useState<string | null>(null);

  const [isCreateWsModalOpen, setIsCreateWsModalOpen] = useState<boolean>(false);
  const [createWsName, setCreateWsName] = useState<string>('');
  const [creatingWs, setCreatingWs] = useState<boolean>(false);
  const [createWsError, setCreateWsError] = useState<string | null>(null);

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
        setNewWsName(json.data.workspace?.name || '');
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
    setProfileMenuOpen(false);
    await fetch('/api/v1/workspaces/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId }),
    });
    window.location.reload();
  };

  const handleRenameWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim() || !workspace?.id) return;

    try {
      setRenamingWs(true);
      setRenameError(null);
      const res = await fetch(`/api/v1/workspaces/${workspace.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newWsName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Failed to rename workspace');

      setIsRenameModalOpen(false);
      fetchSession();
    } catch (err: any) {
      setRenameError(err.message);
    } finally {
      setRenamingWs(false);
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createWsName.trim()) return;

    try {
      setCreatingWs(true);
      setCreateWsError(null);
      const res = await fetch('/api/v1/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: createWsName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Failed to create workspace');

      // Auto-switch to the newly created workspace
      await handleSwitchWorkspace(json.data.id);
    } catch (err: any) {
      setCreateWsError(err.message);
      setCreatingWs(false);
    }
  };

  const navGroups = [
    {
      category: 'Market Intelligence',
      items: [
        { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
        { label: 'SKU Deep Dive', href: '/dashboard/intelligence', icon: Sparkles },
        { label: 'Price Matrix', href: '/dashboard/matrix', icon: TrendingUp },
      ],
    },
    {
      category: 'Scraper & Data Engine',
      items: [
        { label: 'Product Catalog', href: '/dashboard/products', icon: Package },
        { label: 'Live Batch Scraper', href: '/dashboard/fetch', icon: Zap },
        { label: 'Scrape Jobs & Audit', href: '/dashboard/jobs', icon: Clock },
      ],
    },
  ];

  if (user?.role === 'platform_admin') {
    navGroups.push({
      category: 'Administration',
      items: [{ label: 'Platform Admin', href: '/admin', icon: ShieldAlert }],
    });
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
          <div className="mr-2">
            <BrandLogo size="sm" href="/dashboard" />
          </div>

          {/* Current Workspace Pill Indicator (Click to toggle Workspace & Operations) */}
          <button
            onClick={() => setProfileMenuOpen(!profileMenuOpen)}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 hover:border-slate-300 rounded-lg text-xs text-slate-700 transition-colors cursor-pointer"
            title="Click to view Workspace & Operations"
          >
            <Building2 className="w-3.5 h-3.5 text-[#0052CC]" />
            <span className="font-bold text-slate-900 max-w-[160px] truncate">
              {workspace?.name || 'Workspace'}
            </span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#DEEBFF] text-[#0052CC] font-bold uppercase">
              {workspace?.role || 'ADMIN'}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
        </div>

        {/* Right Header: Wallet + Consolidated User Profile & Workspace Dropdown */}
        <div className="flex items-center gap-3">
          {/* Credit Wallet Badge */}
          <div className="flex items-center gap-2 bg-[#DEEBFF]/40 border border-[#B3D4FF] rounded-lg px-2.5 py-1">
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

          {/* Unified Profile, Workspace & Logout Menu */}
          <div className="relative">
            <button
              onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-lg hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#0052CC] to-[#00C7E6] text-white font-bold text-xs flex items-center justify-center shadow-xs">
                {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="text-left hidden md:block">
                <div className="text-xs font-bold text-slate-900 leading-tight max-w-[110px] truncate">
                  {user?.name || user?.email?.split('@')[0]}
                </div>
                <div className="text-[10px] text-slate-400 leading-tight truncate max-w-[110px]">
                  {workspace?.name || 'Workspace'}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-xl shadow-2xl py-1.5 z-50 text-xs divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* 1. User Header */}
                <div className="p-3 bg-slate-50/80">
                  <div className="font-bold text-slate-900 text-sm">{user?.name}</div>
                  <div className="text-slate-500 text-[11px] truncate">{user?.email}</div>
                  <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    <span className="capitalize">{user?.role === 'platform_admin' ? 'Platform Administrator' : 'Active Account'}</span>
                  </div>
                </div>

                {/* 2. Active Workspace Info & Quick Rename */}
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <span>Active Workspace</span>
                    <button
                      onClick={() => {
                        setNewWsName(workspace?.name || '');
                        setProfileMenuOpen(false);
                        setIsRenameModalOpen(true);
                      }}
                      className="text-[#0052CC] hover:underline flex items-center gap-1 font-semibold"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Rename</span>
                    </button>
                  </div>
                  <div className="font-bold text-slate-900 text-sm truncate flex items-center justify-between">
                    <span>{workspace?.name || 'Workspace'}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#DEEBFF] text-[#0052CC] font-bold uppercase">
                      {workspace?.role || 'OWNER'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>Active Balance:</span>
                    <strong className="text-[#0052CC] font-bold">{availableCredits.toLocaleString()} cr</strong>
                  </div>
                </div>

                {/* 3. Switch Workspaces List */}
                <div className="py-1.5 max-h-40 overflow-y-auto">
                  <div className="px-3 py-1 font-semibold text-slate-400 uppercase text-[10px]">
                    Switch Workspace ({allWorkspaces.length})
                  </div>
                  {allWorkspaces.map((ws) => (
                    <button
                      key={ws.id}
                      onClick={() => handleSwitchWorkspace(ws.id)}
                      className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-slate-50 transition-colors ${
                        ws.id === workspace?.id ? 'text-[#0052CC] font-bold bg-[#DEEBFF]/30' : 'text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        {ws.id === workspace?.id && <Check className="w-3.5 h-3.5 text-[#0052CC] shrink-0" />}
                        <span className="truncate">{ws.name}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-normal shrink-0">
                        {ws.availableCredits} cr
                      </span>
                    </button>
                  ))}
                </div>

                {/* 4. Create Workspace Button */}
                <div className="p-2">
                  <button
                    onClick={() => {
                      setCreateWsName('');
                      setProfileMenuOpen(false);
                      setIsCreateWsModalOpen(true);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#0052CC]" />
                    <span>Create New Workspace</span>
                  </button>
                </div>

                {/* 5. Workspace & Operations Menu */}
                <div className="p-2 space-y-1 bg-slate-50/70 border-t border-slate-100">
                  <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Workspace & Operations
                  </div>
                  <Link
                    href="/dashboard/team"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-700 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 font-medium transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#0052CC]" />
                      <span className="font-semibold text-xs">Team & Roles</span>
                    </div>
                    <span className="text-[10px] text-slate-400">Members</span>
                  </Link>

                  <Link
                    href="/dashboard/billing"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-700 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 font-medium transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#0052CC]" />
                      <span className="font-semibold text-xs">Wallet & Plans</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#DEEBFF] text-[#0052CC] font-bold">
                      {availableCredits.toLocaleString()} cr
                    </span>
                  </Link>

                  <Link
                    href="/dashboard/settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-700 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 font-medium transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <Settings className="w-4 h-4 text-[#0052CC]" />
                      <span className="font-semibold text-xs">Settings</span>
                    </div>
                    <span className="text-[10px] text-slate-400">Workspace</span>
                  </Link>
                </div>

                {/* 6. Logout Option */}
                <div className="p-1.5">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-lg font-semibold transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Sign Out of Account</span>
                  </button>
                </div>
              </div>
            )}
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
          <div className="p-3 flex-1 overflow-y-auto space-y-4">
            {navGroups.map((group) => (
              <div key={group.category} className="space-y-1">
                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {group.category}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-[#DEEBFF] text-[#0052CC] font-semibold'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0052CC]' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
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

      {/* Rename Workspace Modal */}
      <Modal
        isOpen={isRenameModalOpen}
        onClose={() => {
          setIsRenameModalOpen(false);
          setRenameError(null);
        }}
        title="Rename Workspace"
        description="Update your brand or organization display name across the platform."
      >
        <form onSubmit={handleRenameWorkspace} className="space-y-4 text-xs">
          {renameError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-700">
              {renameError}
            </div>
          )}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Workspace Name *</label>
            <input
              type="text"
              required
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="e.g. Sleepwell D2C Operations"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#0052CC]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRenameModalOpen(false)}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={renamingWs}
              className="px-4 py-1.5 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-semibold shadow-xs"
            >
              {renamingWs ? 'Saving...' : 'Save Name'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create New Workspace Modal */}
      <Modal
        isOpen={isCreateWsModalOpen}
        onClose={() => {
          setIsCreateWsModalOpen(false);
          setCreateWsError(null);
        }}
        title="Create New Workspace"
        description="Separate catalogs, monitored pincodes, and team members into a dedicated workspace."
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4 text-xs">
          {createWsError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-700">
              {createWsError}
            </div>
          )}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Organization / Brand Name *</label>
            <input
              type="text"
              required
              value={createWsName}
              onChange={(e) => setCreateWsName(e.target.value)}
              placeholder="e.g. Centuary Mattresses E-Commerce"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#0052CC]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateWsModalOpen(false)}
              className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingWs}
              className="px-4 py-1.5 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-semibold shadow-xs"
            >
              {creatingWs ? 'Creating...' : 'Create & Switch'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

