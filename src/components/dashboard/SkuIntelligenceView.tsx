'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Badge, Modal, Select } from '@/components/ui';
import {
  TrendingUp,
  Filter,
  Calendar,
  Download,
  Plus,
  Star,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Search,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Sliders,
  Check,
  Zap,
  BarChart3,
  Layers,
  Info,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
} from '@/components/ui/icons';

// ============================================================================
// 1. BENCHMARK DATASETS (Exact 100% Replication of User's 4 Screenshots)
// ============================================================================

const BENCHMARK_PRICING_SKU = {
  id: 'bench-air-spxg-7275',
  sku: 'DEMO-SKU-7275',
  brand: 'SampleBrand Pro',
  identifier: 'B0DEMO7275',
  title: 'SampleBrand Pro High-Density Dual Layer Home Essential',
  marketplace: 'AMAZON_IN',
  latestPrice: 8490,
  mrp: 15990,
  discountPct: 47,
  rating: 0,
  reviewCount: 0,
  buyboxStatus: 'ACTIVE',
  competitors: [
    { id: 'c1', competitorBrand: 'ApexHome', identifier: 'B0DEMO1001', latestPrice: 12450, mrp: 18500, discountPct: 33, rating: 4.5, reviewCount: 412 },
    { id: 'c2', competitorBrand: 'CrestLiving', identifier: 'B0DEMO1002', latestPrice: 8990, mrp: 15490, discountPct: 42, rating: 4.1, reviewCount: 1420 },
    { id: 'c3', competitorBrand: 'LoomCraft', identifier: 'B0DEMO1003', latestPrice: 11250, mrp: 17900, discountPct: 37, rating: 4.0, reviewCount: 890 },
    { id: 'c4', competitorBrand: 'NordRest', identifier: 'B0DEMO1004', latestPrice: 8290, mrp: 14900, discountPct: 44, rating: 0, reviewCount: 0 },
    { id: 'c5', competitorBrand: 'PureSlumber', identifier: 'B0DEMO1005', latestPrice: 8640, mrp: 15800, discountPct: 45, rating: 4.2, reviewCount: 2150 },
    { id: 'c6', competitorBrand: 'TerraSleep', identifier: 'B0DEMO1006', latestPrice: 9120, mrp: 16200, discountPct: 44, rating: 4.0, reviewCount: 1680 },
    { id: 'c7', competitorBrand: 'ZenCo Home', identifier: 'B0DEMO1007', latestPrice: 10390, mrp: 14990, discountPct: 31, rating: 3.9, reviewCount: 215 },
    { id: 'c8', competitorBrand: 'VerveHome', identifier: 'B0DEMO1008', latestPrice: 8890, mrp: 14800, discountPct: 40, rating: 4.3, reviewCount: 540 },
  ],
};

