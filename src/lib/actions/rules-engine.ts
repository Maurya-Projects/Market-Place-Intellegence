import { prisma } from '../prisma';

/**
 * Revenue Action Center Rule Engine (PRD Section 5.10):
 * Evaluates fresh marketplace snapshots against our products and competitor mappings.
 * Generates prioritized actionable intelligence cards with evidence and recommended actions.
 */
export async function evaluateRulesForWorkspace(workspaceId: string) {
  // 1. Fetch active competitor mappings for this workspace
  const mappings = await prisma.competitorMapping.findMany({
    where: { workspaceId, status: 'active' },
    include: {
      ourProduct: {
        include: {
          snapshots: {
            orderBy: { capturedAt: 'desc' },
            take: 2,
          },
        },
      },
      competitorProduct: {
        include: {
          snapshots: {
            orderBy: { capturedAt: 'desc' },
            take: 2,
          },
        },
      },
    },
  });

  for (const map of mappings) {
    const ourProduct = map.ourProduct;
    const compProduct = map.competitorProduct;

    const ourLatestSnap = ourProduct.snapshots[0];
    const compLatestSnap = compProduct.snapshots[0];

    if (!ourLatestSnap || !compLatestSnap) continue;

    // RULE 1: Competitor Undercut
    // If competitor price is lower than our price
    if (compLatestSnap.sellingPriceMinor < ourLatestSnap.sellingPriceMinor) {
      const diffMinor = ourLatestSnap.sellingPriceMinor - compLatestSnap.sellingPriceMinor;
      const diffRupees = diffMinor / 100;
      const diffPct = Math.round((diffMinor / ourLatestSnap.sellingPriceMinor) * 100);

      const title = `Competitor ${map.competitorBrand || compProduct.brand || 'Competitor'} undercut price by ₹${diffRupees} (-${diffPct}%)`;
      const message = `${compProduct.title} is priced at ₹${compLatestSnap.sellingPriceMinor / 100} on ${compProduct.marketplace} (PIN: ${compLatestSnap.pincode}). Your product is ₹${ourLatestSnap.sellingPriceMinor / 100}.`;

      const recommendedAction = ourProduct.targetPriceFloorMinor && (compLatestSnap.sellingPriceMinor >= ourProduct.targetPriceFloorMinor)
        ? `Match competitor price at ₹${compLatestSnap.sellingPriceMinor / 100} or offer a limited lightning deal (Target floor is ₹${ourProduct.targetPriceFloorMinor / 100}).`
        : `Competitor is below your configured floor price (₹${(ourProduct.targetPriceFloorMinor || 0) / 100}). Highlight premium features or bundle warranty instead of racing to the bottom.`;

      // Check if open alert already exists
      const existing = await prisma.alert.findFirst({
        where: {
          workspaceId,
          productId: ourProduct.id,
          alertType: 'competitor_undercut',
          status: 'new',
        },
      });

      if (!existing) {
        await prisma.alert.create({
          data: {
            workspaceId,
            productId: ourProduct.id,
            alertType: 'competitor_undercut',
            severity: 'high',
            title,
            message,
            evidenceJson: JSON.stringify({
              ourPrice: ourLatestSnap.sellingPriceMinor / 100,
              competitorPrice: compLatestSnap.sellingPriceMinor / 100,
              difference: diffRupees,
              diffPct,
              pincode: compLatestSnap.pincode,
              marketplace: compProduct.marketplace,
            }),
            recommendedAction,
            status: 'new',
          },
        });
      }
    }

    // RULE 2: Competitor Stockout / Price Opportunity
    // If competitor is OUT_OF_STOCK while our product is IN_STOCK
    if (compLatestSnap.availabilityStatus === 'OUT_OF_STOCK' && ourLatestSnap.availabilityStatus === 'IN_STOCK') {
      const existingStockoutAlert = await prisma.alert.findFirst({
        where: {
          workspaceId,
          productId: ourProduct.id,
          alertType: 'price_opportunity',
          status: 'new',
        },
      });

      if (!existingStockoutAlert) {
        await prisma.alert.create({
          data: {
            workspaceId,
            productId: ourProduct.id,
            alertType: 'price_opportunity',
            severity: 'medium',
            title: `Revenue Opportunity: Competitor ${map.competitorBrand || compProduct.brand} went Out-of-Stock`,
            message: `${compProduct.title} is currently OUT_OF_STOCK in pincode ${compLatestSnap.pincode}. Your product is in stock!`,
            evidenceJson: JSON.stringify({
              competitorStatus: 'OUT_OF_STOCK',
              ourStatus: 'IN_STOCK',
              pincode: compLatestSnap.pincode,
              marketplace: compProduct.marketplace,
            }),
            recommendedAction: `Boost sponsored product search bids by 15-20% on ${ourProduct.marketplace} to acquire competitor shoppers during their stockout window.`,
            status: 'new',
          },
        });
      }
    }

    // RULE 3: Our Stockout Alert
    if (ourLatestSnap.availabilityStatus === 'OUT_OF_STOCK') {
      const existingOurStockout = await prisma.alert.findFirst({
        where: {
          workspaceId,
          productId: ourProduct.id,
          alertType: 'our_stockout',
          status: 'new',
        },
      });

      if (!existingOurStockout) {
        await prisma.alert.create({
          data: {
            workspaceId,
            productId: ourProduct.id,
            alertType: 'our_stockout',
            severity: 'high',
            title: `CRITICAL: Your product is Out-of-Stock in Pincode ${ourLatestSnap.pincode}`,
            message: `${ourProduct.title} is currently showing OUT_OF_STOCK on ${ourProduct.marketplace}. Immediate revenue loss detected.`,
            evidenceJson: JSON.stringify({
              status: 'OUT_OF_STOCK',
              pincode: ourLatestSnap.pincode,
              marketplace: ourProduct.marketplace,
            }),
            recommendedAction: 'Verify warehouse inventory levels and replenish FBA/FBF fulfillment centers immediately.',
            status: 'new',
          },
        });
      }
    }
  }
}

