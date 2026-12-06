'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/dashboard/AppShell';
import { Badge, DataTable, Modal, Select, Tooltip } from '@/components/ui';
import {
  Package,
  Plus,
  Upload,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Link2,
  Download,
  Trash2,
  Sparkles,
  RefreshCw,
  Coins,
  Lock,
} from '@/components/ui/icons';
import Papa from 'papaparse';

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [userRole, setUserRole] = useState<string>('editor');
  const [search, setSearch] = useState<string>('');
  const [marketplaceFilter, setMarketplaceFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Add Product Modal
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const [marketplace, setMarketplace] = useState<string>('AMAZON_IN');
  const [identifier, setIdentifier] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [brand, setBrand] = useState<string>('');
  const [sku, setSku] = useState<string>('');
  const [productType, setProductType] = useState<string>('own');
  const [targetFloor, setTargetFloor] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [selectedAttributes, setSelectedAttributes] = useState<{
    price: boolean;
    stock: boolean;
    seller: boolean;
    delivery: boolean;
    rating: boolean;
    starDistribution: boolean;
    description: boolean;
    warranty: boolean;
    reviews: boolean;
  }>({
    price: true,
    stock: true,
    seller: true,
    delivery: true,
    rating: true,
    starDistribution: true,
    description: true,
    warranty: true,
    reviews: true,
  });

  const baseCredits = marketplace === 'AMAZON_IN' ? 5 : 1;
  const totalEstimatedCredits = selectedAttributes.reviews ? baseCredits * 2 : baseCredits;

  const handleSelectAllAttributes = () => {
    setSelectedAttributes({
      price: true,
      stock: true,
      seller: true,
      delivery: true,
      rating: true,
      starDistribution: true,
      description: true,
      warranty: true,
      reviews: true,
    });
  };

  const handleSelectEssentialAttributes = () => {
    setSelectedAttributes({
      price: true,
      stock: true,
      seller: true,
      delivery: false,
      rating: true,
      starDistribution: false,
      description: false,
      warranty: false,
      reviews: false,
    });
  };

  // Bulk Import Modal
  const [isImportOpen, setIsImportOpen] = useState<boolean>(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importResults, setImportResults] = useState<any>(null);
  const [importing, setImporting] = useState<boolean>(false);

  // Competitor Mapping Modal
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [selectedOurProduct, setSelectedOurProduct] = useState<any>(null);
  const [selectedCompId, setSelectedCompId] = useState<string>('');

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const url = new URL('/api/v1/products', window.location.origin);
      if (marketplaceFilter !== 'ALL') url.searchParams.set('marketplace', marketplaceFilter);
      if (typeFilter !== 'ALL') url.searchParams.set('productType', typeFilter);
      if (search) url.searchParams.set('search', search);

      const res = await fetch(url.toString());
      const json = await res.json();
      setProducts(json.data || []);

      // Also get current user role
      const meRes = await fetch('/api/v1/auth/me');
      if (meRes.ok) {
        const meJson = await meRes.json();
        if (meJson.data?.workspace?.role) {
          setUserRole(meJson.data.workspace.role);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [marketplaceFilter, typeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadProducts();
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAddError(null);

    try {
      const res = await fetch('/api/v1/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketplace,
          identifier: identifier.trim(),
          title: title.trim() || undefined,
          brand: brand.trim() || undefined,
          sku: sku.trim() || undefined,
          productType,
          targetPriceFloor: targetFloor ? parseFloat(targetFloor) : undefined,
          autoFetch: true,
          includeReviews: selectedAttributes.reviews,
          selectedAttributes,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Failed to add product');

      setIsAddOpen(false);
      setIdentifier('');
      setTitle('');
      setBrand('');
      setSku('');
      setTargetFloor('');
      loadProducts();
    } catch (err: any) {
      setAddError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCsvUpload = (file: File) => {
    setCsvFile(file);
    setImportResults(null);
  };

  const executeBulkImport = async () => {
    if (!csvFile) return;
    setImporting(true);

    if (csvFile.name.toLowerCase().endsWith('.xlsx')) {
      try {
        const formData = new FormData();
        formData.append('file', csvFile);
        const res = await fetch('/api/v1/products/bulk-import', {
          method: 'POST',
          body: formData,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error?.message || 'Excel bulk import failed');
        setImportResults(json.data);
        loadProducts();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setImporting(false);
      }
      return;
    }

    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const res = await fetch('/api/v1/products/bulk-import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rows: results.data }),
          });

          const json = await res.json();
          if (!res.ok) throw new Error(json.error?.message || 'Bulk import failed');

          setImportResults(json.data);
          loadProducts();
        } catch (err: any) {
          alert(err.message);
        } finally {
          setImporting(false);
        }
      },
    });
  };

  const downloadTemplate = (template: 'catalog' | 'mapping', format: 'csv' | 'xlsx') => {
    window.location.href = `/api/v1/products/bulk-import?template=${template}&format=${format}`;
  };

  const handleCreateMapping = async () => {
    if (!selectedOurProduct || !selectedCompId) return;
    try {
      const compProd = products.find((p) => p.id === selectedCompId);
      const res = await fetch('/api/v1/competitor-mappings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ourProductId: selectedOurProduct.id,
          competitorProductId: selectedCompId,
          competitorBrand: compProd?.brand,
        }),
      });
      if (res.ok) {
        setIsMapOpen(false);
        loadProducts();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Archive this product? It will be removed from your active catalog but data is preserved.')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/v1/products/${id}`, { method: 'DELETE' });
      if (res.ok) loadProducts();
      else {
        const json = await res.json();
        alert(json.error?.message || 'Failed to archive product');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteMapping = async (mappingId: string) => {
    if (!confirm('Remove this competitor mapping?')) return;
    setDeletingId(mappingId);
    try {
      const res = await fetch(`/api/v1/competitor-mappings/${mappingId}`, { method: 'DELETE' });
      if (res.ok) loadProducts();
      else {
        const json = await res.json();
        alert(json.error?.message || 'Failed to remove mapping');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingId(null);
    }
  };

  const competitorList = products.filter((p) => p.productType === 'competitor');

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="mp-page-header">
          <div>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="mp-page-title">Product Catalog</h1>
              {userRole === 'viewer' && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  Reviewer Mode (Read-Only)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Add our products and map competitors to monitor prices, stock, and ratings across India.
            </p>
          </div>
          <div className="mp-page-actions">
            <Tooltip content={userRole === 'viewer' ? 'Reviewers have read-only access' : undefined}>
            <button
              onClick={() => setIsImportOpen(true)}
              disabled={userRole === 'viewer'}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold rounded border border-slate-200 shadow-xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>Import CSV / XLSX</span>
            </button>
            </Tooltip>
            <Tooltip content={userRole === 'viewer' ? 'Reviewers have read-only access' : undefined}>
            <button
              onClick={() => setIsAddOpen(true)}
              disabled={userRole === 'viewer'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0052CC] hover:bg-[#0747A6] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
            </Tooltip>
          </div>
        </div>

        {userRole === 'viewer' && (
          <div className="p-3 bg-slate-100 border border-slate-200 rounded-lg text-slate-700 flex items-center gap-2 text-xs">
            <Lock className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              <strong>Reviewer Access:</strong> You can inspect products, matrices, sentiments, and export CSVs. Only Admins and Editors can add products, modify price floors, or trigger scrapes.
            </span>
          </div>
        )}

        {/* Filters and Search Bar */}
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3 text-xs min-w-0">
          <form onSubmit={handleSearchSubmit} className="flex-1 min-w-0 w-full relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by title, ASIN, FSN, SKU, or brand..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:border-[#0052CC] bg-slate-50/50"
            />
          </form>

          <div className="flex items-center gap-1.5 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <Select
              className="w-[7.75rem]"
              value={marketplaceFilter}
              onChange={setMarketplaceFilter}
              options={[
                { label: 'All markets', value: 'ALL' },
                { label: 'Amazon', value: 'AMAZON_IN' },
                { label: 'Flipkart', value: 'FLIPKART' },
              ]}
            />

            <Select
              className="w-[7.25rem]"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { label: 'All types', value: 'ALL' },
                { label: 'Our SKUs', value: 'own' },
                { label: 'Competitors', value: 'competitor' },
              ]}
            />
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden min-w-0">
          <DataTable
            className="mp-data-table"
            isLoading={loading}
            emptyView="No products found matching your search."
            head={[
              { key: 'marketplace', content: 'Marketplace' },
              { key: 'identifier', content: 'Identifier / SKU' },
              { key: 'title', content: 'Product Title' },
              { key: 'type', content: 'Type' },
              { key: 'price', content: 'Latest Price' },
              { key: 'stock', content: 'Stock Status' },
              { key: 'competitors', content: 'Competitors' },
              { key: 'actions', content: 'Actions' },
            ]}
            rows={products.map((p) => {
              const snap = p.latestSnapshot;
              return {
                key: p.id,
                cells: [
                  {
                    key: p.marketplace,
                    content: (
                      <Badge variant={p.marketplace === 'AMAZON_IN' ? 'amazon' : 'flipkart'} size="sm">
                        {p.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}
                      </Badge>
                    ),
                  },
                  {
                    key: p.identifier,
                    content: (
                      <div className="font-mono font-medium text-slate-900">
                        <div>{p.identifier}</div>
                        {p.sku && <div className="text-[10px] text-slate-400 font-sans">{p.sku}</div>}
                      </div>
                    ),
                  },
                  {
                    key: p.title,
                    content: (
                      <div className="max-w-xs">
                        <Link
                          href={`/dashboard/products/${p.id}`}
                          className="font-semibold text-slate-900 hover:text-[#0052CC] line-clamp-1"
                        >
                          {p.title}
                        </Link>
                        <div className="text-[11px] text-slate-400 mt-0.5">{p.brand}</div>
                      </div>
                    ),
                  },
                  {
                    key: p.productType,
                    content: (
                      <Badge variant={p.productType === 'own' ? 'info' : 'warning'} size="sm">
                        {p.productType === 'own' ? 'Our Brand' : 'Competitor'}
                      </Badge>
                    ),
                  },
                  {
                    key: snap?.sellingPriceMinor ?? 'pending',
                    content: snap ? (
                      <div>
                        <span className="font-bold text-slate-900">
                          ₹{(snap.sellingPriceMinor / 100).toLocaleString('en-IN')}
                        </span>
                        {snap.discountPct > 0 && (
                          <span className="text-[10px] text-emerald-600 font-semibold ml-1.5">
                            {snap.discountPct}% off
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400 text-[11px]">Pending fetch</span>
                    ),
                  },
                  {
                    key: snap?.availabilityStatus ?? 'none',
                    content: snap ? (
                      <Badge
                        variant={
                          snap.availabilityStatus === 'IN_STOCK'
                            ? 'success'
                            : snap.availabilityStatus === 'OUT_OF_STOCK'
                              ? 'danger'
                              : 'warning'
                        }
                        size="sm"
                      >
                        {snap.availabilityStatus.replace('_', ' ')}
                      </Badge>
                    ) : (
                      <span className="text-slate-400 text-[11px]">—</span>
                    ),
                  },
                  {
                    key: `comp-${p.id}`,
                    content:
                      p.productType === 'own' ? (
                        <button
                          onClick={() => {
                            setSelectedOurProduct(p);
                            setIsMapOpen(true);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-[#0052CC] font-semibold hover:underline"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>{p.competitorsCount} mapped</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 text-[11px]">—</span>
                      ),
                  },
                  {
                    key: `actions-${p.id}`,
                    content: (
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/dashboard/products/${p.id}`}
                          className="text-[#0052CC] font-semibold hover:underline"
                        >
                          View →
                        </Link>
                        {userRole !== 'viewer' && (
                          <Tooltip content="Archive product">
                          <button
                            onClick={() => handleDeleteProduct(p.id)}
                            disabled={deletingId === p.id}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          </Tooltip>
                        )}
                      </div>
                    ),
                  },
                ],
              };
            })}
          />
        </div>
      </div>

      {/* Add Product Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Marketplace Product"
        description="Enter an Amazon ASIN or Flipkart FSN. Product title, brand, and live pricing are automatically fetched."
      >
        <form onSubmit={handleAddProduct} className="space-y-4 text-xs">
          {addError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{addError}</span>
            </div>
          )}

          {/* Auto-Fetch Intelligence Badge */}
          <div className="p-2.5 bg-blue-50/70 border border-blue-200/80 rounded-md text-[11px] text-blue-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0052CC] shrink-0" />
            <span>
              <strong>Auto-Detection Active:</strong> Just enter your ASIN or FSN. We will automatically fetch the live title, brand, and current pricing directly from the marketplace.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Marketplace *</label>
              <Select
                inputId="add-product-marketplace"
                className="w-full"
                value={marketplace}
                onChange={setMarketplace}
                options={[
                  { label: 'Amazon India (ASIN)', value: 'AMAZON_IN' },
                  { label: 'Flipkart (FSN)', value: 'FLIPKART' },
                ]}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {marketplace === 'AMAZON_IN' ? 'Amazon ASIN' : 'Flipkart FSN'} *
              </label>
              <input
                type="text"
                required
                placeholder={marketplace === 'AMAZON_IN' ? 'e.g. B0F3TPRBSS' : 'e.g. MOBFWQ6B8GZ7Y9PZ'}
                value={identifier}
                onChange={(e) => {
                  const val = e.target.value.trim().toUpperCase();
                  setIdentifier(val);
                  // Auto-detect marketplace based on format
                  if (val.length === 10 && val.startsWith('B0')) {
                    setMarketplace('AMAZON_IN');
                  } else if (val.length > 10) {
                    setMarketplace('FLIPKART');
                  }
                }}
                className="w-full p-2 border border-slate-300 rounded font-mono uppercase focus:border-[#0052CC] focus:outline-none font-bold text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Catalog Type</label>
              <Select
                inputId="add-product-type"
                className="w-full"
                value={productType}
                onChange={setProductType}
                options={[
                  { label: 'Our Brand Product', value: 'own' },
                  { label: 'Competitor Product', value: 'competitor' },
                ]}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Internal SKU <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. SB-SKU-101"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded focus:border-[#0052CC] focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Attributes to Fetch & Monitor */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-900 text-xs">Attributes to Fetch & Track</span>
                <p className="text-[10px] text-slate-500">Choose which marketplace signals to scrape and monitor.</p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={handleSelectAllAttributes}
                  className="px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={handleSelectEssentialAttributes}
                  className="px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
                >
                  Essential Only
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
              <label className="flex items-start gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:bg-slate-50/80">
                <input
                  type="checkbox"
                  checked={selectedAttributes.price}
                  onChange={(e) => setSelectedAttributes({ ...selectedAttributes, price: e.target.checked })}
                  className="mt-0.5 text-[#0052CC] rounded focus:ring-0"
                />
                <div>
                  <div className="font-semibold text-slate-800">Selling Price & MRP</div>
                  <div className="text-[10px] text-slate-400">Live prices, discount %, currency</div>
                </div>
              </label>

              <label className="flex items-start gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:bg-slate-50/80">
                <input
                  type="checkbox"
                  checked={selectedAttributes.stock}
                  onChange={(e) => setSelectedAttributes({ ...selectedAttributes, stock: e.target.checked })}
                  className="mt-0.5 text-[#0052CC] rounded focus:ring-0"
                />
                <div>
                  <div className="font-semibold text-slate-800">Stock & BuyBox Status</div>
                  <div className="text-[10px] text-slate-400">Availability, BuyBox winner</div>
                </div>
              </label>

              <label className="flex items-start gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:bg-slate-50/80">
                <input
                  type="checkbox"
                  checked={selectedAttributes.seller}
                  onChange={(e) => setSelectedAttributes({ ...selectedAttributes, seller: e.target.checked })}
                  className="mt-0.5 text-[#0052CC] rounded focus:ring-0"
                />
                <div>
                  <div className="font-semibold text-slate-800">Seller Name & Rating</div>
                  <div className="text-[10px] text-slate-400">Winning merchant and score</div>
                </div>
              </label>

              <label className="flex items-start gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:bg-slate-50/80">
                <input
                  type="checkbox"
                  checked={selectedAttributes.delivery}
                  onChange={(e) => setSelectedAttributes({ ...selectedAttributes, delivery: e.target.checked })}
                  className="mt-0.5 text-[#0052CC] rounded focus:ring-0"
                />
                <div>
                  <div className="font-semibold text-slate-800">Delivery Speed & Dates</div>
                  <div className="text-[10px] text-slate-400">Pincode SLA and Prime status</div>
                </div>
              </label>

              <label className="flex items-start gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:bg-slate-50/80">
                <input
                  type="checkbox"
                  checked={selectedAttributes.rating}
                  onChange={(e) => setSelectedAttributes({ ...selectedAttributes, rating: e.target.checked })}
                  className="mt-0.5 text-[#0052CC] rounded focus:ring-0"
                />
                <div>
                  <div className="font-semibold text-slate-800">Star Rating & Review Count</div>
                  <div className="text-[10px] text-slate-400">Overall score (e.g. 4.5★) and count</div>
                </div>
              </label>

              <label className="flex items-start gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:bg-slate-50/80">
                <input
                  type="checkbox"
                  checked={selectedAttributes.starDistribution}
                  onChange={(e) => setSelectedAttributes({ ...selectedAttributes, starDistribution: e.target.checked })}
                  className="mt-0.5 text-[#0052CC] rounded focus:ring-0"
                />
                <div>
                  <div className="font-semibold text-slate-800">1★ to 5★ Star Breakdown</div>
                  <div className="text-[10px] text-slate-400">Percentage distribution of ratings</div>
                </div>
              </label>

              <label className="flex items-start gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:bg-slate-50/80">
                <input
                  type="checkbox"
                  checked={selectedAttributes.description}
                  onChange={(e) => setSelectedAttributes({ ...selectedAttributes, description: e.target.checked })}
                  className="mt-0.5 text-[#0052CC] rounded focus:ring-0"
                />
                <div>
                  <div className="font-semibold text-slate-800">Description & Key Specs</div>
                  <div className="text-[10px] text-slate-400">Bullet points and specifications</div>
                </div>
              </label>

              <label className="flex items-start gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:bg-slate-50/80">
                <input
                  type="checkbox"
                  checked={selectedAttributes.warranty}
                  onChange={(e) => setSelectedAttributes({ ...selectedAttributes, warranty: e.target.checked })}
                  className="mt-0.5 text-[#0052CC] rounded focus:ring-0"
                />
                <div>
                  <div className="font-semibold text-slate-800">Warranty & Support Details</div>
                  <div className="text-[10px] text-slate-400">Manufacturer warranty terms</div>
                </div>
              </label>
            </div>

            {/* Actual Reviews Option */}
            <label className={`flex items-start gap-2.5 p-2 rounded border cursor-pointer transition-colors ${
              selectedAttributes.reviews
                ? 'bg-amber-50/70 border-amber-300 text-amber-950'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}>
              <input
                type="checkbox"
                checked={selectedAttributes.reviews}
                onChange={(e) => setSelectedAttributes({ ...selectedAttributes, reviews: e.target.checked })}
                className="mt-1 text-amber-600 rounded focus:ring-0"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs">Customer Reviews & Sentiment Extraction</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-200 text-amber-800 rounded">
                    2× credits ({baseCredits * 2} cr)
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Fetches verified customer reviews with sentiment classification (Positive / Neutral / Negative).
                </div>
              </div>
            </label>
          </div>

          {/* Credit Estimation Box */}
          <div className="p-3 bg-slate-900 text-white rounded-lg flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="font-semibold">Credit Cost: </span>
                <span className="font-mono text-amber-400 font-bold">{totalEstimatedCredits} credits</span>
                <span className="text-slate-400 text-[10px] ml-1.5">
                  ({marketplace === 'AMAZON_IN' ? '5 cr Amazon' : '1 cr Flipkart'}
                  {selectedAttributes.reviews ? ' × 2 with reviews' : ''})
                </span>
              </div>
            </div>
            <div className="text-[10px] text-slate-400">
              0 cr if scrape fails
            </div>
          </div>

          {/* Toggle for Optional Overrides */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-[#0052CC] text-[11px] font-semibold hover:underline flex items-center gap-1"
            >
              <span>{showAdvanced ? '− Hide Custom Overrides' : '+ Custom Overrides (Title, Brand, Target Floor)'}</span>
            </button>
          </div>

          {showAdvanced && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Custom Title <span className="text-slate-400 font-normal">(Leave blank to auto-fetch)</span>
                </label>
                <input
                  type="text"
                  placeholder="Leave empty to use live marketplace title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded bg-white focus:border-[#0052CC] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Custom Brand <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Leave empty to auto-fetch"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded bg-white focus:border-[#0052CC] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Target Floor Price (₹) <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 14999"
                    value={targetFloor}
                    onChange={(e) => setTargetFloor(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded bg-white focus:border-[#0052CC] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !identifier}
              className="px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-semibold disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Fetching & Adding...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Product</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk CSV / XLSX Import Modal */}
      <Modal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        title="Bulk Import Catalog (CSV / XLSX)"
        description="Import multiple Amazon ASINs and Flipkart FSNs via CSV or Excel. Identifier deduplication is automatic."
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="font-semibold text-slate-900">Download Excel / CSV Templates:</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2.5 bg-white border border-slate-200 rounded space-y-1.5">
                <div>
                  <div className="font-bold text-slate-800 text-[11px]">1. Catalog Template</div>
                  <div className="text-[10px] text-slate-400">Own & competitor listings</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadTemplate('catalog', 'csv')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-[#0052CC]"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTemplate('catalog', 'xlsx')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-[#0052CC]"
                  >
                    <Download className="w-3 h-3" /> XLSX
                  </button>
                </div>
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded space-y-1.5">
                <div>
                  <div className="font-bold text-slate-800 text-[11px]">2. Competitor Mapping Template</div>
                  <div className="text-[10px] text-slate-400">Map our SKU vs competitor ASINs</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadTemplate('mapping', 'csv')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-[#0052CC]"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTemplate('mapping', 'xlsx')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-[#0052CC]"
                  >
                    <Download className="w-3 h-3" /> XLSX
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-[#0052CC] transition-colors">
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <div className="font-semibold text-slate-700">Choose CSV or Excel (.xlsx) file to upload</div>
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => e.target.files?.[0] && handleCsvUpload(e.target.files[0])}
              className="mt-2 text-xs text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-[#DEEBFF] file:text-[#0052CC]"
            />
          </div>

          {importResults && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-emerald-800 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Import Completed Successfully</span>
              </div>
              <div>Added {importResults.insertedCount} new products.</div>
              {importResults.duplicatesCount > 0 && (
                <div className="text-amber-700">{importResults.duplicatesCount} duplicates skipped.</div>
              )}
              {importResults.invalidCount > 0 && (
                <div className="text-rose-700">{importResults.invalidCount} invalid rows rejected.</div>
              )}
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsImportOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded hover:bg-slate-50 font-semibold"
            >
              Close
            </button>
            <button
              type="button"
              onClick={executeBulkImport}
              disabled={importing || !csvFile}
              className="px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-semibold disabled:opacity-60"
            >
              {importing ? 'Processing...' : 'Upload & Import'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Competitor Mapping Modal */}
      <Modal
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        title="Map Competitor to Our Product"
        description={`Pair competitor listing with "${selectedOurProduct?.title}" for automated price undercut alerts.`}
      >
        <div className="space-y-4 text-xs">
          {/* Existing Mappings */}
          {selectedOurProduct?.asOwnMappings?.length > 0 && (
            <div>
              <div className="font-semibold text-slate-700 mb-2">
                Current Competitor Mappings ({selectedOurProduct.asOwnMappings.length})
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {selectedOurProduct.asOwnMappings.map((m: any) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">{m.competitorBrand || m.competitorProduct?.brand}</span>
                      <span className="text-slate-400 ml-1.5 font-mono text-[10px]">{m.competitorProduct?.identifier}</span>
                    </div>
                    <Tooltip content="Remove mapping">
                    <button
                      onClick={() => handleDeleteMapping(m.id)}
                      disabled={deletingId === m.id}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    </Tooltip>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-200 mt-3 pt-3 font-semibold text-slate-600">Add New Mapping</div>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Competitor Product</label>
            {competitorList.length === 0 ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-800">
                No competitor products available. Please add a competitor product to your catalog first.
              </div>
            ) : (
              <Select
                inputId="map-competitor"
                className="w-full"
                value={selectedCompId}
                onChange={setSelectedCompId}
                isSearchable
                placeholder="Choose competitor product…"
                options={competitorList.map((comp) => ({
                  value: comp.id,
                  label: `[${comp.marketplace === 'AMAZON_IN' ? 'Amazon' : 'Flipkart'}] ${comp.brand}: ${comp.title} (${comp.identifier})`,
                }))}
              />
            )}
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsMapOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateMapping}
              disabled={!selectedCompId}
              className="px-4 py-2 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-semibold disabled:opacity-60"
            >
              Confirm Mapping
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}

