import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const { id } = await params;
  const pin = await prisma.pincode.findUnique({ where: { id } });

  if (!pin || pin.workspaceId !== auth.workspace.id) {
    return NextResponse.json({ error: { message: 'Pincode not found' } }, { status: 404 });
  }

  await prisma.pincode.delete({ where: { id } });

  return NextResponse.json({
    data: { message: 'Pincode removed successfully' },
    meta: { requestId: crypto.randomUUID() },
  });
}

