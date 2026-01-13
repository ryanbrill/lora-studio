import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { projects, images } from '@/lib/db/schema';
import { updateProjectSchema } from '@/lib/utils/validators';
import { eq } from 'drizzle-orm';
import { promises as fs } from 'fs';
import path from 'path';
import { getProjectUploadDir, deleteFile, getThumbnailPath } from '@/lib/utils/file-storage';

// GET /api/projects/[id] - Get a single project
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (project.length === 0) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json(project[0]);
  } catch (error) {
    console.error('Error fetching project:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project' },
      { status: 500 }
    );
  }
}

// PATCH /api/projects/[id] - Update a project
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateProjectSchema.parse(body);

    const updated = await db
      .update(projects)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('Error updating project:', error);

    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid project data', details: error },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

// DELETE /api/projects/[id] - Delete a project
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if project exists
    const project = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (project.length === 0) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Get all images for this project
    const projectImages = await db
      .select()
      .from(images)
      .where(eq(images.projectId, id));

    // Delete all image files (main, thumbnail, cropped)
    for (const image of projectImages) {
      // Delete main image file
      const filePath = path.join('./public', image.filePath);
      await deleteFile(filePath);

      // Delete thumbnail
      const thumbPath = getThumbnailPath(image.projectId, image.id);
      await deleteFile(thumbPath);

      // Delete cropped image thumbnail
      const croppedPath = path.join(
        './public/uploads',
        image.projectId,
        `${image.id}_cropped.jpg`
      );
      await deleteFile(croppedPath);
    }

    // Delete from database (cascade will delete images and crop regions)
    await db.delete(projects).where(eq(projects.id, id));

    // Try to delete the project directory (will only succeed if empty or all files deleted)
    try {
      const projectDir = getProjectUploadDir(id);
      await fs.rmdir(projectDir);
    } catch (error) {
      // Ignore errors - directory might not be empty or might not exist
      console.log('Could not delete project directory:', error);
    }

    return NextResponse.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    );
  }
}
