import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const plans = await prisma.plan.findMany({
      where: { active: true },
      orderBy: { priceMinor: 'asc' },
    });

    return NextResponse.json({
      data: plans.map((p) => {
        let features: string[] = [];
        if (p.featuresJson) {
          try {
            const parsed = JSON.parse(p.featuresJson);
            if (Array.isArray(parsed)) features = parsed.filter((f) => typeof f === 'string');
          } catch {
            // keep empty features
          }
        }

        return {
          id: p.id,
          name: p.name,
          credits: p.includedCredits,
          includedCredits: p.includedCredits,
          priceMinor: p.priceMinor,
          currency: p.currency,
          billingInterval: p.billingInterval,
          priceFormatted: `₹${(p.priceMinor / 100).toLocaleString('en-IN')}/mo`,
          effectiveRateFormatted: `${p.includedCredits.toLocaleString()} credits / month`,
          description: features.length ? features.join(' · ') : `${p.name} monthly plan`,
          features,
          limitsJson: p.limitsJson,
        };
      }),
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
