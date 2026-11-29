import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  pincodeCreateBodySchema,
} from '@/lib/validation';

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
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { pincode, label, isDefault } = await parseJsonBody(req, pincodeCreateBodySchema);
    const cleanPin = pincode;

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
        label: label?.trim(),
        isDefault: !!isDefault,
      },
    });

    return NextResponse.json({ data: record, meta: { requestId: crypto.randomUUID() } });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
