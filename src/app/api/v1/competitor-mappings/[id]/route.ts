import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission } from '@/lib/permissions';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    if (!hasPermission(auth.membership.role, 'edit_catalog')) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Editors or higher can remove competitor mappings.' } },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Workspace tenant isolation
    const existing = await prisma.competitorMapping.findUnique({ where: { id } });
    if (!existing || existing.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Mapping not found' } }, { status: 404 });
    }

    await prisma.competitorMapping.delete({ where: { id } });

    return NextResponse.json({ data: { deleted: true }, meta: { requestId: crypto.randomUUID() } });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
