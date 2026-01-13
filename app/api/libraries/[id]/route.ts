import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { photoLibraries, libraryImages } from '@/lib/db/schema';
import { updateLibrarySchema } from '@/lib/utils/validators';
import { eq } from 'drizzle-orm';
import { promises as fs } from 'fs';
import path from 'path';
import { deleteFile } from '@/lib/utils/file-storage';

// GET /api/libraries/[id] - Get a single library with metadata
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const library = await db
      .select()
      .from(photoLibraries)
      .where(eq(photoLibraries.id, id))
      .limit(1);

    if (library.length === 0) {
      return NextResponse.json({ error: 'Library not found' }, { status: 404 });
    }

    return NextResponse.json(library[0]);
  } catch (error) {
    console.error('Error fetching library:', error);
    return NextResponse.json(
      { error: 'Failed to fetch library' },
      { status: 500 }
    );
  }
}

// PATCH /api/libraries/[id] - Update a library (name, description)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateLibrarySchema.parse(body);

    const updated = await db
      .update(photoLibraries)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(photoLibraries.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Library not found' }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('Error updating library:', error);

    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid library data', details: error },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update library' },
      { status: 500 }
    );
  }
}

// DELETE /api/libraries/[id] - Delete a library and all associated images/files
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if library exists
    const library = await db
      .select()
      .from(photoLibraries)
      .where(eq(photoLibraries.id, id))
      .limit(1);

    if (library.length === 0) {
      return NextResponse.json({ error: 'Library not found' }, { status: 404 });
    }

    // Get all images for this library
    const images = await db
      .select()
      .from(libraryImages)
      .where(eq(libraryImages.libraryId, id));

    // Delete all image files (original, thumbnail, cropped thumbnail)
    for (const image of images) {
      // Delete original image
      const originalPath = path.join('./public', image.originalPath);
      await deleteFile(originalPath);

      // Delete thumbnail
      const thumbPath = path.join('./public', image.thumbnailPath);
      await deleteFile(thumbPath);

      // Delete cropped thumbnail if it exists
      const croppedThumbPath = path.join(
        './public/uploads/libraries',
        id,
        'thumbnails',
        `${image.id}-crop-thumb.jpg`
      );
      await deleteFile(croppedThumbPath);
    }

    // Delete from database (cascade will delete library images)
    await db.delete(photoLibraries).where(eq(photoLibraries.id, id));

    // Try to delete the library directory
    try {
      const libraryDir = path.join('./public/uploads/libraries', id);
      await fs.rm(libraryDir, { recursive: true, force: true });
    } catch (error) {
      // Ignore errors - directory might not exist
      console.log('Could not delete library directory:', error);
    }

    return NextResponse.json({ message: 'Library deleted successfully' });
  } catch (error) {
    console.error('Error deleting library:', error);
    return NextResponse.json(
      { error: 'Failed to delete library' },
      { status: 500 }
    );
  }
}
