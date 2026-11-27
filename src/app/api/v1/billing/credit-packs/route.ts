import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const packs = await prisma.creditPack.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });

    return NextResponse.json({
      data: packs.map((p) => ({
        id: p.id,
        name: p.name,
        credits: p.credits,
        priceMinor: p.priceMinor,
        currency: p.currency,
        priceFormatted: `₹${(p.priceMinor / 100).toLocaleString('en-IN')}`,
        effectiveRateFormatted: `₹${(p.priceMinor / 100 / p.credits).toFixed(2)} / credit`,
        description: p.description,
      })),
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

