import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission } from '@/lib/permissions';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  productPatchBodySchema,
} from '@/lib/validation';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        snapshots: {
          orderBy: { capturedAt: 'desc' },
          take: 30, // 30 history points
        },
        reviews: {
          orderBy: { scrapedAt: 'desc' },
          take: 20,
        },
        asOwnMappings: {
          include: {
            competitorProduct: {
              include: {
                snapshots: {
                  orderBy: { capturedAt: 'desc' },
                  take: 10,
                },
              },
            },
          },
        },
      },
    });

    if (!product || product.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Product not found' } }, { status: 404 });
    }

    return NextResponse.json({
      data: product,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    if (!hasPermission(auth.membership.role, 'edit_catalog')) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Editors or higher can edit catalog products.' } },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await parseJsonBody(req, productPatchBodySchema);

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing || existing.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Product not found' } }, { status: 404 });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        title: body.title !== undefined ? body.title : undefined,
        brand: body.brand !== undefined ? body.brand : undefined,
        sku: body.sku !== undefined ? body.sku : undefined,
        targetPriceFloorMinor: body.targetPriceFloor !== undefined ? Math.round(body.targetPriceFloor * 100) : undefined,
        targetPriceCeilMinor: body.targetPriceCeil !== undefined ? Math.round(body.targetPriceCeil * 100) : undefined,
        status: body.status !== undefined ? body.status : undefined,
      },
    });

    return NextResponse.json({ data: updated, meta: { requestId: crypto.randomUUID() } });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    if (!hasPermission(auth.membership.role, 'edit_catalog')) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Editors or higher can archive catalog products.' } },
        { status: 403 }
      );
    }

    const { id } = await params;
    // Workspace tenant isolation — verify ownership before mutating
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing || existing.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Product not found' } }, { status: 404 });
    }
    // Archive by default as per PRD Section 11.2
    const archived = await prisma.product.update({
      where: { id },
      data: { status: 'archived' },
    });

    return NextResponse.json({ data: archived, meta: { requestId: crypto.randomUUID() } });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

