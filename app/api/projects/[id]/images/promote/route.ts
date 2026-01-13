import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { projects } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import {
  promoteProjectImagesToLibrary,
  createLibraryAndPromoteImages,
} from '@/lib/services/project-to-library';

interface PromoteRequestBody {
  imageIds: string[];
  targetLibraryId: string;
  // For creating a new library
  libraryName?: string;
  libraryDescription?: string;
  // Options
  skipDuplicates?: boolean;
}

// POST /api/projects/[id]/images/promote - Promote images to library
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
    const body: PromoteRequestBody = await request.json();
    const { imageIds, targetLibraryId, libraryName, libraryDescription, skipDuplicates = true } =
      body;

    if (!Array.isArray(imageIds) || imageIds.length === 0) {
      return NextResponse.json(
        { error: 'imageIds array is required and cannot be empty' },
        { status: 400 }
      );
    }

    if (!targetLibraryId) {
      return NextResponse.json({ error: 'targetLibraryId is required' }, { status: 400 });
    }

    // Check if we need to create a new library
    if (targetLibraryId === 'new') {
      if (!libraryName || libraryName.trim() === '') {
        return NextResponse.json(
          { error: 'libraryName is required when creating a new library' },
          { status: 400 }
        );
      }

      // Create library and promote images
      const { library, result } = await createLibraryAndPromoteImages(
        libraryName.trim(),
        libraryDescription?.trim() || null,
        imageIds,
        { skipDuplicates }
      );

      return NextResponse.json(
        {
          promoted: result.promoted,
          skipped: result.skipped,
          failed: result.failed,
          duplicates: result.duplicates,
          errors: result.errors,
          images: result.promotedImages,
          library,
        },
        { status: 201 }
      );
    }

    // Promote to existing library
    const result = await promoteProjectImagesToLibrary(imageIds, targetLibraryId, {
      skipDuplicates,
    });

    return NextResponse.json(
      {
        promoted: result.promoted,
        skipped: result.skipped,
        failed: result.failed,
        duplicates: result.duplicates,
        errors: result.errors,
        images: result.promotedImages,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error promoting images to library:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Failed to promote images to library',
      },
      { status: 500 }
    );
  }
}
