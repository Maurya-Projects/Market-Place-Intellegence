import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext, roleAllows } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { defaultScraperProvider } from '@/lib/scraper/adapter';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth || !roleAllows(auth.user.role, 'platform_admin')) {
      return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Platform admin access required' } }, { status: 403 });
    }

    const [workspacesCount, usersCount, ordersCount, jobsCount] = await Promise.all([
      prisma.workspace.count(),
      prisma.user.count(),
      prisma.order.count(),
      prisma.scrapeJob.count(),
    ]);

    // Financial totals
    const paidOrders = await prisma.order.findMany({
      where: { status: 'paid' },
      select: { totalMinor: true, creditsToGrant: true },
    });

    const totalGrossRevenueRupees = paidOrders.reduce((acc, o) => acc + o.totalMinor, 0) / 100;
    const totalCreditsSold = paidOrders.reduce((acc, o) => acc + o.creditsToGrant, 0);

    // Recent orders
    const recentOrders = await prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { workspace: true },
    });

    // Recent audit logs
    const auditLogs = await prisma.auditLog.findMany({
      take: 15,
      orderBy: { createdAt: 'desc' },
      include: { workspace: true },
    });

    const providerHealth = await defaultScraperProvider.healthCheck();

    return NextResponse.json({
      data: {
        stats: {
          workspacesCount,
          usersCount,
          ordersCount,
          jobsCount,
          totalGrossRevenueRupees,
          totalCreditsSold,
        },
        providerHealth,
        recentOrders: recentOrders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          workspaceName: o.workspace.name,
          status: o.status,
          totalFormatted: `₹${(o.totalMinor / 100).toLocaleString('en-IN')}`,
          credits: o.creditsToGrant,
          createdAt: o.createdAt,
        })),
        auditLogs,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

