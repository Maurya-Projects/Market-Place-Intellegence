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
  LogOut,
  RefreshCw,
  Coins,
  Menu as MenuIcon,
  X,
  ExternalLink,
  Sparkles,
  Users,
  Edit2,
  Plus,
  Building2,
  Check,
  AlertTriangle,
  Calendar,
} from '@/components/ui/icons';
import { CheckoutModal } from '../billing/CheckoutModal';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Modal, Menu, DropdownItem, DropdownItemGroup } from '@/components/ui';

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
      category: 'Intelligence',
      items: [
        { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Price Matrix', href: '/dashboard/matrix', icon: TrendingUp },
        { label: 'SKU Intel', href: '/dashboard/intelligence', icon: Sparkles },
        { label: 'Action Center', href: '/dashboard/actions', icon: AlertTriangle },
        { label: 'Reviews', href: '/dashboard/reviews', icon: MessageSquare },
      ],
    },
    {
      category: 'Data & Scraping',
      items: [
        { label: 'Catalog', href: '/dashboard/products', icon: Package },
        { label: 'Fetch Data', href: '/dashboard/fetch', icon: Zap },
        { label: 'Schedules', href: '/dashboard/schedules', icon: Calendar },
        { label: 'Jobs', href: '/dashboard/jobs', icon: Clock },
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
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="h-14 bg-white/90 backdrop-blur-md border-b border-[var(--mp-border)] px-4 flex items-center justify-between sticky top-0 z-40 overflow-visible">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-[var(--mp-radius)] text-[var(--mp-ink-muted)] hover:text-[var(--mp-ink)] hover:bg-[var(--mp-border-subtle)] lg:hidden"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>

          <div className="mr-1">
            <BrandLogo size="sm" href="/dashboard" />
          </div>

          <button
            type="button"
            onClick={() => setProfileMenuOpen(true)}
            className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-[var(--mp-radius)] text-[13px] text-[var(--mp-ink)] hover:bg-[var(--mp-border-subtle)] transition-colors"
            title="Workspace & account"
          >
            <Building2 className="w-3.5 h-3.5 text-[var(--mp-brand)]" />
            <span className="font-semibold max-w-[160px] truncate">
              {workspace?.name || 'Workspace'}
            </span>
            <span className="text-[11px] font-medium text-[var(--mp-ink-subtle)] capitalize">
              {workspace?.role || 'admin'}
            </span>
            <ChevronDown className="w-3 h-3 text-[var(--mp-ink-subtle)]" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-[var(--mp-radius)] border border-[var(--mp-border)] bg-white px-2.5 py-1">
            <Coins className="w-3.5 h-3.5 text-[var(--mp-brand)]" />
            <span className="text-[13px] font-semibold text-[var(--mp-ink)] tabular-nums">
              {availableCredits.toLocaleString()}
            </span>
            <span className="text-[11px] text-[var(--mp-ink-subtle)] hidden sm:inline">credits</span>
            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              className="ml-0.5 text-[11px] font-semibold text-[var(--mp-brand)] hover:text-[var(--mp-brand-hover)] px-1.5 py-0.5 rounded hover:bg-[var(--mp-brand-soft)] transition-colors"
            >
              Top up
            </button>
          </div>

          <Menu
            isOpen={profileMenuOpen}
            onOpenChange={({ isOpen }) => setProfileMenuOpen(isOpen)}
            placement="bottom-end"
            menuClassName="w-72 shadow-float"
            trigger={({ onClick, isOpen }) => (
              <button
                type="button"
                onClick={onClick}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-[var(--mp-radius)] hover:bg-[var(--mp-border-subtle)] transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-[var(--mp-brand)] text-white font-semibold text-xs flex items-center justify-center">
                  {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="text-left hidden md:block">
                  <div className="text-[13px] font-semibold text-[var(--mp-ink)] leading-tight max-w-[110px] truncate">
                    {user?.name || user?.email?.split('@')[0]}
                  </div>
                  <div className="text-[11px] text-[var(--mp-ink-subtle)] leading-tight truncate max-w-[110px]">
                    {workspace?.name || 'Workspace'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--mp-ink-subtle)]" />
              </button>
            )}
          >
            <DropdownItemGroup title={user?.name || 'Account'}>
              <DropdownItem isDisabled description={user?.email}>
                {user?.role === 'platform_admin' ? 'Platform Administrator' : 'Active Account'}
              </DropdownItem>
            </DropdownItemGroup>

            <DropdownItemGroup title={`Active · ${workspace?.name || 'Workspace'} · ${availableCredits.toLocaleString()} cr`}>
              <DropdownItem
                elemBefore={<Edit2 className="w-4 h-4" />}
                onClick={() => {
                  setNewWsName(workspace?.name || '');
                  setProfileMenuOpen(false);
                  setIsRenameModalOpen(true);
                }}
              >
                Rename workspace
              </DropdownItem>
            </DropdownItemGroup>

            <DropdownItemGroup title={`Switch workspace (${allWorkspaces.length})`}>
              {allWorkspaces.map((ws) => (
                <DropdownItem
                  key={ws.id}
                  elemBefore={ws.id === workspace?.id ? <Check className="w-4 h-4" /> : undefined}
                  elemAfter={<span className="text-[10px] text-[var(--mp-ink-subtle)]">{ws.availableCredits} cr</span>}
                  onClick={() => handleSwitchWorkspace(ws.id)}
                >
                  {ws.name}
                </DropdownItem>
              ))}
              <DropdownItem
                elemBefore={<Plus className="w-4 h-4" />}
                onClick={() => {
                  setCreateWsName('');
                  setProfileMenuOpen(false);
                  setIsCreateWsModalOpen(true);
                }}
              >
                Create new workspace
              </DropdownItem>
            </DropdownItemGroup>

            <DropdownItemGroup title="Workspace & operations">
              <DropdownItem
                elemBefore={<Users className="w-4 h-4" />}
                href="/dashboard/team"
                description="Members"
              >
                Team & Roles
              </DropdownItem>
              <DropdownItem
                elemBefore={<CreditCard className="w-4 h-4" />}
                href="/dashboard/billing"
                description={`${availableCredits.toLocaleString()} cr`}
              >
                Wallet & Plans
              </DropdownItem>
              <DropdownItem
                elemBefore={<Settings className="w-4 h-4" />}
                href="/dashboard/settings"
                description="Workspace"
              >
                Settings
              </DropdownItem>
            </DropdownItemGroup>

            <DropdownItemGroup>
              <DropdownItem elemBefore={<LogOut className="w-4 h-4" />} onClick={handleLogout}>
                Sign out of account
              </DropdownItem>
            </DropdownItemGroup>
          </Menu>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'w-56' : 'w-0 -translate-x-full lg:w-56 lg:translate-x-0'
          } bg-white/80 border-r border-[var(--mp-border)] transition-all duration-200 ease-in-out shrink-0 flex flex-col z-20`}
        >
          <div className="p-3 flex-1 overflow-y-auto space-y-5">
            {navGroups.map((group) => (
              <div key={group.category} className="space-y-0.5">
                <div className="mp-section-label py-1.5">{group.category}</div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`mp-nav-item ${isActive ? 'mp-nav-item-active' : ''}`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[var(--mp-brand)]' : 'text-[var(--mp-ink-subtle)]'}`} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-[var(--mp-border-subtle)] text-[12px] text-[var(--mp-ink-muted)]">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--mp-ink)]">Marketplaces</span>
              <span className="text-[11px] font-medium text-[var(--mp-ink-subtle)]">India</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--mp-ink-subtle)]">Amazon India · Flipkart</p>
          </div>
        </aside>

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
              placeholder="e.g. NorthStar Retail India"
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
              placeholder="e.g. Horizon D2C Brands"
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

