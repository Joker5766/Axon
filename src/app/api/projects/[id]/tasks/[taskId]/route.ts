import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId, taskId } = await params;
    const { status, assignedToId } = await request.json();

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

    // Verify task belongs to this project
    const task = await prisma.commonTask.findUnique({
      where: { id: taskId },
    });

    if (!task || task.projectId !== projectId) {
      return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
    }

    const updateData: any = {};
    if (status !== undefined) {
      updateData.status = status;
    }
    if (assignedToId !== undefined) {
      updateData.assignedToId = assignedToId || null;
    }

    const updatedTask = await prisma.commonTask.update({
      where: { id: taskId },
      data: updateData,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });

    return NextResponse.json({ task: updatedTask });
  } catch (error) {
    console.error('Update common task error:', error);
    return NextResponse.json(
      { error: 'Failed to update task.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId, taskId } = await params;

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

    // Verify task belongs to this project
    const task = await prisma.commonTask.findUnique({
      where: { id: taskId },
    });

    if (!task || task.projectId !== projectId) {
      return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
    }

    await prisma.commonTask.delete({
      where: { id: taskId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete common task error:', error);
    return NextResponse.json(
      { error: 'Failed to delete task.' },
      { status: 500 }
    );
  }
}
