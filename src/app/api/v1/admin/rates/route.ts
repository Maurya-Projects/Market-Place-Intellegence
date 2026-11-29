import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext, roleAllows } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  adminRatePatchBodySchema,
} from '@/lib/validation';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth || !roleAllows(auth.user.role, 'platform_admin')) {
      return NextResponse.json({ error: { code: 'FORBIDDEN' } }, { status: 403 });
    }

    const priceList = await prisma.priceList.findFirst({
      where: { status: 'active' },
      include: { rates: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      data: priceList,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth || !roleAllows(auth.user.role, 'platform_admin')) {
      return NextResponse.json({ error: { code: 'FORBIDDEN' } }, { status: 403 });
    }

    const { rateId, creditsPerTarget } = await parseJsonBody(req, adminRatePatchBodySchema);

    const updated = await prisma.creditRate.update({
      where: { id: rateId },
      data: { creditsPerTarget },
    });

    return NextResponse.json({
      data: updated,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

