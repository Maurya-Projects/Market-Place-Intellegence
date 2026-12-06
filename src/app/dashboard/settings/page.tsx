'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Tooltip } from '@/components/ui';
import { Settings, MapPin, Plus, Trash2, CheckCircle, ShieldCheck, Users, Edit2, ArrowRight } from '@/components/ui/icons';

export default function SettingsPage() {
  const [workspace, setWorkspace] = useState<any>(null);
  const [allWorkspaces, setAllWorkspaces] = useState<any[]>([]);
  const [pincodes, setPincodes] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Workspace Name Editing
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [wsNameInput, setWsNameInput] = useState<string>('');
  const [savingName, setSavingName] = useState<boolean>(false);

  // Add PIN modal
  const [isPinModalOpen, setIsPinModalOpen] = useState<boolean>(false);
  const [newPin, setNewPin] = useState<string>('');
  const [newLabel, setNewLabel] = useState<string>('');
  const [isDefault, setIsDefault] = useState<boolean>(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string>('');
  const [deleting, setDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [wRes, pRes] = await Promise.all([fetch('/api/v1/auth/me'), fetch('/api/v1/pincodes')]);
      const [wJson, pJson] = await Promise.all([wRes.json(), pRes.json()]);

      setWorkspace(wJson.data?.workspace);
      setAllWorkspaces(wJson.data?.allWorkspaces || []);
      setWsNameInput(wJson.data?.workspace?.name || '');
      setPincodes(pJson.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWorkspaceName = async () => {
    if (!wsNameInput.trim() || !workspace?.id) return;
    try {
      setSavingName(true);
      const res = await fetch(`/api/v1/workspaces/${workspace.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: wsNameInput.trim() }),
      });
      if (res.ok) {
        setIsEditingName(false);
        loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingName(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);

    if (!/^\d{6}$/.test(newPin.trim())) {
      setPinError('Indian pincode must be exactly 6 numeric digits.');
      return;
    }

    try {
      const res = await fetch('/api/v1/pincodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pincode: newPin.trim(),
          label: newLabel.trim() || undefined,
          isDefault,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Failed to add pincode');

      setIsPinModalOpen(false);
      setNewPin('');
      setNewLabel('');
      setIsDefault(false);
      loadData();
    } catch (err: any) {
      setPinError(err.message);
    }
  };

  const handleDeletePincode = async (id: string) => {
    if (!confirm('Remove this pincode from your workspace?')) return;
    try {
      await fetch(`/api/v1/pincodes/${id}`, { method: 'DELETE' });
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const ownedWorkspaces = allWorkspaces.filter((ws) => ws.role === 'owner');

  const openDeleteWorkspace = (ws: { id: string; name: string }) => {
    setDeleteTarget({ id: ws.id, name: ws.name });
    setDeleteConfirm('');
    setDeleteError(null);
  };

  const handleDeleteWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    if (deleteConfirm !== deleteTarget.name) {
      setDeleteError('Type the workspace name exactly to confirm.');
      return;
    }

    try {
      setDeleting(true);
      setDeleteError(null);
      const res = await fetch(`/api/v1/workspaces/${deleteTarget.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Failed to delete workspace');

      setDeleteTarget(null);
      if (!json.data?.remainingWorkspaceId) {
        window.location.href = '/login';
        return;
      }
      window.location.reload();
    } catch (err: any) {
      setDeleteError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Workspace Settings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure Indian fulfillment pincodes, workspace defaults, and rate card rules.
          </p>
        </div>

        {/* Workspace Profile Card */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-slate-900">Workspace Profile</h3>
            <span className="text-[11px] text-slate-400">ID: {workspace?.id?.slice(0, 8)}...</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-slate-400 block mb-1">Organization Name</span>
              {isEditingName ? (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <input
                    type="text"
                    value={wsNameInput}
                    onChange={(e) => setWsNameInput(e.target.value)}
                    className="px-2 py-1 border border-slate-300 rounded text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#0052CC]"
                  />
                  <button
                    onClick={handleSaveWorkspaceName}
                    disabled={savingName}
                    className="px-2 py-1 bg-[#0052CC] text-white rounded font-semibold text-[11px]"
                  >
                    {savingName ? '...' : 'Save'}
                  </button>
                  <button
                    onClick={() => {
                      setIsEditingName(false);
                      setWsNameInput(workspace?.name || '');
                    }}
                    className="px-1.5 py-1 text-slate-500 hover:text-slate-700 text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{workspace?.name || 'My Organization'}</span>
                  <Tooltip content="Edit workspace name">
                  <button
                    onClick={() => setIsEditingName(true)}
                    className="text-slate-400 hover:text-[#0052CC] p-0.5 rounded transition-colors"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  </Tooltip>
                </div>
              )}
            </div>
            <div>
              <span className="text-slate-400 block mb-1">Default Currency</span>
              <span className="font-semibold text-slate-900">INR (₹ - Indian Rupee)</span>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">Timezone</span>
              <span className="font-semibold text-slate-900">Asia/Kolkata (IST)</span>
            </div>
          </div>
        </div>

        {/* Team & Role Management Shortcut Card */}
        <div className="bg-gradient-to-r from-[#0052CC]/5 to-[#00C7E6]/10 rounded-lg border border-[#0052CC]/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0052CC]" />
              <h4 className="text-sm font-bold text-slate-900">Team Members & Role-Based Permissions</h4>
            </div>
            <p className="text-xs text-slate-600">
              Invite colleagues, assign Admin, Editor, or Reviewer roles, and track seat limits based on your plan.
            </p>
          </div>
          <Link
            href="/dashboard/team"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors shrink-0"
          >
            <span>Manage Team & Access</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Indian Pincodes Management Card */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0052CC]" />
                <span>Monitored Indian Pincodes</span>
              </h3>
              <p className="text-xs text-slate-500">
                Prices, stock, and seller availability vary across fulfillment clusters.
              </p>
            </div>
            <button
              onClick={() => setIsPinModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-semibold rounded shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Pincode</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {pincodes.map((pin) => (
              <div key={pin.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-900">{pin.pincode}</span>
                    {pin.isDefault && <Badge variant="info" size="sm">Workspace Default</Badge>}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{pin.label || 'Standard Delivery Region'}</div>
                </div>

                <div className="flex items-center gap-3">
                  {!pin.isDefault && (
                    <Tooltip content="Remove pincode">
                    <button
                      onClick={() => handleDeletePincode(pin.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    </Tooltip>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Current Rate Card Reference */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900">Current Credit Consumption Rates</h3>
          <p className="text-slate-500">These rates apply per unique target per pincode.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3 bg-slate-50 rounded border border-slate-200">
              <span className="font-bold text-slate-900 block">Amazon India Product</span>
              <span className="text-base font-extrabold text-[#0052CC]">5 Credits</span>
              <span className="text-[11px] text-slate-400 block mt-0.5">Price, stock, seller, Buy Box</span>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">
              <span className="font-bold text-slate-900 block">Flipkart Product</span>
              <span className="text-base font-extrabold text-[#0052CC]">1 Credit</span>
              <span className="text-[11px] text-slate-400 block mt-0.5">Price, stock, rating, discount</span>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">
              <span className="font-bold text-slate-900 block">Customer Reviews Add-on</span>
              <span className="text-base font-extrabold text-[#0052CC]">+2 Credits</span>
              <span className="text-[11px] text-slate-400 block mt-0.5">Reviews and sentiment tags</span>
            </div>
          </div>
        </div>

        {ownedWorkspaces.length > 0 && (
          <div className="bg-white rounded-lg border border-rose-200 shadow-xs p-5 space-y-4">
            <div className="border-b border-rose-100 pb-3">
              <h3 className="text-sm font-bold text-rose-800">Delete workspace</h3>
              <p className="text-xs text-slate-500 mt-1">
                Permanently removes products, scrapes, wallet, and team data. Only owners can do this.
              </p>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {ownedWorkspaces.map((ws) => (
                <div key={ws.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{ws.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {ws.id === workspace?.id ? 'Current workspace · Owner' : 'Owner'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openDeleteWorkspace(ws)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 rounded font-semibold shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Pincode Modal */}
      <Modal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        title="Add Monitored Indian Pincode"
        description="Must be a valid 6-digit Indian PIN (e.g. 560001, 110001, 400001)."
      >
        <form onSubmit={handleAddPincode} className="space-y-4 text-xs">
          {pinError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-700">
              {pinError}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">6-Digit Pincode *</label>
            <input
              type="text"
              required
              maxLength={6}
              placeholder="e.g. 560001"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded font-mono font-bold text-sm focus:border-[#0052CC] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">City / Region Label</label>
            <input
              type="text"
              placeholder="e.g. Bengaluru Central (Karnataka)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded focus:border-[#0052CC] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isDef"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="rounded text-[#0052CC]"
            />
            <label htmlFor="isDef" className="font-medium text-slate-700 cursor-pointer">
              Set as workspace default pincode
            </label>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsPinModalOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-semibold"
            >
              Add Pincode
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!deleteTarget}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Delete workspace"
        description="This cannot be undone. Catalog, scrapes, wallet, and team access for this workspace are removed."
        maxWidth="md"
      >
        <form onSubmit={handleDeleteWorkspace} className="space-y-4 text-xs">
          {deleteError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-700">
              {deleteError}
            </div>
          )}
          <p className="text-slate-600">
            Type <span className="font-semibold text-slate-900">{deleteTarget?.name}</span> to confirm.
          </p>
          <input
            type="text"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            autoComplete="off"
            className="w-full p-2 border border-slate-300 rounded focus:border-rose-500 focus:outline-none"
            placeholder="Workspace name"
          />
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="px-4 py-2 border border-slate-300 rounded font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deleting || deleteConfirm !== deleteTarget?.name}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded font-semibold"
            >
              {deleting ? 'Deleting…' : 'Delete workspace'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

