import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { libraryImages } from '@/lib/db/schema';
import { updateLibraryImageSchema } from '@/lib/utils/validators';
import {
  deleteFile,
  getLibraryCroppedThumbnailPath,
} from '@/lib/utils/file-storage';
import { eq } from 'drizzle-orm';
import path from 'path';

// GET /api/libraries/images/[imageId] - Get a single library image
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const { imageId } = await params;
    const image = await db
      .select()
      .from(libraryImages)
      .where(eq(libraryImages.id, imageId))
      .limit(1);

    if (image.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    return NextResponse.json(image[0]);
  } catch (error) {
    console.error('Error fetching library image:', error);
    return NextResponse.json(
      { error: 'Failed to fetch image' },
      { status: 500 }
    );
  }
}

// PATCH /api/libraries/images/[imageId] - Update library image (default caption and/or crop)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const { imageId } = await params;
    const body = await request.json();
    const validatedData = updateLibraryImageSchema.parse(body);

    // Prepare update data
    const updateData: any = {
      updatedAt: new Date(),
    };

    if (validatedData.defaultCaption !== undefined) {
      updateData.defaultCaption = validatedData.defaultCaption;
    }

    if (validatedData.defaultCropData !== undefined) {
      updateData.defaultCropData = validatedData.defaultCropData;
    }

    const updated = await db
      .update(libraryImages)
      .set(updateData)
      .where(eq(libraryImages.id, imageId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('Error updating library image:', error);

    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid image data', details: error },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update image' },
      { status: 500 }
    );
  }
}

// DELETE /api/libraries/images/[imageId] - Delete a library image
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const { imageId } = await params;

    // Get image first to access file paths
    const image = await db
      .select()
      .from(libraryImages)
      .where(eq(libraryImages.id, imageId))
      .limit(1);

    if (image.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const imageData = image[0];

    // Delete from database
    await db.delete(libraryImages).where(eq(libraryImages.id, imageId));

    // Delete original image file
    const originalPath = path.join('./public', imageData.originalPath);
    await deleteFile(originalPath);

    // Delete thumbnail
    const thumbPath = path.join('./public', imageData.thumbnailPath);
    await deleteFile(thumbPath);

    // Delete cropped thumbnail if it exists
    const croppedPath = getLibraryCroppedThumbnailPath(imageData.libraryId, imageData.id);
    await deleteFile(croppedPath);

    return NextResponse.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Error deleting library image:', error);
    return NextResponse.json(
      { error: 'Failed to delete image' },
      { status: 500 }
    );
  }
}
