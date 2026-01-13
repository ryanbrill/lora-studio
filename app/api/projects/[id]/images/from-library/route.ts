import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { projects } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { addLibraryImagesToProject } from '@/lib/services/library-to-project';

// POST /api/projects/[id]/images/from-library - Add images from library to project
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify project exists
    const project = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (project.length === 0) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Parse request body
    const body = await request.json();
    const { libraryImageIds } = body;

    if (!Array.isArray(libraryImageIds) || libraryImageIds.length === 0) {
      return NextResponse.json(
        { error: 'libraryImageIds array is required' },
        { status: 400 }
      );
    }

    // Add library images to project
    const result = await addLibraryImagesToProject(id, libraryImageIds);

    return NextResponse.json(
      {
        added: result.added,
        failed: result.failed,
        errors: result.errors,
        images: result.addedImages,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error adding library images to project:', error);
    return NextResponse.json(
      { error: 'Failed to add images from library' },
      { status: 500 }
    );
  }
}
