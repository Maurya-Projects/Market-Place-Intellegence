import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const { id } = await params;
  const alert = await prisma.alert.findUnique({ where: { id } });

  if (!alert || alert.workspaceId !== auth.workspace.id) {
    return NextResponse.json({ error: { message: 'Alert not found' } }, { status: 404 });
  }

  const updated = await prisma.alert.update({
    where: { id },
    data: { status: 'resolved', resolvedAt: new Date() },
  });

  return NextResponse.json({ data: updated, meta: { requestId: crypto.randomUUID() } });
}

