import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const pincodes = await prisma.pincode.findMany({
    where: { workspaceId: auth.workspace.id },
    orderBy: { isDefault: 'desc' },
  });

  return NextResponse.json({ data: pincodes, meta: { requestId: crypto.randomUUID() } });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const { pincode, label, isDefault } = await req.json();

  if (!pincode || !/^\d{6}$/.test(pincode.trim())) {
    return NextResponse.json(
      { error: { message: 'Invalid Indian PIN. Must be exactly 6 numeric digits.' } },
      { status: 422 }
    );
  }

  const cleanPin = pincode.trim();

  if (isDefault) {
    await prisma.pincode.updateMany({
      where: { workspaceId: auth.workspace.id },
      data: { isDefault: false },
    });
  }

  const record = await prisma.pincode.upsert({
    where: {
      workspaceId_pincode: {
        workspaceId: auth.workspace.id,
        pincode: cleanPin,
      },
    },
    update: {
      label: label?.trim(),
      isDefault: !!isDefault,
      status: 'active',
    },
    create: {
      workspaceId: auth.workspace.id,
      pincode: cleanPin,
      label: label?.trim() || `Pincode ${cleanPin}`,
      isDefault: !!isDefault,
    },
  });

  return NextResponse.json({ data: record, meta: { requestId: crypto.randomUUID() } });
}

