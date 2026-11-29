const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial system data...');

  // 1. Price List & Rates
  const priceList = await prisma.priceList.upsert({
    where: { version: 'v1.0' },
    update: {},
    create: {
      name: 'Standard Indian Marketplace Rate Card 2026',
      version: 'v1.0',
      currency: 'INR',
      status: 'active',
      rates: {
        create: [
          {
            marketplace: 'AMAZON_IN',
            requestType: 'PRODUCT_FETCH',
            pincodeMultiplier: 1.0,
            creditsPerTarget: 5,
            providerCostEstimateMinor: 15,
            active: true,
          },
          {
            marketplace: 'FLIPKART',
            requestType: 'PRODUCT_FETCH',
            pincodeMultiplier: 1.0,
            creditsPerTarget: 1,
            providerCostEstimateMinor: 5,
            active: true,
          },
          {
            marketplace: 'ALL',
            requestType: 'REVIEW_FETCH',
            pincodeMultiplier: 1.0,
            creditsPerTarget: 2,
            providerCostEstimateMinor: 10,
            active: true,
          },
        ],
      },
    },
  });

  // 2. Credit Packs (PRD Section 6.1)
  const packs = [
    { name: 'Starter Pack', credits: 250, priceMinor: 9900, sortOrder: 1, description: 'Instant top-up. Fetch 50 Amazon ASINs or 250 Flipkart FSNs. Download CSV immediately.' },
    { name: 'Growth Pack', credits: 1000, priceMinor: 29900, sortOrder: 2, description: 'For growing brands. 200 Amazon ASINs or 1,000 Flipkart checks with 2x review depth.' },
    { name: 'Pro Pack', credits: 3000, priceMinor: 69900, sortOrder: 3, description: 'Best value for daily competitor audits. 600 Amazon ASINs across Indian pincodes.' },
    { name: 'Business Pack', credits: 8000, priceMinor: 149900, sortOrder: 4, description: 'High-frequency tracking for multi-brand sellers and agencies.' },
    { name: 'Scale Pack', credits: 25000, priceMinor: 399900, sortOrder: 5, description: 'Enterprise volume with dedicated concurrency and deep review extraction.' },
  ];

  for (const pack of packs) {
    const existing = await prisma.creditPack.findFirst({ where: { name: pack.name } });
    if (!existing) {
      await prisma.creditPack.create({ data: pack });
    }
  }

  // 3. Plans (PRD Section 6.2)
  const plans = [
    {
      name: 'Starter',
      priceMinor: 149900,
      currency: 'INR',
      billingInterval: 'monthly',
      includedCredits: 1000,
      limitsJson: JSON.stringify({ workspaces: 1, pincodes: 1, frequencyHours: 72 }),
      featuresJson: JSON.stringify(['1,000 monthly credits', '1 Workspace', '1 Pincode', '72-hour automated schedule', 'CSV Exports']),
    },
    {
      name: 'Growth',
      priceMinor: 499900,
      currency: 'INR',
      billingInterval: 'monthly',
      includedCredits: 5000,
      limitsJson: JSON.stringify({ workspaces: 1, pincodes: 3, frequencyHours: 24 }),
      featuresJson: JSON.stringify(['5,000 monthly credits', '3 Pincodes', 'Daily 24-hr schedule', 'Email & Slack alerts', 'Historical trends (90 days)', 'Action Center']),
    },
    {
      name: 'Agency',
      priceMinor: 1299900,
      currency: 'INR',
      billingInterval: 'monthly',
      includedCredits: 15000,
      limitsJson: JSON.stringify({ workspaces: 5, pincodes: 10, frequencyHours: 6 }),
      featuresJson: JSON.stringify(['15,000 monthly credits', '5 Client Workspaces', '10 Pincodes', '6-hour schedule', 'Dedicated Slack alerts', 'White-label CSV/PDF reports']),
    },
  ];

  for (const plan of plans) {
    const existing = await prisma.plan.findFirst({ where: { name: plan.name } });
    if (!existing) {
      await prisma.plan.create({ data: plan });
    }
  }

  // 4. Demo User & Workspace
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('Password123!', salt);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@marketpulse.ai' },
    update: {},
    create: {
      email: 'demo@marketpulse.ai',
      name: 'Rohan Sharma',
      passwordHash,
      role: 'platform_admin',
      emailVerifiedAt: new Date(),
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: { slug: 'acme-brands' },
    update: {},
    create: {
      name: 'Acme Brands India',
      slug: 'acme-brands',
      ownerUserId: demoUser.id,
      defaultCurrency: 'INR',
      timezone: 'Asia/Kolkata',
      members: {
        create: {
          userId: demoUser.id,
          role: 'owner',
        },
      },
      wallet: {
        create: {
          availableCredits: 350,
          reservedCredits: 0,
        },
      },
    },
    include: {
      wallet: true,
    },
  });

  // Initial ledger entry for demo credits
  const existingLedger = await prisma.creditLedger.findFirst({
    where: { workspaceId: workspace.id, referenceType: 'promotional_grant' },
  });

  if (!existingLedger && workspace.wallet) {
    await prisma.creditLedger.create({
      data: {
        workspaceId: workspace.id,
        walletId: workspace.wallet.id,
        entryType: 'promotional_grant',
        amount: 350,
        balanceAfter: 350,
        referenceType: 'promotional_grant',
        referenceId: 'welcome-grant-001',
        idempotencyKey: `grant-welcome-${workspace.id}`,
        description: 'Welcome onboard promotional credit grant',
        createdBy: 'system',
      },
    });
  }

  // 5. Seed Pincodes
  const pincodes = [
    { pincode: '560001', label: 'Bengaluru Central (Karnataka)', isDefault: true },
    { pincode: '110001', label: 'Connaught Place, New Delhi', isDefault: false },
    { pincode: '400001', label: 'Mumbai Fort, Maharashtra', isDefault: false },
  ];

  for (const pin of pincodes) {
    await prisma.pincode.upsert({
      where: {
        workspaceId_pincode: {
          workspaceId: workspace.id,
          pincode: pin.pincode,
        },
      },
      update: {},
      create: {
        workspaceId: workspace.id,
        pincode: pin.pincode,
        label: pin.label,
        isDefault: pin.isDefault,
      },
    });
  }

  // 6. Seed Sample Products & Competitors
  const ownEarbuds = await prisma.product.upsert({
    where: {
      workspaceId_marketplace_identifier: {
        workspaceId: workspace.id,
        marketplace: 'AMAZON_IN',
        identifier: 'B0BDK62PDX',
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      marketplace: 'AMAZON_IN',
      identifier: 'B0BDK62PDX',
      title: 'Acme BassWave True Wireless Earbuds with 42H Playtime, ENx Tech',
      brand: 'Acme Audio',
      sku: 'ACME-BW-141',
      productType: 'own',
      targetPriceFloorMinor: 119900,
      targetPriceCeilMinor: 149900,
      status: 'active',
      createdBy: demoUser.id,
    },
  });

  const compEarbuds = await prisma.product.upsert({
    where: {
      workspaceId_marketplace_identifier: {
        workspaceId: workspace.id,
        marketplace: 'AMAZON_IN',
        identifier: 'B07S9R279V',
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      marketplace: 'AMAZON_IN',
      identifier: 'B07S9R279V',
      title: 'boAt Airdopes 141 Bluetooth TWS Earbuds with 42H Playtime',
      brand: 'boAt',
      sku: 'BOAT-AD-141',
      productType: 'competitor',
      status: 'active',
      createdBy: demoUser.id,
    },
  });

  const ownSmartwatch = await prisma.product.upsert({
    where: {
      workspaceId_marketplace_identifier: {
        workspaceId: workspace.id,
        marketplace: 'FLIPKART',
        identifier: 'SMWGR8F9PZ10QW8R',
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      marketplace: 'FLIPKART',
      identifier: 'SMWGR8F9PZ10QW8R',
      title: 'Acme Pulse Ultra 1.85" HD Display Bluetooth Calling Smartwatch',
      brand: 'Acme Fit',
      sku: 'ACME-PL-ULTRA',
      productType: 'own',
      targetPriceFloorMinor: 179900,
      targetPriceCeilMinor: 229900,
      status: 'active',
      createdBy: demoUser.id,
    },
  });

  const compSmartwatch = await prisma.product.upsert({
    where: {
      workspaceId_marketplace_identifier: {
        workspaceId: workspace.id,
        marketplace: 'FLIPKART',
        identifier: 'SMWFN56ZYYE0G1XZ',
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      marketplace: 'FLIPKART',
      identifier: 'SMWFN56ZYYE0G1XZ',
      title: 'Noise ColorFit Pulse 2 Max 1.85" Display Bluetooth Calling Smartwatch',
      brand: 'Noise',
      sku: 'NOISE-CF-MAX',
      productType: 'competitor',
      status: 'active',
      createdBy: demoUser.id,
    },
  });

  // Map competitors
  await prisma.competitorMapping.upsert({
    where: {
      workspaceId_ourProductId_competitorProductId: {
        workspaceId: workspace.id,
        ourProductId: ownEarbuds.id,
        competitorProductId: compEarbuds.id,
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      ourProductId: ownEarbuds.id,
      competitorProductId: compEarbuds.id,
      competitorBrand: 'boAt',
    },
  });

  await prisma.competitorMapping.upsert({
    where: {
      workspaceId_ourProductId_competitorProductId: {
        workspaceId: workspace.id,
        ourProductId: ownSmartwatch.id,
        competitorProductId: compSmartwatch.id,
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      ourProductId: ownSmartwatch.id,
      competitorProductId: compSmartwatch.id,
      competitorBrand: 'Noise',
    },
  });

  // Seed Historical & Recent Price Snapshots
  const now = new Date();
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const twoDaysAgo = new Date(Date.now() - 48 * 3600 * 1000);

  // Own Earbuds Snapshots
  await prisma.priceSnapshot.createMany({
    data: [
      {
        workspaceId: workspace.id,
        productId: ownEarbuds.id,
        marketplace: 'AMAZON_IN',
        identifier: 'B0BDK62PDX',
        pincode: '560001',
        sellingPriceMinor: 129900,
        mrpMinor: 449000,
        discountPct: 71,
        rating: 4.2,
        reviewCount: 3840,
        availabilityStatus: 'IN_STOCK',
        sellerName: 'Acme Official Store',
        buyboxStatus: 'WON',
        capturedAt: now,
      },
      {
        workspaceId: workspace.id,
        productId: ownEarbuds.id,
        marketplace: 'AMAZON_IN',
        identifier: 'B0BDK62PDX',
        pincode: '560001',
        sellingPriceMinor: 139900,
        mrpMinor: 449000,
        discountPct: 69,
        rating: 4.2,
        reviewCount: 3810,
        availabilityStatus: 'IN_STOCK',
        sellerName: 'Acme Official Store',
        buyboxStatus: 'WON',
        capturedAt: dayAgo,
      },
    ],
  });

  // Competitor Earbuds Snapshots
  await prisma.priceSnapshot.createMany({
    data: [
      {
        workspaceId: workspace.id,
        productId: compEarbuds.id,
        marketplace: 'AMAZON_IN',
        identifier: 'B07S9R279V',
        pincode: '560001',
        sellingPriceMinor: 119900,
        mrpMinor: 449000,
        discountPct: 73,
        rating: 4.1,
        reviewCount: 182450,
        availabilityStatus: 'IN_STOCK',
        sellerName: 'Appario Retail Private Ltd',
        buyboxStatus: 'WON',
        capturedAt: now,
      },
      {
        workspaceId: workspace.id,
        productId: compEarbuds.id,
        marketplace: 'AMAZON_IN',
        identifier: 'B07S9R279V',
        pincode: '560001',
        sellingPriceMinor: 139900,
        mrpMinor: 449000,
        discountPct: 69,
        rating: 4.1,
        reviewCount: 182000,
        availabilityStatus: 'IN_STOCK',
        sellerName: 'Appario Retail Private Ltd',
        buyboxStatus: 'WON',
        capturedAt: twoDaysAgo,
      },
    ],
  });

  // Flipkart Smartwatch Snapshots
  await prisma.priceSnapshot.createMany({
    data: [
      {
        workspaceId: workspace.id,
        productId: ownSmartwatch.id,
        marketplace: 'FLIPKART',
        identifier: 'SMWGR8F9PZ10QW8R',
        pincode: '560001',
        sellingPriceMinor: 199900,
        mrpMinor: 599900,
        discountPct: 66,
        rating: 4.3,
        reviewCount: 1240,
        availabilityStatus: 'IN_STOCK',
        sellerName: 'Acme Retail',
        buyboxStatus: 'WON',
        capturedAt: now,
      },
      {
        workspaceId: workspace.id,
        productId: compSmartwatch.id,
        marketplace: 'FLIPKART',
        identifier: 'SMWFN56ZYYE0G1XZ',
        pincode: '560001',
        sellingPriceMinor: 169900,
        mrpMinor: 599900,
        discountPct: 71,
        rating: 4.2,
        reviewCount: 29500,
        availabilityStatus: 'OUT_OF_STOCK',
        sellerName: 'RetailNet',
        buyboxStatus: 'LOST',
        capturedAt: now,
      },
    ],
  });

  // 7. Seed Revenue Action Center Alerts (PRD Section 5.10)
  await prisma.alert.createMany({
    data: [
      {
        workspaceId: workspace.id,
        productId: ownEarbuds.id,
        alertType: 'competitor_undercut',
        severity: 'high',
        title: 'Competitor boAt undercut price by ₹100 (-7.7%)',
        message: 'boAt Airdopes 141 dropped to ₹1,199 on Amazon India (Pincode: 560001). Acme BassWave is currently ₹1,299.',
        evidenceJson: JSON.stringify({
          ownPrice: 1299,
          competitorPrice: 1199,
          diff: -100,
          pincode: '560001',
          marketplace: 'AMAZON_IN',
        }),
        recommendedAction: 'Match competitor price at ₹1,199 or enable a ₹100 lightning coupon to defend conversion while preserving floor price (₹1,199 floor).',
        status: 'new',
      },
      {
        workspaceId: workspace.id,
        productId: ownSmartwatch.id,
        alertType: 'price_opportunity',
        severity: 'medium',
        title: 'Competitor Noise ColorFit went Out-of-Stock on Flipkart',
        message: 'Noise ColorFit Pulse 2 Max is currently OUT_OF_STOCK in Bengaluru (560001). Acme Pulse Ultra is in stock at ₹1,999.',
        evidenceJson: JSON.stringify({
          competitorStatus: 'OUT_OF_STOCK',
          ownStatus: 'IN_STOCK',
          pincode: '560001',
          marketplace: 'FLIPKART',
        }),
        recommendedAction: 'Increase sponsored ad spend / bid multiplier by 15% on Flipkart to capture high-intent search traffic switching from Noise.',
        status: 'new',
      },
    ],
  });

  // Seed sample reviews for own product
  await prisma.customerReview.createMany({
    data: [
      {
        workspaceId: workspace.id,
        productId: ownEarbuds.id,
        marketplace: 'AMAZON_IN',
        reviewIdentifier: 'R3872910481',
        rating: 5,
        title: 'Superb punchy bass and amazing battery life',
        content: 'I have used these earbuds for 3 weeks continuously. The soundstage is wide, gaming latency is negligible, and battery lasts more than 35 hours on medium volume. Unbeatable value in this price bracket!',
        verifiedPurchase: true,
        sentimentTag: 'POSITIVE',
        reviewDate: new Date(Date.now() - 3 * 24 * 3600 * 1000),
      },
      {
        workspaceId: workspace.id,
        productId: ownEarbuds.id,
        marketplace: 'AMAZON_IN',
        reviewIdentifier: 'R2948194012',
        rating: 2,
        title: 'Microphone picks up too much traffic noise on calls',
        content: 'Audio listening experience is good, but calling outdoors in Mumbai traffic is difficult. The other person complains of background bus and horn noise.',
        verifiedPurchase: true,
        sentimentTag: 'NEGATIVE',
        reviewDate: new Date(Date.now() - 5 * 24 * 3600 * 1000),
      },
    ],
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