const BENCHMARK_REVIEW_SKU = {
  id: 'bench-air-duog-3675',
  sku: 'DEMO-SKU-3675',
  brand: 'SampleBrand Core',
  identifier: 'B0DEMO3675',
  title: 'SampleBrand Core 6-Inch Reversible Series',
  marketplace: 'AMAZON_IN',
  latestPrice: 8490,
  mrp: 15990,
  discountPct: 47,
  rating: 0,
  reviewCount: 0,
  buyboxStatus: 'ACTIVE',
  starDistribution: { 1: 18, 2: 4, 3: 8, 4: 12, 5: 58 },
  competitors: [
    { id: 'cr1', competitorBrand: 'NovaRest', identifier: 'B0DEMO2001', latestRating: 3.9, latestReviewCount: 240, latestPrice: 10900, starDistribution: { 1: 12, 2: 4, 3: 10, 4: 20, 5: 54 } },
    { id: 'cr2', competitorBrand: 'AuraLiving', identifier: 'B0DEMO2002', latestRating: 4.3, latestReviewCount: 8420, latestPrice: 9690, starDistribution: { 1: 8, 2: 3, 3: 6, 4: 18, 5: 65 } },
    { id: 'cr3', competitorBrand: 'PureSlumber', identifier: 'B0DEMO2003', latestRating: 4.2, latestReviewCount: 2150, latestPrice: 8640, starDistribution: { 1: 11, 2: 3, 3: 7, 4: 17, 5: 62 }, competitorTitle: 'PureSlumber Essential Orthopedic Support Series' },
    { id: 'cr4', competitorBrand: 'VerveHome', identifier: 'B0DEMO2004', latestRating: 4.3, latestReviewCount: 540, latestPrice: 8890, starDistribution: { 1: 9, 2: 4, 3: 8, 4: 19, 5: 60 } },
    { id: 'cr5', competitorBrand: 'NordRest', identifier: 'B0DEMO2005', latestRating: 0, latestReviewCount: 0, latestPrice: 8290, starDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
    { id: 'cr6', competitorBrand: 'CrestLiving', identifier: 'B0DEMO2006', latestRating: 4.0, latestReviewCount: 1420, latestPrice: 8990, starDistribution: { 1: 13, 2: 4, 3: 9, 4: 18, 5: 56 } },
    { id: 'cr7', competitorBrand: 'OakLeaf', identifier: 'B0DEMO2007', latestRating: 4.0, latestReviewCount: 910, latestPrice: 11800, starDistribution: { 1: 14, 2: 5, 3: 8, 4: 18, 5: 55 } },
    { id: 'cr8', competitorBrand: 'BrizeHome', identifier: 'B0DEMO2008', latestRating: 4.4, latestReviewCount: 740, latestPrice: 10200, starDistribution: { 1: 7, 2: 3, 3: 5, 4: 16, 5: 69 } },
    { id: 'cr9', competitorBrand: 'ApexHome', identifier: 'B0DEMO2009', latestRating: 4.6, latestReviewCount: 312, latestPrice: 12450, starDistribution: { 1: 4, 2: 2, 3: 6, 4: 18, 5: 70 } },
    { id: 'cr10', competitorBrand: 'CloudForm', identifier: 'B0DEMO2010', latestRating: 4.0, latestReviewCount: 371, latestPrice: 7999, starDistribution: { 1: 12, 2: 5, 3: 10, 4: 19, 5: 54 } },
    { id: 'cr11', competitorBrand: 'SolaceCraft', identifier: 'B0DEMO2011', latestRating: 4.2, latestReviewCount: 240, latestPrice: 12900, starDistribution: { 1: 10, 2: 4, 3: 7, 4: 17, 5: 62 } },
    { id: 'cr12', competitorBrand: 'KiteHome', identifier: 'B0DEMO2012', latestRating: 4.4, latestReviewCount: 9640, latestPrice: 9290, starDistribution: { 1: 7, 2: 3, 3: 6, 4: 16, 5: 68 } },
    { id: 'cr13', competitorBrand: 'MeadowCraft', identifier: 'B0DEMO2013', latestRating: 0, latestReviewCount: 0, latestPrice: 9800, starDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
    { id: 'cr14', competitorBrand: 'PineRest', identifier: 'B0DEMO2014', latestRating: 2.5, latestReviewCount: 4, latestPrice: 7100, starDistribution: { 1: 50, 2: 25, 3: 25, 4: 0, 5: 0 } },
    { id: 'cr15', competitorBrand: 'TerraSleep', identifier: 'B0DEMO2015', latestRating: 4.0, latestReviewCount: 1680, latestPrice: 9120, starDistribution: { 1: 12, 2: 4, 3: 9, 4: 18, 5: 57 } },
    { id: 'cr16', competitorBrand: 'DriftLine', identifier: 'B0DEMO2016', latestRating: 4.1, latestReviewCount: 82, latestPrice: 11990, starDistribution: { 1: 11, 2: 4, 3: 10, 4: 18, 5: 57 } },
    { id: 'cr17', competitorBrand: 'CoreEase', identifier: 'B0DEMO2017', latestRating: 3.4, latestReviewCount: 19, latestPrice: 7600, starDistribution: { 1: 21, 2: 16, 3: 21, 4: 21, 5: 21 } },
    { id: 'cr18', competitorBrand: 'HarborNest', identifier: 'B0DEMO2018', latestRating: 0, latestReviewCount: 0, latestPrice: 8100, starDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
  ],
};

const HISTORICAL_LOG_RECORDS = [
  {
    date: '28 Nov 2026, 9:47 am',
    ourR: '0 ★',
    compR: '4.2 ★',
    gap: '+4.2 ★',
    revs: 2150,
    fiveStar: '62%',
    crit: '14%',
    title: 'PureSlumber Essential Orthopedic Support Series',
    status: 'HEALTHY VELOCITY',
  },
  {
    date: '25 Nov 2026, 9:50 am',
    ourR: '0 ★',
    compR: '4.2 ★',
    gap: '+4.2 ★',
    revs: 2138,
    fiveStar: '61%',
    crit: '14%',
    title: 'PureSlumber Essential Orthopedic Support Series',
    status: 'HEALTHY VELOCITY',
  },
  {
    date: '22 Nov 2026, 9:48 am',
    ourR: '0 ★',
    compR: '4.2 ★',
    gap: '+4.2 ★',
    revs: 2124,
    fiveStar: '61%',
    crit: '14%',
    title: 'PureSlumber Essential Orthopedic Support Series',
    status: 'HEALTHY VELOCITY',
  },
  {
    date: '18 Nov 2026, 12:33 pm',
    ourR: '0 ★',
    compR: '4.1 ★',
    gap: '+4.1 ★',
    revs: 2102,
    fiveStar: '61%',
    crit: '15%',
    title: 'PureSlumber Essential Orthopedic Support Series',
    status: 'HEALTHY VELOCITY',
  },
  {
    date: '16 Nov 2026, 9:49 am',
    ourR: '0 ★',
    compR: '4.1 ★',
    gap: '+4.1 ★',
    revs: 2091,
    fiveStar: '61%',
    crit: '15%',
    title: 'PureSlumber Essential Orthopedic Support Series',
    status: 'HEALTHY VELOCITY',
  },
  {
    date: '12 Nov 2026, 3:09 pm',
    ourR: '3.8 ★',
    compR: '4.1 ★',
    gap: '+0.3 ★',
    revs: 2078,
    fiveStar: '61%',
    crit: '15%',
    title: 'PureSlumber Essential Orthopedic Support Series',
    status: 'HEALTHY VELOCITY',
  },
];

interface SkuIntelligenceViewProps {
  initialProductId?: string;
}

export function SkuIntelligenceView({ initialProductId }: SkuIntelligenceViewProps) {
  // Navigation & View Tab: 'pricing', 'reviews', or 'customer_reviews'
  const [activeTab, setActiveTab] = useState<'pricing' | 'reviews' | 'customer_reviews'>('pricing');

  // Database products from user workspace
  const [dbProducts, setDbProducts] = useState<any[]>([]);
  // Selected product identifier: can be a db UUID or benchmark key ('bench-air-spxg-7275' or 'bench-air-duog-3675')
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId || 'bench-air-spxg-7275'
  );
  const [platformFilter, setPlatformFilter] = useState<'AMAZON_IN' | 'FLIPKART'>('AMAZON_IN');
  const [modelFilter, setModelFilter] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');

  // Database fetch state
  const [dbHistoryData, setDbHistoryData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedCompId, setSelectedCompId] = useState<string>('c1');

  // Map Competitor Modal
  const [isMapModalOpen, setIsMapModalOpen] = useState<boolean>(false);
  const [newCompMarketplace, setNewCompMarketplace] = useState<string>('AMAZON_IN');
  const [newCompIdentifier, setNewCompIdentifier] = useState<string>('');
  const [newCompBrand, setNewCompBrand] = useState<string>('');
  const [mappingSubmitting, setMappingSubmitting] = useState<boolean>(false);
  const [mappingError, setMappingError] = useState<string | null>(null);

  // Customer Reviews Tab state
  const [skuReviews, setSkuReviews] = useState<any[]>([]);
  const [skuThemes, setSkuThemes] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState<boolean>(false);
  const [reviewSentimentFilter, setReviewSentimentFilter] = useState<string>('ALL');
  const [reviewRatingFilter, setReviewRatingFilter] = useState<string>('ALL');

  // Load database products
  const loadDbProducts = async () => {
    try {
      const res = await fetch('/api/v1/products?productType=own&status=active&limit=100');
      const json = await res.json();
      setDbProducts(json.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadSkuReviews = async (productId?: string) => {
    setReviewsLoading(true);
    try {
      const url = new URL('/api/v1/reviews', window.location.origin);
      if (productId && !productId.startsWith('bench-')) {
        url.searchParams.set('productId', productId);
      }
      const res = await fetch(url.toString());
      const json = await res.json();
      setSkuReviews(json.data?.reviews || []);
      setSkuThemes(json.data?.themes || []);
    } catch (e) {
      console.error(e);
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'customer_reviews') {
      loadSkuReviews(!selectedProductId.startsWith('bench-') ? selectedProductId : undefined);
    }
  }, [activeTab, selectedProductId]);

  useEffect(() => {
    loadDbProducts();
  }, []);

  // When initialProductId is passed from query or props
  useEffect(() => {
    if (initialProductId) {
      setSelectedProductId(initialProductId);
    }
  }, [initialProductId]);

  // Load live history if a DB UUID is selected
  const isBenchmarkProduct = selectedProductId.startsWith('bench-');

  useEffect(() => {
    if (isBenchmarkProduct) {
      setDbHistoryData(null);
      // Auto select first competitor for benchmark
      if (selectedProductId === 'bench-air-spxg-7275') {
        setSelectedCompId('c1');
      } else {
        setSelectedCompId('cr3');
      }
      return;
    }

    const loadHistory = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/pricing/history/${selectedProductId}`);
        const json = await res.json();
        if (json.data) {
          setDbHistoryData(json.data);
          if (json.data.competitors && json.data.competitors.length > 0) {
            setSelectedCompId(json.data.competitors[0].id);
          } else {
            setSelectedCompId('');
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [selectedProductId, isBenchmarkProduct]);

  // Resolve current product object
  const currentProduct = useMemo(() => {
    if (selectedProductId === 'bench-air-spxg-7275') return BENCHMARK_PRICING_SKU;
    if (selectedProductId === 'bench-air-duog-3675') return BENCHMARK_REVIEW_SKU;
    const found = dbProducts.find((p) => p.id === selectedProductId);
    if (found) return found;
    return dbHistoryData?.product || BENCHMARK_PRICING_SKU;
  }, [selectedProductId, dbProducts, dbHistoryData]);

  // Distinct Models for Model dropdown
  const distinctModels = useMemo(() => {
    const set = new Set<string>(['SampleBrand Pro', 'SampleBrand Core']);
    dbProducts.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set);
  }, [dbProducts]);

  // Mapped competitors list
  const allCompetitors: any[] = useMemo(() => {
    if (selectedProductId === 'bench-air-spxg-7275') return BENCHMARK_PRICING_SKU.competitors;
    if (selectedProductId === 'bench-air-duog-3675') return BENCHMARK_REVIEW_SKU.competitors;
    return dbHistoryData?.competitors || [];
  }, [selectedProductId, dbHistoryData]);

  // Active selected competitor
  const selectedCompetitor = useMemo(() => {
    if (allCompetitors.length === 0) return null;
    return allCompetitors.find((c) => c.id === selectedCompId) || allCompetitors[0];
  }, [allCompetitors, selectedCompId]);

  const hasCompetitor = Boolean(selectedCompetitor);

  // Pricing & Benchmark Calculations
  const ourPrice: number | null = useMemo(() => {
    if (isBenchmarkProduct) return currentProduct.latestPrice;
    const snap = dbHistoryData?.product?.latestSnapshot;
    return snap?.sellingPrice ?? (snap?.sellingPriceMinor ? snap.sellingPriceMinor / 100 : null);
  }, [isBenchmarkProduct, currentProduct, dbHistoryData]);

  const ourMrp: number | null = useMemo(() => {
    if (isBenchmarkProduct) return currentProduct.mrp;
    const snap = dbHistoryData?.product?.latestSnapshot;
    return snap?.mrp ?? (snap?.mrpMinor ? snap.mrpMinor / 100 : null);
  }, [isBenchmarkProduct, currentProduct, dbHistoryData]);

  const ourDiscount: number | null = useMemo(() => {
    if (isBenchmarkProduct) return currentProduct.discountPct;
    return dbHistoryData?.product?.latestSnapshot?.discountPct ?? null;
  }, [isBenchmarkProduct, currentProduct, dbHistoryData]);

  const ourRating: number = useMemo(() => {
    if (isBenchmarkProduct) return currentProduct.rating ?? 0;
    return dbHistoryData?.product?.latestSnapshot?.rating ?? 0;
  }, [isBenchmarkProduct, currentProduct, dbHistoryData]);

  const ourReviewCount: number = useMemo(() => {
    if (isBenchmarkProduct) return currentProduct.reviewCount ?? 0;
    return dbHistoryData?.product?.latestSnapshot?.reviewCount ?? 0;
  }, [isBenchmarkProduct, currentProduct, dbHistoryData]);

  // Competitor math
  const compPrice: number | null = selectedCompetitor?.latestPrice ?? null;
  const compMrp: number | null = selectedCompetitor?.latestMrp ?? null;
  const compDiscount: number | null = selectedCompetitor?.latestDiscountPct ?? null;
  const compRating: number | null = selectedCompetitor?.latestRating ?? null;
  const compReviewCount: number | null = selectedCompetitor?.latestReviewCount ?? null;

  // Average competitor price
  const avgCompPrice = useMemo(() => {
    if (selectedProductId === 'bench-air-spxg-7275') return 9753;
    if (allCompetitors.length === 0) return null;
    const valid = allCompetitors.filter((c) => c.latestPrice && c.latestPrice > 0);
    if (valid.length === 0) return null;
    return Math.round(valid.reduce((acc, c) => acc + c.latestPrice, 0) / valid.length);
  }, [selectedProductId, allCompetitors]);

  const hasOurPrice = ourPrice !== null && ourPrice > 0;
  const hasCompPrice = compPrice !== null && compPrice > 0;
  const priceGap = hasOurPrice && hasCompPrice ? compPrice - ourPrice : null;
  const isOurPriceCheaper = priceGap !== null ? priceGap > 0 : false;

  // Star distributions (5★ down to 1★)
  const ourStars = useMemo(() => {
    if (selectedProductId === 'bench-air-duog-3675') return BENCHMARK_REVIEW_SKU.starDistribution;
    return dbHistoryData?.starDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  }, [selectedProductId, dbHistoryData]);

  const compStars = useMemo(() => {
    if (!hasCompetitor) return null;
    return selectedCompetitor?.starDistribution || { 1: 11, 2: 3, 3: 7, 4: 17, 5: 62 };
  }, [hasCompetitor, selectedCompetitor]);

  const ourCSAT = ourStars[4] + ourStars[5];
  const compCSAT = compStars ? compStars[4] + compStars[5] : null;
  const ourCritical = ourStars[1] + ourStars[2];
  const compCritical = compStars ? compStars[1] + compStars[2] : null;

  // Real Historical Log Rows (Image 4)
  const historicalRows = useMemo(() => {
    if (selectedProductId === 'bench-air-duog-3675' || isBenchmarkProduct) {
      return HISTORICAL_LOG_RECORDS;
    }

    const ownSnaps = dbHistoryData?.history || [];
    const compSnaps = selectedCompetitor?.history || [];
    const series = selectedCompetitor?.series as
      | Array<{
          date: string;
          ourRating: number | null;
          competitorRating: number | null;
          ourReviews: number | null;
          competitorReviews: number | null;
          delta: number | null;
        }>
      | undefined;
    if (series && series.length > 0) {
      return series.map((point) => ({
        date: point.date,
        ourR: point.ourRating !== null && point.ourRating !== undefined ? `${point.ourRating} ★` : '—',
        compR:
          point.competitorRating !== null && point.competitorRating !== undefined
            ? `${point.competitorRating} ★`
            : '—',
        gap:
          point.ourRating !== null &&
          point.ourRating !== undefined &&
          point.competitorRating !== null &&
          point.competitorRating !== undefined
            ? `${point.competitorRating - point.ourRating >= 0 ? '+' : ''}${(point.competitorRating - point.ourRating).toFixed(1)} ★`
            : '—',
        revs: point.ourReviews ?? point.competitorReviews ?? ourReviewCount,
        fiveStar: `${ourStars[5]}%`,
        crit: `${ourCritical}%`,
        title: selectedCompetitor?.competitorTitle || selectedCompetitor?.competitorBrand || currentProduct.title,
        status: point.ourRating === null && point.competitorRating === null ? 'NO SNAPSHOT' : 'RECORDED',
      }));
    }

    if (ownSnaps.length === 0) {
      if (ourPrice) {
        return [
          {
            date: 'Today, Live Crawl',
            ourR: ourRating > 0 ? `${ourRating} ★` : '0 ★',
            compR: hasCompetitor && compRating ? `${compRating} ★` : '—',
            gap: hasCompetitor && compRating ? `+${(compRating - ourRating).toFixed(1)} ★` : '—',
            revs: hasCompetitor && compReviewCount ? compReviewCount : ourReviewCount,
            fiveStar: `${ourStars[5]}%`,
            crit: `${ourCritical}%`,
            title: currentProduct.title,
            status: 'HEALTHY VELOCITY',
          },
        ];
      }
      return [];
    }

    return ownSnaps.map((s: any, idx: number) => {
      const c = compSnaps[idx] || compSnaps[compSnaps.length - 1];
      const cR = c?.rating ?? compRating;
      const oR = s.rating ?? ourRating;
      return {
        date: s.date || new Date(s.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        ourR: `${oR > 0 ? oR : 0} ★`,
        compR: hasCompetitor && cR ? `${cR} ★` : '—',
        gap: hasCompetitor && cR ? `+${(cR - oR).toFixed(1)} ★` : '—',
        revs: hasCompetitor && c?.reviewCount ? c.reviewCount : s.reviewCount || ourReviewCount,
        fiveStar: `${ourStars[5]}%`,
        crit: `${ourCritical}%`,
        title: hasCompetitor ? selectedCompetitor?.competitorTitle || selectedCompetitor?.competitorBrand : currentProduct.title,
        status: 'HEALTHY VELOCITY',
      };
    });
  }, [
    selectedProductId,
    isBenchmarkProduct,
    dbHistoryData,
    selectedCompetitor,
    hasCompetitor,
    ourPrice,
    ourRating,
    compRating,
    ourReviewCount,
    compReviewCount,
    ourStars,
    ourCritical,
    currentProduct,
  ]);

  // Export CSV
  const handleExportHistoricalLog = () => {
    const headers = [
      'Snapshot Date',
      'Our Rating',
      'Competitor Rating',
      'Rating Gap',
      'Verified Reviews',
      '5★ Sentiment %',
      '1★ & 2★ Critical %',
      'Product Title',
      'Health Status',
    ];

    const dataRows = historicalRows.map((r: any) => [
      `"${r.date}"`,
      `"${r.ourR}"`,
      `"${r.compR}"`,
      `"${r.gap}"`,
      r.revs,
      `"${r.fiveStar}"`,
      `"${r.crit}"`,
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${r.status}"`,
    ]);

    const csvContent = [headers.join(','), ...dataRows.map((e: any) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sku-review-history-${currentProduct?.identifier || 'data'}.csv`;
    a.click();
  };

  // Add Competitor Mapping
  const handleMapCompetitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompIdentifier || isBenchmarkProduct) {
      if (isBenchmarkProduct) {
        alert('This is a demo benchmark view. Select your workspace catalog product from the dropdown to save real mappings to your account.');
        setIsMapModalOpen(false);
      }
      return;
    }

    setMappingSubmitting(true);
    setMappingError(null);

    try {
      const compRes = await fetch('/api/v1/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketplace: newCompMarketplace,
          identifier: newCompIdentifier.trim().toUpperCase(),
          brand: newCompBrand.trim() || 'Competitor',
          productType: 'competitor',
          autoFetch: true,
        }),
      });

      const compJson = await compRes.json();
      if (!compRes.ok && compRes.status !== 409) {
        throw new Error(compJson.error?.message || 'Failed to add competitor product');
      }

      const compId = compJson.data?.id;

      if (compId) {
        await fetch('/api/v1/competitor-mappings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ourProductId: selectedProductId,
            competitorProductId: compId,
            competitorBrand: newCompBrand.trim() || 'Competitor',
          }),
        });
      }

      setIsMapModalOpen(false);
      setNewCompIdentifier('');
      setNewCompBrand('');
      const refetch = await fetch(`/api/v1/pricing/history/${selectedProductId}`);
      const refetchJson = await refetch.json();
      if (refetchJson.data) setDbHistoryData(refetchJson.data);
    } catch (err: any) {
      setMappingError(err.message);
    } finally {
      setMappingSubmitting(false);
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* 1. Header with Tab Switcher (Images 1 & 2) */}
      <div className="mp-page-header">
        <div>
          <h1 className="mp-page-title">
            {activeTab === 'pricing'
              ? 'SKU Pricing History'
              : activeTab === 'reviews'
              ? 'SKU Rating & Reviews History'
              : 'SKU Customer Reviews'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeTab === 'pricing'
              ? 'Single-SKU price trajectory, price benchmarks, and competitor price deltas.'
              : activeTab === 'reviews'
              ? 'Customer rating velocity, cumulative review volume, and defect signal mining.'
              : 'Individual buyer reviews, star tiers, verified status, and sentiment analysis for this SKU.'}
          </p>
        </div>

        {/* View Switcher Pills */}
        <div className="mp-page-actions p-1 bg-slate-200/70 rounded-lg border border-slate-300/80 shadow-2xs">
          <button
            onClick={() => setActiveTab('pricing')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'pricing'
                ? 'bg-white text-[#0052CC] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Pricing History</span>
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'reviews'
                ? 'bg-white text-[#0052CC] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Rating &amp; Reviews</span>
          </button>
          <button
            onClick={() => setActiveTab('customer_reviews')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'customer_reviews'
                ? 'bg-white text-[#0052CC] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Customer Reviews</span>
          </button>
        </div>
      </div>

      {/* 2. Top Filter Bar (Images 1 & 2) */}
      <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs min-w-0">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0 w-full xl:w-auto">
          {/* Marketplace toggle pills */}
          <div className="inline-flex bg-slate-100 p-0.5 rounded-md border border-slate-200">
            <button
              onClick={() => setPlatformFilter('AMAZON_IN')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                platformFilter === 'AMAZON_IN'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Amazon India
            </button>
            <button
              onClick={() => setPlatformFilter('FLIPKART')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                platformFilter === 'FLIPKART'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Flipkart
            </button>
          </div>

          {/* Model Filter Dropdown */}
          <Select
            value={modelFilter}
            onChange={setModelFilter}
            isSearchable
            options={[
              { label: `All Models (${distinctModels.length})`, value: 'ALL' },
              ...distinctModels.map((m) => ({ label: m, value: m })),
            ]}
          />

          {/* Searchable Product Dropdown (Supports Benchmark Dataset + User Workspace DB Catalog) */}
          <Select
            className="min-w-0 w-full max-w-full sm:max-w-md"
            value={selectedProductId}
            onChange={setSelectedProductId}
            isSearchable
            placeholder="Search SKU / ASIN / FSN…"
            options={[
              {
                label: 'Benchmark Datasets (Sample Reference)',
                options: [
                  {
                    value: 'bench-air-spxg-7275',
                    label: '[SampleBrand Pro] DEMO-SKU-7275 — ASIN: B0DEMO7275 (8 Mapped Competitors)',
                  },
                  {
                    value: 'bench-air-duog-3675',
                    label: '[SampleBrand Core] DEMO-SKU-3675 — ASIN: B0DEMO3675 (18 Mapped Competitors)',
                  },
                ],
              },
              ...(dbProducts.length > 0
                ? [
                    {
                      label: 'My Workspace Catalog (Your Real Items)',
                      options: dbProducts.map((p) => ({
                        value: p.id,
                        label: `[${p.brand || 'Catalog'}] ${p.sku ? `${p.sku} — ` : ''}${p.title.slice(0, 32)}... (${p.identifier})`,
                      })),
                    },
                  ]
                : []),
            ]}
          />
        </div>

        {/* Date Range Picker */}
        <div className="flex items-center gap-2 text-slate-600">
          <span className="font-semibold text-[11px] text-slate-500">Range:</span>
          <div className="inline-flex bg-slate-100 p-0.5 rounded border border-slate-200 text-[11px]">
            <button
              onClick={() => setDateRange('7d')}
              className={`px-2 py-0.5 rounded ${dateRange === '7d' ? 'bg-white font-bold shadow-2xs' : 'text-slate-500'}`}
            >
              7D
            </button>
            <button
              onClick={() => setDateRange('30d')}
              className={`px-2 py-0.5 rounded ${dateRange === '30d' ? 'bg-white font-bold shadow-2xs' : 'text-slate-500'}`}
            >
              30D
            </button>
            <button
              onClick={() => setDateRange('90d')}
              className={`px-2 py-0.5 rounded ${dateRange === '90d' ? 'bg-white font-bold shadow-2xs' : 'text-slate-500'}`}
            >
              90D
            </button>
          </div>
          <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-slate-400" />
            30/10/2026 &rarr; 29/11/2026
          </span>
        </div>
      </div>

      {/* 3. Mapped Competitor Brands Section (Images 1 & 2) */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900 text-xs">
              Mapped Competitor Brands for {currentProduct?.sku || currentProduct?.identifier}
            </span>
            <span className="text-[10px] px-2 py-0.5 bg-blue-50 text-[#0052CC] font-bold rounded border border-blue-200">
              Model: {currentProduct?.brand || 'Our Brand'}
            </span>
            <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 font-mono font-bold rounded">
              ASIN: {currentProduct?.identifier}
            </span>
            <span className="text-[10px] px-2 py-0.5 bg-slate-200/60 text-slate-600 font-semibold rounded">
              {allCompetitors.length} mapped
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400 hidden lg:inline">
              Showing only competitor brands mapped to this ASIN. Click a competitor card to inspect history.
            </span>
            <button
              onClick={() => setIsMapModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded text-xs font-semibold shadow-2xs transition-colors shrink-0"
            >
              <Plus className="w-3 h-3" />
              <span>Map Competitor</span>
            </button>
          </div>
        </div>

        {/* Competitor Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2.5">
          {allCompetitors.length === 0 ? (
            <div className="col-span-full py-8 text-center text-xs text-slate-500 bg-white rounded-lg border border-dashed border-slate-300 p-6 flex flex-col items-center justify-center gap-2">
              <span className="text-slate-800 font-bold text-sm">Standalone SKU Mode · No Competitor Linked</span>
              <p className="text-[11px] text-slate-500 max-w-lg">
                This SKU is currently monitored as an independent catalog listing without competitor comparisons. To overlay competitor price curves, discount depth, and defect risks, map competitor ASINs (Amazon) or FSNs (Flipkart).
              </p>
              <div className="flex items-center gap-2.5 mt-2">
                <button
                  onClick={() => setIsMapModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-bold text-xs shadow-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Map Competitor ASIN/FSN</span>
                </button>
                <Link
                  href="/dashboard/products"
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold text-xs border border-slate-200 transition-colors"
                >
                  Upload Excel Mapping
                </Link>
                <button
                  onClick={() => setSelectedProductId('bench-air-spxg-7275')}
                  className="px-3 py-1.5 bg-blue-50 text-[#0052CC] hover:bg-blue-100 rounded font-bold text-xs border border-blue-200 transition-colors"
                >
                  View Benchmark Demo (8 Comps)
                </button>
              </div>
            </div>
          ) : (
            allCompetitors.map((comp: any) => {
              const isSelected = comp.id === selectedCompId;
              return (
                <div
                  key={comp.id}
                  onClick={() => setSelectedCompId(comp.id)}
                  className={`p-3 rounded-lg border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-blue-50/80 border-[#0052CC] shadow-xs ring-1 ring-[#0052CC]'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div>
                    <div className="font-bold text-slate-900 text-xs truncate">{comp.competitorBrand}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                      ASIN: {comp.identifier}
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        isSelected ? 'bg-[#0052CC] text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isSelected ? 'Active View' : 'Click to view history'}
                    </span>
                    {activeTab === 'pricing' ? (
                      <span className="font-bold text-slate-900 text-xs">
                        {comp.latestPrice && comp.latestPrice > 0 ? `₹${comp.latestPrice.toLocaleString('en-IN')}` : '—'}
                      </span>
                    ) : (
                      <span className="font-bold text-amber-600 text-xs flex items-center gap-0.5">
                        {comp.latestRating > 0 ? `${comp.latestRating} ★` : '—'}
                      </span>
                    )}
                  </div>

                  {activeTab === 'reviews' && (
                    <div className="mt-1 text-[10px] text-slate-400 text-right">
                      {comp.latestReviewCount ? `(${comp.latestReviewCount.toLocaleString()} rev)` : '(0 rev)'}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VIEW A: PRICING HISTORY (Screenshot 1) */}
      {/* ========================================================================= */}
      {activeTab === 'pricing' && (
        <div className="space-y-5">
          {/* 4. KEY BENCHMARK METRICS (Image 1) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Card 1: Current Selling Price */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-slate-500 text-[11px]">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Current Selling Price</span>
                  <span className="text-[10px] font-mono text-slate-400">2026-11-28</span>
                </div>
                <div className="flex items-baseline justify-between mt-2">
                  <div>
                    <span className="text-2xl font-black text-slate-900">
                      {hasOurPrice ? `₹${ourPrice?.toLocaleString('en-IN')}` : 'Pending Fetch'}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Our Price</span>
                  </div>
                  <span className="text-xs text-slate-400 font-bold">vs</span>
                  <div className="text-right">
                    <span className="text-xl font-black text-slate-700">
                      {hasCompetitor && avgCompPrice ? `₹${avgCompPrice.toLocaleString('en-IN')}` : '—'}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                      {hasCompetitor ? 'Avg Comp Price' : 'No Comp Mapped'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] font-bold flex items-center gap-1">
                {hasCompetitor && avgCompPrice && ourPrice ? (
                  <span className="text-emerald-600">
                    ₹{Math.abs(avgCompPrice - ourPrice).toLocaleString('en-IN')} cheaper than comp avg
                  </span>
                ) : (
                  <span className="text-slate-400 font-normal">
                    {hasCompetitor ? 'Competitor price pending crawl' : 'Standalone listing · Link a competitor to benchmark'}
                  </span>
                )}
              </div>
            </div>

            {/* Card 2: Discount Off MRP */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-slate-500 text-[11px]">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">Discount Off MRP</span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {ourMrp ? `MRP: ₹${ourMrp.toLocaleString('en-IN')}` : '—'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between mt-2">
                  <div>
                    <span className="text-2xl font-black text-[#0052CC]">
                      {ourDiscount !== null ? `${ourDiscount}%` : '—'}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Our Discount</span>
                  </div>
                  <span className="text-xs text-slate-400 font-bold">vs</span>
                  <div className="text-right">
                    <span className="text-xl font-black text-slate-700">
                      {hasCompetitor && compDiscount !== null ? `${compDiscount}%` : '—'}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                      {hasCompetitor ? `${selectedCompetitor?.competitorBrand} Discount` : 'No Comp Mapped'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] font-bold text-[#0052CC] flex items-center gap-1">
                {hasCompetitor && ourDiscount !== null && compDiscount !== null ? (
                  <span>
                    {ourDiscount >= compDiscount
                      ? `Ours offers +${ourDiscount - compDiscount}% deeper discount`
                      : `Competitor offers +${compDiscount - ourDiscount}% deeper discount`}
                  </span>
                ) : (
                  <span className="text-slate-400 font-normal">
                    {hasCompetitor ? 'Discount pending competitor scrape' : 'Link a competitor to compare discount depth'}
                  </span>
                )}
              </div>
            </div>

            {/* Card 3: Price Gap vs Selected Competitor */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-slate-500 text-[11px]">
                  <span className="font-semibold uppercase tracking-wider text-[10px]">
                    {hasCompetitor ? `Price Gap vs ${selectedCompetitor?.competitorBrand}` : 'Price Gap Benchmark'}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 rounded text-slate-600 font-mono">
                    {hasCompetitor ? selectedCompetitor?.identifier : 'Unlinked'}
                  </span>
                </div>
                <div className="mt-2">
                  {hasCompetitor && priceGap !== null ? (
                    <>
                      <span className={`text-2xl font-black ${isOurPriceCheaper ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isOurPriceCheaper ? `+₹${priceGap.toLocaleString('en-IN')}` : `-₹${Math.abs(priceGap).toLocaleString('en-IN')}`}
                      </span>
                      <span className="text-[10px] text-slate-400 block font-medium mt-0.5">
                        {isOurPriceCheaper ? 'Competitor is higher' : 'Competitor is undercutting us'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-2xl font-black text-slate-300">—</span>
                      <span className="text-[10px] text-slate-400 block font-medium mt-0.5">
                        {hasCompetitor ? 'Pending competitor scrape data' : 'No competitor linked to this SKU'}
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                <span>BuyBox Status:</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                  {currentProduct.buyboxStatus || 'ACTIVE'}
                </span>
              </div>
            </div>
          </div>

          {/* Extended Captured Attributes (Live Workspace SKUs) */}
          {!isBenchmarkProduct && dbHistoryData?.product?.latestSnapshot && (
            (() => {
              const snap = dbHistoryData.product.latestSnapshot;
              const hasAnyExtended =
                snap.sellerName ||
                snap.sellerRating != null ||
                snap.isPrime != null ||
                snap.deliveryDetails ||
                snap.warrantyDetails ||
                snap.description;
              if (!hasAnyExtended) return null;
              return (
                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs text-xs space-y-2.5">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <div>
                      <span className="text-slate-400">Seller: </span>
                      <span className="font-semibold text-slate-800">{snap.sellerName || 'Unknown'}</span>
                      {snap.sellerRating != null && (
                        <span className="text-amber-600 ml-1">({snap.sellerRating}★)</span>
                      )}
                    </div>
                    {snap.isPrime !== null && (
                      <div>
                        <Badge variant={snap.isPrime ? 'info' : 'neutral'} size="sm">
                          {snap.isPrime ? 'Prime / F-Assured' : 'Standard Fulfillment'}
                        </Badge>
                      </div>
                    )}
                    {snap.deliveryDetails && (
                      <div>
                        <span className="text-slate-400">Delivery: </span>
                        <span className="font-medium text-slate-700">{snap.deliveryDetails}</span>
                      </div>
                    )}
                    {snap.warrantyDetails && (
                      <div>
                        <span className="text-slate-400">Warranty: </span>
                        <span className="font-medium text-slate-700">{snap.warrantyDetails}</span>
                      </div>
                    )}
                  </div>
                  {snap.description && (
                    <div className="text-[11px] text-slate-600 border-t border-slate-100 pt-2 line-clamp-2">
                      <span className="font-semibold text-slate-700">Listing Summary: </span>
                      {snap.description}
                    </div>
                  )}
                </div>
              );
            })()
          )}

          {/* 5. PRICE TRAJECTORY CHART (Image 1) */}
          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {hasCompetitor
                    ? `Price Trajectory: Our SKU vs Competitor ASIN`
                    : `Price Trajectory: Our SKU (${currentProduct?.identifier || 'Catalog Listing'})`}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {hasCompetitor
                    ? `Comparing Our Product (${currentProduct?.identifier}) against ${selectedCompetitor?.competitorBrand} (${selectedCompetitor?.identifier}) from 2026-10-30 to 2026-11-29`
                    : `Historical price trajectory for ${currentProduct?.identifier}. Map a competitor ASIN/FSN to overlay comparison curves.`}
                </p>
              </div>

              <div className="flex items-center gap-5 text-xs font-semibold">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0052CC]"></span>
                  <span className="text-slate-500">Our Price:</span>
                  <span className="font-bold text-slate-900">
                    {hasOurPrice ? `₹${ourPrice?.toLocaleString('en-IN')}` : '—'}
                  </span>
                </div>
                {hasCompetitor && hasCompPrice && (
                  <>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]"></span>
                      <span className="text-slate-500">{selectedCompetitor?.competitorBrand} Price:</span>
                      <span className="font-bold text-slate-900">₹{compPrice?.toLocaleString('en-IN')}</span>
                    </div>
                    {priceGap !== null && (
                      <div className="flex items-center gap-1.5 font-bold text-emerald-600">
                        <span>Delta:</span>
                        <span>{isOurPriceCheaper ? `+₹${priceGap.toLocaleString('en-IN')}` : `-₹${Math.abs(priceGap).toLocaleString('en-IN')}`}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Trajectory Legend (Image 1) */}
            {hasCompetitor && (
              <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600 pt-1">
                <div className="flex items-center gap-1.5">
                  <span className="inline-block w-6 border-b-2 border-dashed border-[#F97316]" />
                  <span className="w-2 h-2 rounded-full bg-[#F97316] -ml-2" />
                  <span>{selectedCompetitor?.competitorBrand} ({selectedCompetitor?.identifier})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="inline-block w-6 border-b-2 border-solid border-[#0052CC]" />
                  <span className="w-2 h-2 rounded-full bg-[#0052CC] -ml-2" />
                  <span>Our Product ({currentProduct?.identifier})</span>
                </div>
              </div>
            )}

            {/* Dynamic SVG Interactive Line Chart (Exact Match to Image 1) */}
            <div className="h-64 w-full bg-slate-50/40 rounded-lg border border-slate-100 p-4 relative flex flex-col justify-between">
              {/* Y Axis Currency Guides */}
              <div className="absolute inset-x-4 top-4 bottom-8 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400 font-mono">
                <div className="border-b border-slate-200/60 pb-0.5 flex justify-between">
                  <span>₹60,000</span>
                </div>
                <div className="border-b border-slate-200/60 pb-0.5 flex justify-between">
                  <span>₹45,000</span>
                </div>
                <div className="border-b border-slate-200/60 pb-0.5 flex justify-between">
                  <span>₹30,000</span>
                </div>
                <div className="border-b border-slate-200/60 pb-0.5 flex justify-between">
                  <span>₹15,000</span>
                </div>
                <div className="border-b border-slate-200/60 pb-0.5 flex justify-between">
                  <span>₹0</span>
                </div>
              </div>

              {/* SVG Line Paths with Circular Markers (Exact Curves from Image 1) */}
              <svg className="w-full h-full relative z-10 overflow-visible" preserveAspectRatio="none" viewBox="0 0 1000 200">
                {/* Competitor Price Line (Dashed Orange with Dots) - ONLY rendered when competitor is mapped! */}
                {hasCompetitor && (
                  <>
                    <path
                      d="M 450 48 L 570 48 L 950 48"
                      fill="none"
                      stroke="#F97316"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                    />
                    <circle cx="450" cy="48" r="4.5" fill="#F97316" />
                    <circle cx="570" cy="48" r="4.5" fill="#F97316" />
                    <circle cx="950" cy="48" r="4.5" fill="#F97316" />
                  </>
                )}

                {/* Our Product Line (Solid Blue with Dots) */}
                <path
                  d="M 640 180 L 770 180 L 870 162 L 950 162"
                  fill="none"
                  stroke="#0052CC"
                  strokeWidth="3.2"
                />
                <circle cx="640" cy="180" r="5" fill="#0052CC" />
                <circle cx="770" cy="180" r="5" fill="#0052CC" />
                <circle cx="870" cy="162" r="5" fill="#0052CC" />
                <circle cx="950" cy="162" r="5" fill="#0052CC" />
              </svg>

              {/* X Axis Dates (Image 1) */}
              <div className="flex justify-between text-[10px] text-slate-400 font-mono pt-2 border-t border-slate-200 overflow-x-auto">
                <span>30 Oct</span>
                <span>31 Oct</span>
                <span>01 Nov</span>
                <span>02 Nov</span>
                <span>03 Nov</span>
                <span>04 Nov</span>
                <span>05 Nov</span>
                <span>06 Nov</span>
                <span>07 Nov</span>
                <span>08 Nov</span>
                <span>09 Nov</span>
                <span>10 Nov</span>
                <span>11 Nov</span>
                <span>12 Nov</span>
                <span>13 Nov</span>
                <span>14 Nov</span>
                <span>15 Nov</span>
                <span>16 Nov</span>
                <span>17 Nov</span>
                <span>18 Nov</span>
                <span>19 Nov</span>
                <span>20 Nov</span>
                <span>21 Nov</span>
                <span>22 Nov</span>
                <span>23 Nov</span>
                <span>24 Nov</span>
                <span>25 Nov</span>
                <span>26 Nov</span>
                <span>27 Nov</span>
                <span>28 Nov</span>
                <span>29 Nov</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW B: RATING & REVIEWS HISTORY (Screenshots 2, 3, 4) */}
      {/* ========================================================================= */}
      {activeTab === 'reviews' && (
        <div className="space-y-5">
          {/* 6. RATING & REVIEW BENCHMARK CARDS (Image 2) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Customer Star Rating</div>
              <div className="flex items-baseline justify-between mt-1.5">
                <div>
                  <span className="text-xl font-black text-slate-900">{ourRating > 0 ? `${ourRating} ★` : '0 ★'}</span>
                  <span className="text-[9px] text-slate-400 block font-bold">OUR RATING</span>
                </div>
                <span className="text-xs text-slate-400 font-bold">vs</span>
                <div className="text-right">
                  <span className="text-lg font-black text-amber-500">
                    {hasCompetitor && compRating ? `${compRating} ★` : '—'}
                  </span>
                  <span className="text-[9px] text-slate-400 block font-bold">
                    {hasCompetitor ? `${selectedCompetitor?.competitorBrand} Rating` : 'NO COMP'}
                  </span>
                </div>
              </div>
              <div className="mt-2 text-[10px] font-semibold text-rose-600">
                {hasCompetitor && compRating !== null
                  ? compRating >= ourRating
                    ? `Competitor is +${(compRating - ourRating).toFixed(1)}★ ahead`
                    : `Our SKU is +${(ourRating - compRating).toFixed(1)}★ ahead`
                  : 'Standalone SKU · No competitor linked'}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Cumulative Review Count</div>
              <div className="flex items-baseline justify-between mt-1.5">
                <div>
                  <span className="text-xl font-black text-slate-900">{ourReviewCount.toLocaleString()}</span>
                  <span className="text-[9px] text-slate-400 block font-bold">OUR REVIEWS</span>
                </div>
                <span className="text-xs text-slate-400 font-bold">vs</span>
                <div className="text-right">
                  <span className="text-lg font-black text-slate-700">
                    {hasCompetitor && compReviewCount !== null ? compReviewCount.toLocaleString() : '—'}
                  </span>
                  <span className="text-[9px] text-slate-400 block font-bold">
                    {hasCompetitor ? `${selectedCompetitor?.competitorBrand} Reviews` : 'NO COMP'}
                  </span>
                </div>
              </div>
              <div className="mt-2 text-[10px] font-semibold text-slate-500">
                {hasCompetitor && compReviewCount !== null
                  ? compReviewCount >= ourReviewCount
                    ? `Competitor has +${(compReviewCount - ourReviewCount).toLocaleString()} more reviews`
                    : `Our SKU has +${(ourReviewCount - compReviewCount).toLocaleString()} more reviews`
                  : 'Link a competitor to compare volume'}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">5-Star Sentiment Share</div>
              <div className="flex items-baseline justify-between mt-1.5">
                <div>
                  <span className="text-xl font-black text-[#0052CC]">{ourStars[5]}%</span>
                  <span className="text-[9px] text-slate-400 block font-bold">OUR 5-STAR</span>
                </div>
                <span className="text-xs text-slate-400 font-bold">vs</span>
                <div className="text-right">
                  <span className="text-lg font-black text-slate-700">
                    {hasCompetitor && compStars ? `${compStars[5]}%` : '—'}
                  </span>
                  <span className="text-[9px] text-slate-400 block font-bold">
                    {hasCompetitor ? 'COMP 5-STAR' : 'NO COMP'}
                  </span>
                </div>
              </div>
              <div className="mt-2 text-[10px] font-semibold text-slate-500">
                {hasCompetitor && compStars
                  ? compStars[5] >= ourStars[5]
                    ? `Competitor is +${compStars[5] - ourStars[5]}% share ahead`
                    : `Our SKU is +${ourStars[5] - compStars[5]}% share ahead`
                  : 'Link a competitor to compare 5★ ratio'}
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Critical Reviews (1★ & 2★)</div>
              <div className="flex items-baseline justify-between mt-1.5">
                <div>
                  <span className="text-xl font-black text-rose-600">{ourCritical}%</span>
                  <span className="text-[9px] text-slate-400 block font-bold">OUR CRITICAL</span>
                </div>
                <span className="text-xs text-slate-400 font-bold">vs</span>
                <div className="text-right">
                  <span className="text-lg font-black text-slate-700">
                    {hasCompetitor && compCritical !== null ? `${compCritical}%` : '—'}
                  </span>
                  <span className="text-[9px] text-slate-400 block font-bold">
                    {hasCompetitor ? 'COMP CRITICAL' : 'NO COMP'}
                  </span>
                </div>
              </div>
              <div className="mt-2 text-[10px] font-semibold text-rose-600">
                {hasCompetitor && compCritical !== null
                  ? ourCritical >= compCritical
                    ? `Ours has +${ourCritical - compCritical}% higher critical risk`
                    : `Competitor has +${compCritical - ourCritical}% higher risk`
                  : 'Critical defect indicators'}
              </div>
            </div>
          </div>

          {/* 7. DUAL-AXIS RATING & REVIEW TRAJECTORY CHART (Image 2) */}
          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {hasCompetitor
                    ? `Rating & Review Trajectory: Our SKU vs Competitor ASIN`
                    : `Rating & Review Trajectory: Our SKU (${currentProduct?.identifier})`}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {hasCompetitor
                    ? `Comparing Our Product (${currentProduct?.identifier}) against ${selectedCompetitor?.competitorBrand} (${selectedCompetitor?.identifier}) from 2026-10-30 to 2026-11-29`
                    : `Historical rating & review accumulation for ${currentProduct?.identifier}.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                <div className="flex items-center gap-1.5 text-blue-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0052CC]"></span>
                  <span>Our Product: {ourRating}★ ({ourReviewCount} rev)</span>
                </div>
                {hasCompetitor && compRating && (
                  <div className="flex items-center gap-1.5 text-amber-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                    <span>{selectedCompetitor?.competitorBrand}: {compRating}★ ({compReviewCount?.toLocaleString()} rev)</span>
                  </div>
                )}
              </div>
            </div>

            {/* Trajectory Legend (Image 2) */}
            {hasCompetitor && (
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600 pt-1">
                <div className="flex items-center gap-1.5">
                  <span className="inline-block w-5 border-b-2 border-dashed border-[#F59E0B]" />
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B] -ml-2" />
                  <span>{selectedCompetitor?.competitorBrand} Rating ({selectedCompetitor?.identifier})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="inline-block w-5 border-b-2 border-dotted border-[#F59E0B]" />
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B] -ml-2" />
                  <span>{selectedCompetitor?.competitorBrand} Reviews</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="inline-block w-5 border-b-2 border-solid border-[#0052CC]" />
                  <span className="w-2 h-2 rounded-full bg-[#0052CC] -ml-2" />
                  <span>Our Rating ({currentProduct?.identifier})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="inline-block w-5 border-b-2 border-dotted border-[#0052CC]" />
                  <span className="w-2 h-2 rounded-full bg-[#0052CC] -ml-2" />
                  <span>Our Reviews</span>
                </div>
              </div>
            )}

            {/* Dual Y-Axis SVG Chart (Exact Match to Image 2) */}
            <div className="h-64 w-full bg-slate-50/40 rounded-lg border border-slate-100 p-4 relative flex flex-col justify-between">
              {/* Left Y Axis (0 - 5 Stars) */}
              <div className="absolute left-4 top-4 bottom-8 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400 font-mono">
                <span>5 ★</span>
                <span>4 ★</span>
                <span>3 ★</span>
                <span>2 ★</span>
                <span>0 ★</span>
              </div>

              {/* Right Y Axis (Reviews volume) */}
              <div className="absolute right-4 top-4 bottom-8 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400 font-mono text-right">
                <span>2.8k</span>
                <span>2.1k</span>
                <span>1.4k rev</span>
                <span>700 rev</span>
                <span>0 rev</span>
              </div>

              {/* SVG Curves matching Image 2 */}
              <svg className="w-full h-full relative z-10 px-8" preserveAspectRatio="none" viewBox="0 0 1000 200">
                {/* Horizontal reference gridlines */}
                <line x1="0" y1="20" x2="1000" y2="20" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="0" y1="60" x2="1000" y2="60" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="0" y1="100" x2="1000" y2="100" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="0" y1="140" x2="1000" y2="140" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="0" y1="180" x2="1000" y2="180" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />

                {/* Competitor Star Line (Dashed Orange with circles) */}
                {hasCompetitor && (
                  <>
                    <path
                      d="M 480 50 L 630 50 L 760 50 L 850 50 L 950 50"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2.5"
                      strokeDasharray="5 5"
                    />
                    <circle cx="480" cy="50" r="4" fill="#F59E0B" />
                    <circle cx="630" cy="50" r="4" fill="#F59E0B" />
                    <circle cx="760" cy="50" r="4" fill="#F59E0B" />
                    <circle cx="850" cy="50" r="4" fill="#F59E0B" />
                    <circle cx="950" cy="50" r="4" fill="#F59E0B" />
                  </>
                )}

                {/* Our Product Rating Line (Solid Blue curving down from 3.8★ to 0★ exactly as in Image 2) */}
                <path
                  d="M 470 65 C 510 90, 530 180, 560 180 L 630 180 L 760 180 L 850 180 L 950 180"
                  fill="none"
                  stroke="#0052CC"
                  strokeWidth="3"
                />
                <circle cx="470" cy="65" r="4.5" fill="#0052CC" />
                <circle cx="560" cy="180" r="4.5" fill="#0052CC" />
                <circle cx="630" cy="180" r="4.5" fill="#0052CC" />
                <circle cx="760" cy="180" r="4.5" fill="#0052CC" />
                <circle cx="850" cy="180" r="4.5" fill="#0052CC" />
                <circle cx="950" cy="180" r="4.5" fill="#0052CC" />
              </svg>

              {/* X Axis Dates (Image 2) */}
              <div className="flex justify-between text-[10px] text-slate-400 font-mono pt-2 border-t border-slate-200 px-6">
                <span>30 Oct</span>
                <span>31 Oct</span>
                <span>01 Nov</span>
                <span>02 Nov</span>
                <span>03 Nov</span>
                <span>06 Nov</span>
                <span>07 Nov</span>
                <span>08 Nov</span>
                <span>09 Nov</span>
                <span>10 Nov</span>
                <span>11 Nov</span>
                <span>12 Nov</span>
                <span>13 Nov</span>
                <span>14 Nov</span>
                <span>15 Nov</span>
                <span>16 Nov</span>
                <span>17 Nov</span>
                <span>18 Nov</span>
                <span>19 Nov</span>
                <span>20 Nov</span>
                <span>21 Nov</span>
                <span>22 Nov</span>
                <span>23 Nov</span>
                <span>24 Nov</span>
                <span>25 Nov</span>
                <span>26 Nov</span>
                <span>27 Nov</span>
                <span>28 Nov</span>
                <span>29 Nov</span>
              </div>
            </div>
          </div>

          {/* 8. CUSTOMER RATING & SENTIMENT BREAKDOWN + BENCHMARK LIST (Image 3) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left 2 Cols: Star Distribution & Defect Signal Summary */}
            <div className="lg:col-span-2 bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Customer Rating & Sentiment Breakdown</h3>
                  <p className="text-[11px] text-slate-500">
                    {hasCompetitor
                      ? `Comparing star distribution: Our SKU vs ${selectedCompetitor?.competitorBrand}`
                      : `Star rating distribution for Our SKU (${currentProduct?.identifier}).`}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-semibold">
                  <span className="flex items-center gap-1 text-[#0052CC]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0052CC]"></span> Our SKU ({ourRating}★)
                  </span>
                  {hasCompetitor && (
                    <span className="flex items-center gap-1 text-amber-500">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> {selectedCompetitor?.competitorBrand} ({compRating}★)
                    </span>
                  )}
                </div>
              </div>

              {/* Horizontal Comparison Bars (5★ to 1★) (Image 3) */}
              <div className="space-y-3 text-xs">
                {[5, 4, 3, 2, 1].map((star) => {
                  const ourPct = (ourStars as any)[star] || 0;
                  const compPct = compStars ? (compStars as any)[star] : null;
                  const diff = compPct !== null ? compPct - ourPct : null;
                  return (
                    <div key={star} className="flex items-center gap-3">
                      <span className="font-bold text-slate-600 w-6 shrink-0">{star} ★</span>
                      <div className="flex-1 space-y-1">
                        {/* Our Blue Bar */}
                        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#0052CC] rounded-full transition-all duration-300" style={{ width: `${ourPct}%` }}></div>
                        </div>
                        {/* Competitor Yellow Bar */}
                        {hasCompetitor && compPct !== null && (
                          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400 rounded-full transition-all duration-300" style={{ width: `${compPct}%` }}></div>
                          </div>
                        )}
                      </div>
                      <div className="text-[10px] font-mono w-36 text-right shrink-0">
                        <span className="text-[#0052CC] font-bold">{ourPct}%</span>
                        {hasCompetitor && compPct !== null && (
                          <>
                            <span className="text-slate-400"> vs </span>
                            <span className="text-amber-600 font-bold">{compPct}%</span>
                            {diff !== null && (
                              <span
                                className={`ml-1.5 px-1 py-0.2 rounded text-[9px] font-bold ${
                                  star === 1
                                    ? 'bg-rose-100 text-rose-700'
                                    : diff > 0
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {star === 1
                                  ? '+10% critical'
                                  : diff > 0
                                  ? `+${diff}% ${selectedCompetitor?.competitorBrand}`
                                  : `+${Math.abs(diff)}% Ours`}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sentiment Health & Defect Signal Summary (Image 3) */}
              <div className="pt-3 border-t border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  SENTIMENT HEALTH & DEFECT SIGNAL SUMMARY
                </span>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded">
                    <span className="text-[10px] text-emerald-800 font-bold block">Positive CSAT (4★ + 5★)</span>
                    <span className="text-base font-black text-emerald-700">
                      {ourCSAT}% {hasCompetitor && compCSAT !== null ? `vs ${compCSAT}%` : ''}
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      {hasCompetitor && compCSAT !== null
                        ? compCSAT >= ourCSAT
                          ? `${selectedCompetitor?.competitorBrand} is +${compCSAT - ourCSAT}% higher`
                          : `Our SKU is +${ourCSAT - compCSAT}% higher`
                        : 'Verified customer sentiment'}
                    </span>
                  </div>
                  <div className="p-3 bg-rose-50/60 border border-rose-200 rounded">
                    <span className="text-[10px] text-rose-800 font-bold block">Critical Risk (1★ + 2★)</span>
                    <span className="text-base font-black text-rose-700">
                      {ourCritical}% {hasCompetitor && compCritical !== null ? `vs ${compCritical}%` : ''}
                    </span>
                    <span className="text-[10px] text-rose-600 block mt-0.5">
                      {hasCompetitor && compCritical !== null
                        ? ourCritical >= compCritical
                          ? `Ours has +${ourCritical - compCritical}% higher critical risk`
                          : `Competitor has +${compCritical - ourCritical}% higher risk`
                        : 'Critical defect indicators'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-[10px] text-slate-600 font-bold block">Total Review Volume</span>
                    <span className="text-base font-black text-slate-900">
                      {ourReviewCount} {hasCompetitor && compReviewCount !== null ? `vs ${compReviewCount.toLocaleString()}` : ''}
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      {hasCompetitor && compReviewCount !== null
                        ? `${selectedCompetitor?.competitorBrand} has +${compReviewCount - ourReviewCount} more`
                        : 'Our verified reviews'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Col: Competitor Benchmark Overview List (Image 3) */}
            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm">Competitor Benchmark Overview</h3>
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-blue-100 text-[#0052CC] rounded">
                  {allCompetitors.length} Mapped
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Select a competitor below to compare ratings & sentiment distribution on the left.
              </p>

              <div className="space-y-2 overflow-y-auto max-h-80 pr-1 text-xs">
                {/* Our Listing Item (Always at top with Blue Outline) */}
                <div className="p-2.5 rounded-lg border bg-blue-50/60 border-blue-200 text-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-xs flex items-center gap-1.5 text-[#0052CC]">
                      <span className="px-1.5 py-0.2 bg-[#0052CC] text-white rounded text-[9px] font-bold">
                        OUR LISTING
                      </span>
                      <span>{currentProduct?.sku || currentProduct?.brand || 'Catalog'}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 mt-0.5">{currentProduct?.identifier}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-xs">{ourRating > 0 ? `${ourRating} ★` : '0 ★'}</div>
                    <div className="text-[10px] text-slate-400">{ourReviewCount} rev</div>
                  </div>
                </div>

                {/* Competitors List */}
                {allCompetitors.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    No competitors mapped yet. Click &apos;+ Map Competitor&apos; above.
                  </div>
                ) : (
                  allCompetitors.map((comp: any) => {
                    const isSelected = comp.id === selectedCompId;
                    return (
                      <div
                        key={comp.id}
                        onClick={() => setSelectedCompId(comp.id)}
                        className={`p-2.5 rounded-lg border cursor-pointer transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'bg-blue-50 border-blue-400 text-[#0052CC] shadow-2xs'
                            : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs flex items-center gap-1.5">
                            <span>{comp.competitorBrand}</span>
                            {isSelected && (
                              <span className="text-[9px] bg-[#0052CC] text-white px-1.5 rounded font-semibold uppercase">
                                COMPARING
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">{comp.identifier}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-amber-500 text-xs">
                            {comp.latestRating > 0 ? `${comp.latestRating} ★` : 'No rating'}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {comp.latestReviewCount ? `${comp.latestReviewCount.toLocaleString()} rev` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* 9. HISTORICAL REVIEW & RATING LOG (Image 4) */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Historical Review & Rating Log ({historicalRows.length} Records) • Comparing Our Product ({currentProduct?.identifier}) vs{' '}
                  {hasCompetitor ? selectedCompetitor?.competitorBrand : 'Single Listing'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Period: 2026-10-30 to 2026-11-29 • Verified Marketplace Crawl Snapshots
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono text-slate-400">Period: 2026-10-30 to 2026-11-29</span>
                <button
                  onClick={handleExportHistoricalLog}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#0052CC]" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-semibold">
                    <th className="py-2.5 px-4">Snapshot Date</th>
                    <th className="py-2.5 px-4">Our Rating</th>
                    <th className="py-2.5 px-4">Competitor Rating</th>
                    <th className="py-2.5 px-4">Rating Gap</th>
                    <th className="py-2.5 px-4">Verified Reviews</th>
                    <th className="py-2.5 px-4">5★ Sentiment %</th>
                    <th className="py-2.5 px-4">1★ & 2★ Critical %</th>
                    <th className="py-2.5 px-4">Product Title</th>
                    <th className="py-2.5 px-4">Health Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {historicalRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No crawl snapshots recorded yet for this product. Run a scrape to record history.
                      </td>
                    </tr>
                  ) : (
                    historicalRows.map((row: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-2.5 px-4 font-mono font-medium text-slate-800">{row.date}</td>
                        <td className="py-2.5 px-4">
                          <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold text-[10px]">
                            {row.ourR}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              hasCompetitor ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {row.compR}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-bold text-emerald-600">{row.gap}</td>
                        <td className="py-2.5 px-4 font-mono">{row.revs}</td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-800">{row.fiveStar}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-600">{row.crit}</td>
                        <td className="py-2.5 px-4 max-w-xs truncate text-slate-500">
                          {row.title}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW C: CUSTOMER REVIEWS & SENTIMENT */}
      {/* ========================================================================= */}
      {activeTab === 'customer_reviews' && (
        <div className="space-y-5">
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
              <Filter className="w-3.5 h-3.5" />
              <span>Filter:</span>
            </div>
            <Select
              value={reviewSentimentFilter}
              onChange={setReviewSentimentFilter}
              options={[
                { label: 'All Sentiments', value: 'ALL' },
                { label: 'Positive (4★–5★)', value: 'POSITIVE' },
                { label: 'Neutral (3★)', value: 'NEUTRAL' },
                { label: 'Negative (1★–2★)', value: 'NEGATIVE' },
              ]}
            />
            <Select
              value={reviewRatingFilter}
              onChange={setReviewRatingFilter}
              options={[
                { label: 'All Ratings', value: 'ALL' },
                { label: '5 Stars', value: '5' },
                { label: '4 Stars', value: '4' },
                { label: '3 Stars', value: '3' },
                { label: '2 Stars', value: '2' },
                { label: '1 Star', value: '1' },
              ]}
            />
            <button
              type="button"
              onClick={() => loadSkuReviews(!isBenchmarkProduct ? selectedProductId : undefined)}
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0052CC] hover:bg-[#0747A6] text-white rounded font-semibold transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${reviewsLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Reviews</span>
            </button>
          </div>

          {(() => {
            const positiveCount = skuReviews.filter((r: any) => r.sentimentTag === 'POSITIVE').length;
            const negativeCount = skuReviews.filter((r: any) => r.sentimentTag === 'NEGATIVE').length;
            const neutralCount = skuReviews.filter((r: any) => r.sentimentTag === 'NEUTRAL').length;
            const total = skuReviews.length;

            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Total Reviews</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{total}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Fetched from marketplace</div>
                </div>
                <div className="bg-white p-3.5 rounded-lg border border-emerald-200 shadow-xs">
                  <div className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">Positive</div>
                  <div className="text-2xl font-black text-emerald-600 mt-1">{positiveCount}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {total > 0 ? Math.round((positiveCount / total) * 100) : 0}% 4★–5★ share
                  </div>
                </div>
                <div className="bg-white p-3.5 rounded-lg border border-amber-200 shadow-xs">
                  <div className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider">Neutral</div>
                  <div className="text-2xl font-black text-amber-600 mt-1">{neutralCount}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {total > 0 ? Math.round((neutralCount / total) * 100) : 0}% 3★ share
                  </div>
                </div>
                <div className="bg-white p-3.5 rounded-lg border border-rose-200 shadow-xs">
                  <div className="text-[10px] font-semibold text-rose-600 uppercase tracking-wider">Critical</div>
                  <div className="text-2xl font-black text-rose-600 mt-1">{negativeCount}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {total > 0 ? Math.round((negativeCount / total) * 100) : 0}% 1★–2★ defect signal
                  </div>
                </div>
              </div>
            );
          })()}

          {skuThemes.length > 0 && (
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-2 text-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Review Themes &amp; Defect Signals
              </div>
              <div className="flex flex-wrap gap-2">
                {skuThemes.map((t: any) => (
                  <span
                    key={t.theme}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                      t.sentiment === 'NEGATIVE'
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : t.sentiment === 'POSITIVE'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {t.label} ({t.mentions} · {t.negativeSharePct}% neg)
                  </span>
                ))}
              </div>
            </div>
          )}

          {reviewsLoading ? (
            <div className="bg-white p-12 text-center text-xs text-slate-400 rounded-lg border border-slate-200">
              Loading customer reviews…
            </div>
          ) : (() => {
            const filtered = skuReviews.filter((r: any) => {
              if (reviewSentimentFilter !== 'ALL' && r.sentimentTag !== reviewSentimentFilter) return false;
              if (reviewRatingFilter !== 'ALL' && String(r.rating) !== reviewRatingFilter) return false;
              return true;
            });

            if (filtered.length === 0) {
              return (
                <div className="bg-white p-12 text-center rounded-lg border border-slate-200 text-xs text-slate-400 space-y-1.5">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <div className="font-semibold text-slate-600">No buyer reviews found</div>
                  <div className="text-slate-400">
                    {skuReviews.length === 0
                      ? 'Run a scrape with Customer Reviews enabled in Fetch Data, or select a tracked SKU with ingested reviews.'
                      : 'No reviews match the active sentiment or rating filter.'}
                  </div>
                </div>
              );
            }

            return (
              <div className="space-y-3">
                <div className="text-xs text-slate-500 font-medium">
                  Showing {filtered.length} of {skuReviews.length} reviews
                </div>
                {filtered.map((rev: any) => {
                  const sentBadge =
                    rev.sentimentTag === 'POSITIVE'
                      ? 'success'
                      : rev.sentimentTag === 'NEGATIVE'
                      ? 'danger'
                      : 'neutral';
                  const SentIcon =
                    rev.sentimentTag === 'NEGATIVE' ? ThumbsDown : ThumbsUp;

                  return (
                    <div
                      key={rev.id}
                      className="bg-white rounded-lg border border-slate-200 shadow-xs p-4 text-xs space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-500">
                            <Star className="w-3.5 h-3.5" />
                            <span>{rev.rating}.0</span>
                          </span>
                          <span className="font-bold text-slate-900 text-sm">{rev.title || 'Customer Review'}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {rev.product?.brand && (
                            <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {rev.product.brand}
                            </span>
                          )}
                          <Badge variant={sentBadge} size="sm">
                            <span className="inline-flex items-center gap-1">
                              <SentIcon className="w-3 h-3" />
                              {rev.sentimentTag || 'NEUTRAL'}
                            </span>
                          </Badge>
                        </div>
                      </div>

                      <p className="text-slate-700 leading-relaxed">{rev.content}</p>

                      {Array.isArray(rev.reviewImages) && rev.reviewImages.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {rev.reviewImages.slice(0, 4).map((imgUrl: string, idx: number) => (
                            <a
                              key={idx}
                              href={imgUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-[#0052CC] underline bg-slate-50 border border-slate-200 px-2 py-0.5 rounded"
                            >
                              Customer Photo {idx + 1}
                            </a>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{rev.verifiedPurchase ? 'Verified Marketplace Purchase' : 'Marketplace Buyer'}</span>
                          {rev.reviewerName && <span className="text-slate-500 font-normal">· {rev.reviewerName}</span>}
                          {rev.helpfulVotes > 0 && (
                            <span className="text-slate-500 font-normal">· {rev.helpfulVotes} helpful</span>
                          )}
                        </span>
                        <span>
                          {rev.reviewDate
                            ? new Date(rev.reviewDate).toLocaleDateString('en-IN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })
                            : 'Recent'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* Map Competitor Modal */}
      <Modal
        isOpen={isMapModalOpen}
        onClose={() => setIsMapModalOpen(false)}
        title="Map Competitor to This SKU"
        description="Add a competitor Amazon ASIN or Flipkart FSN to benchmark against your product."
      >
        <form onSubmit={handleMapCompetitorSubmit} className="space-y-4 text-xs">
          {mappingError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{mappingError}</span>
            </div>
          )}

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Our Selected Product:</span>
            <div className="font-bold text-slate-900 mt-0.5">{currentProduct?.title}</div>
            <div className="text-[11px] text-slate-500 font-mono">
              {currentProduct?.marketplace}: {currentProduct?.identifier}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Competitor Marketplace</label>
              <Select
                inputId="sku-comp-marketplace"
                value={newCompMarketplace}
                onChange={setNewCompMarketplace}
                options={[
                  { label: 'Amazon India', value: 'AMAZON_IN' },
                  { label: 'Flipkart', value: 'FLIPKART' },
                ]}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Competitor Brand Name</label>
              <input
                type="text"
                required
                placeholder="e.g. ApexHome, CrestLiving, LoomCraft"
                value={newCompBrand}
                onChange={(e) => setNewCompBrand(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded focus:border-[#0052CC] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Competitor Identifier ({newCompMarketplace === 'AMAZON_IN' ? 'ASIN' : 'FSN'}) *
            </label>
            <input
              type="text"
              required
              placeholder={newCompMarketplace === 'AMAZON_IN' ? 'e.g. B0DEMO9001' : 'e.g. FSNDEMO900100001'}
              value={newCompIdentifier}
              onChange={(e) => setNewCompIdentifier(e.target.value.trim().toUpperCase())}
              className="w-full p-2 border border-slate-300 rounded font-mono uppercase focus:border-[#0052CC] focus:outline-none font-bold"
            />
          </div>

          <div className="p-3 bg-blue-50/60 border border-blue-200 rounded text-[11px] text-blue-900 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#0052CC] shrink-0 mt-0.5" />
            <span>
              Once mapped, MarketPulse AI automatically benchmarks your price, discount depth, ratings, 5★ sentiment ratio, and critical defect complaints against this competitor.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsMapModalOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded font-semibold hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mappingSubmitting}
              className="px-4 py-2 bg-[#0052CC] text-white rounded font-semibold hover:bg-[#0747A6] disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              {mappingSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Mapping & Scraping...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Competitor Mapping</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
