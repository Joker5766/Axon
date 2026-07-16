import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;

    // Check project membership
    const membership = await prisma.projectMember.findFirst({
      where: {
        projectId,
        userId: user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const note = await prisma.commonNote.findUnique({
      where: { projectId },
      include: {
        updatedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json({ note: note || null });
  } catch (error) {
    console.error('Fetch common note error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notes.' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;
    const { content } = await request.json();

    if (content === undefined) {
      return NextResponse.json({ error: 'Content is required.' }, { status: 400 });
    }

    // Check project membership
    const membership = await prisma.projectMember.findFirst({
      where: {
        projectId,
        userId: user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const note = await prisma.commonNote.upsert({
      where: { projectId },
      update: {
        content,
        updatedById: user.id,
      },
      create: {
        projectId,
        content,
        updatedById: user.id,
      },
      include: {
        updatedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json({ note });
  } catch (error) {
    console.error('Update common note error:', error);
    return NextResponse.json(
      { error: 'Failed to update notes.' },
      { status: 500 }
    );
  }
}
