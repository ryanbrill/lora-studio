import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { libraryImages } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { imageProcessor } from '@/lib/services/image-processor';
import {
  getLibraryCroppedThumbnailPath,
  deleteFile,
} from '@/lib/utils/file-storage';
import path from 'path';

// POST /api/libraries/images/[imageId]/crop - Save default crop for library image
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const { imageId } = await params;
    const body = await request.json();

    // Validate crop data
    const { x, y, width, height, croppedAreaX, croppedAreaY, croppedAreaWidth, croppedAreaHeight, zoom } = body;
    if (
      typeof x !== 'number' ||
      typeof y !== 'number' ||
      typeof width !== 'number' ||
      typeof height !== 'number'
    ) {
      return NextResponse.json(
        { error: 'Invalid crop data. Expected x, y, width, height as numbers' },
        { status: 400 }
      );
    }

    // Get the library image
    const image = await db
      .select()
      .from(libraryImages)
      .where(eq(libraryImages.id, imageId))
      .limit(1);

    if (image.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const imageData = image[0];
    const cropData = JSON.stringify({
      x,
      y,
      width,
      height,
      croppedAreaX,
      croppedAreaY,
      croppedAreaWidth,
      croppedAreaHeight,
      zoom,
    });

    // Update the library image with default crop data
    const updated = await db
      .update(libraryImages)
      .set({
        defaultCropData: cropData,
        updatedAt: new Date(),
      })
      .where(eq(libraryImages.id, imageId))
      .returning();

    // Generate cropped thumbnail
    try {
      const originalPath = path.join('./public', imageData.originalPath);
      const croppedThumbPath = getLibraryCroppedThumbnailPath(
        imageData.libraryId,
        imageData.id
      );

      await imageProcessor.generateCroppedThumbnail(
        originalPath,
        croppedThumbPath,
        { x, y, width, height },
        256
      );
    } catch (thumbnailError) {
      console.error('Error generating cropped thumbnail:', thumbnailError);
      // Don't fail the request if thumbnail generation fails
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('Error saving crop:', error);
    return NextResponse.json(
      { error: 'Failed to save crop' },
      { status: 500 }
    );
  }
}

// PATCH /api/libraries/images/[imageId]/crop - Update default crop
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const { imageId } = await params;
    const body = await request.json();

    // Validate crop data
    const { x, y, width, height, croppedAreaX, croppedAreaY, croppedAreaWidth, croppedAreaHeight, zoom } = body;
    if (
      typeof x !== 'number' ||
      typeof y !== 'number' ||
      typeof width !== 'number' ||
      typeof height !== 'number'
    ) {
      return NextResponse.json(
        { error: 'Invalid crop data. Expected x, y, width, height as numbers' },
        { status: 400 }
      );
    }

    // Get the library image
    const image = await db
      .select()
      .from(libraryImages)
      .where(eq(libraryImages.id, imageId))
      .limit(1);

    if (image.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const imageData = image[0];
    const cropData = JSON.stringify({
      x,
      y,
      width,
      height,
      croppedAreaX,
      croppedAreaY,
      croppedAreaWidth,
      croppedAreaHeight,
      zoom,
    });

    // Update the library image with new crop data
    const updated = await db
      .update(libraryImages)
      .set({
        defaultCropData: cropData,
        updatedAt: new Date(),
      })
      .where(eq(libraryImages.id, imageId))
      .returning();

    // Regenerate cropped thumbnail
    try {
      const originalPath = path.join('./public', imageData.originalPath);
      const croppedThumbPath = getLibraryCroppedThumbnailPath(
        imageData.libraryId,
        imageData.id
      );

      // Delete existing cropped thumbnail
      await deleteFile(croppedThumbPath);

      // Generate new cropped thumbnail
      await imageProcessor.generateCroppedThumbnail(
        originalPath,
        croppedThumbPath,
        { x, y, width, height },
        256
      );
    } catch (thumbnailError) {
      console.error('Error regenerating cropped thumbnail:', thumbnailError);
      // Don't fail the request if thumbnail generation fails
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('Error updating crop:', error);
    return NextResponse.json(
      { error: 'Failed to update crop' },
      { status: 500 }
    );
  }
}

// DELETE /api/libraries/images/[imageId]/crop - Remove default crop
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const { imageId } = await params;

    // Get the library image
    const image = await db
      .select()
      .from(libraryImages)
      .where(eq(libraryImages.id, imageId))
      .limit(1);

    if (image.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const imageData = image[0];

    // Remove crop data from database
    const updated = await db
      .update(libraryImages)
      .set({
        defaultCropData: null,
        updatedAt: new Date(),
      })
      .where(eq(libraryImages.id, imageId))
      .returning();

    // Delete cropped thumbnail
    try {
      const croppedThumbPath = getLibraryCroppedThumbnailPath(
        imageData.libraryId,
        imageData.id
      );
      await deleteFile(croppedThumbPath);
    } catch (thumbnailError) {
      console.error('Error deleting cropped thumbnail:', thumbnailError);
      // Don't fail the request if thumbnail deletion fails
    }

    return NextResponse.json({
      message: 'Crop removed successfully',
      image: updated[0],
    });
  } catch (error) {
    console.error('Error removing crop:', error);
    return NextResponse.json(
      { error: 'Failed to remove crop' },
      { status: 500 }
    );
  }
}
