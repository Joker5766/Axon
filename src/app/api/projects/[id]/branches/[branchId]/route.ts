import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; branchId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId, branchId } = await params;

    // Check project membership of current user
    const membership = await prisma.projectMember.findFirst({
      where: {
        projectId,
        userId: user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Find the branch to delete
    const branch = await prisma.branch.findFirst({
      where: {
        id: branchId,
        projectId,
      },
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found.' }, { status: 404 });
    }

    // Check if default branch
    const githubRepo = await prisma.gitHubRepository.findUnique({
      where: { projectId },
    });

    const defaultBranchName = githubRepo?.defaultBranch || 'main';
    if (branch.name === defaultBranchName) {
      return NextResponse.json(
        { error: `Cannot delete the default branch '${defaultBranchName}'.` },
        { status: 400 }
      );
    }

    // Perform delete
    await prisma.$transaction(async (tx) => {
      await tx.branch.delete({
        where: { id: branchId },
      });

      // Log activity
      await tx.activity.create({
        data: {
          projectId,
          userId: user.id,
          action: 'deleted branch',
          entityType: 'branch',
          entityName: branch.name,
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete branch error:', error);
    return NextResponse.json(
      { error: 'Failed to delete branch.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; branchId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId, branchId } = await params;
    const body = await request.json();
    const { name, parentBranchId } = body;

    // Check project membership of current user
    const membership = await prisma.projectMember.findFirst({
      where: {
        projectId,
        userId: user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Find the branch to update
    const branch = await prisma.branch.findFirst({
      where: {
        id: branchId,
        projectId,
      },
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found.' }, { status: 404 });
    }

    const updateData: any = {};

    if (name !== undefined) {
      const cleanName = name.trim();
      if (!cleanName) {
        return NextResponse.json({ error: 'Branch name cannot be empty.' }, { status: 400 });
      }

      // If name is changing, check for duplicates in the same project
      if (cleanName !== branch.name) {
        const duplicate = await prisma.branch.findFirst({
          where: {
            projectId,
            name: cleanName,
          },
        });
        if (duplicate) {
          return NextResponse.json({ error: `A branch named '${cleanName}' already exists.` }, { status: 400 });
        }
        updateData.name = cleanName;
      }
    }

    if (parentBranchId !== undefined) {
      if (parentBranchId === branchId) {
        return NextResponse.json({ error: 'A branch cannot be its own parent.' }, { status: 400 });
      }

      if (parentBranchId !== null) {
        // Verify parent branch exists and belongs to project
        const parentBranch = await prisma.branch.findFirst({
          where: {
            id: parentBranchId,
            projectId,
          },
        });
        if (!parentBranch) {
          return NextResponse.json({ error: 'Parent branch not found.' }, { status: 400 });
        }

        // Cycle check: make sure branchId is not an ancestor of parentBranchId
        let currentParentId = parentBranchId;
        const maxDepth = 20; // safety ceiling
        let depth = 0;
        while (currentParentId && depth < maxDepth) {
          if (currentParentId === branchId) {
            return NextResponse.json({ error: 'Cycle detected: Parent branch cannot be a descendant of this branch.' }, { status: 400 });
          }
          const parent = await prisma.branch.findUnique({
            where: { id: currentParentId },
            select: { parentBranchId: true }
          });
          currentParentId = parent?.parentBranchId || null;
          depth++;
        }
      }
      updateData.parentBranchId = parentBranchId;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No fields to update.' }, { status: 400 });
    }

    const updatedBranch = await prisma.branch.update({
      where: { id: branchId },
      data: updateData,
    });

    // Log activity
    await prisma.activity.create({
      data: {
        projectId,
        userId: user.id,
        action: 'updated branch',
        entityType: 'branch',
        entityName: updatedBranch.name,
      },
    });

    return NextResponse.json(updatedBranch);
  } catch (error) {
    console.error('Update branch error:', error);
    return NextResponse.json(
      { error: 'Failed to update branch.' },
      { status: 500 }
    );
  }
}

