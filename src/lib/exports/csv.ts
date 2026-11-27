import Papa from 'papaparse';

export function generateCsvString(data: any[]): string {
  if (!data || data.length === 0) return '';
  return Papa.unparse(data);
}

export function formatPriceMatrixForExport(items: any[]) {
  return items.map((item) => ({
    'Product Title': item.productTitle,
    'Marketplace': item.marketplace,
    'Identifier (ASIN/FSN)': item.identifier,
    'Type': item.productType === 'own' ? 'Our Product' : 'Competitor',
    'Brand': item.brand || '',
    'Pincode': item.pincode,
    'Selling Price (₹)': item.sellingPrice ? (item.sellingPrice / 100).toFixed(2) : 'N/A',
    'MRP (₹)': item.mrp ? (item.mrp / 100).toFixed(2) : 'N/A',
    'Discount (%)': item.discountPct ? `${item.discountPct}%` : 'N/A',
    'Availability': item.availabilityStatus || 'UNKNOWN',
    'Buy Box Status': item.buyboxStatus || 'N/A',
    'Rating': item.rating ? item.rating.toFixed(1) : 'N/A',
    'Reviews Count': item.reviewCount || 0,
    'Last Fetched': item.capturedAt ? new Date(item.capturedAt).toISOString() : 'Never',
  }));
}

export function formatLedgerForExport(entries: any[]) {
  return entries.map((e) => ({
    'Transaction ID': e.id,
    'Date & Time': new Date(e.createdAt).toISOString(),
    'Type': e.entryType.toUpperCase(),
    'Amount (Credits)': e.amount > 0 ? `+${e.amount}` : e.amount,
    'Balance After': e.balanceAfter,
    'Reference Type': e.referenceType,
    'Reference ID': e.referenceId,
    'Description': e.description,
    'Created By': e.createdBy,
  }));
}

