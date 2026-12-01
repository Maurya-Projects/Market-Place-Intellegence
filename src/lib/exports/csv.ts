import Papa from 'papaparse';

function sanitizeCsvValue(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  if (/^[=@\t\r]/.test(val)) return `'${val}`;
  if (/^[+-]/.test(val) && !/^[+-]\d+(?:\.\d+)?$/.test(val)) return `'${val}`;
  return val;
}

export function generateCsvString(data: any[]): string {
  if (!data || data.length === 0) return '';
  const sanitized = data.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      out[k] = sanitizeCsvValue(v);
    }
    return out;
  });
  return Papa.unparse(sanitized);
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
    'Seller Name': item.sellerName || '',
    'Seller Rating': item.sellerRating || 'N/A',
    'Prime / F-Assured': item.isPrime === true ? 'Yes' : item.isPrime === false ? 'No' : 'N/A',
    'Delivery Details': item.deliveryDetails || '',
    'Warranty Details': item.warrantyDetails || '',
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

