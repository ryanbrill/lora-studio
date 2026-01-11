import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cropRegions, images } from '@/lib/db/schema';
import { createCropRegionSchema, updateCropRegionSchema } from '@/lib/utils/validators';
import { eq, and } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { imageProcessor } from '@/lib/services/image-processor';
import { getImagePath, getThumbnailPath } from '@/lib/utils/file-storage';

// GET /api/images/[id]/crops - List all crop regions for an image
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const crops = await db
      .select()
      .from(cropRegions)
      .where(eq(cropRegions.imageId, id))
      .orderBy(cropRegions.createdAt);

    return NextResponse.json(crops);
  } catch (error) {
    console.error('Error fetching crop regions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch crop regions' },
      { status: 500 }
    );
  }
}

// POST /api/images/[id]/crops - Create a new crop region
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify image exists
    const image = await db
      .select()
      .from(images)
      .where(eq(images.id, id))
      .limit(1);

    if (image.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const body = await request.json();
    const validatedData = createCropRegionSchema.parse(body);

    // If this crop is marked as active, deactivate all other crops for this image
    if (validatedData.isActive) {
      await db
        .update(cropRegions)
        .set({ isActive: false })
        .where(eq(cropRegions.imageId, id));
    }

    const newCrop = {
      id: randomUUID(),
      imageId: id,
      ...validatedData,
    };

    await db.insert(cropRegions).values(newCrop);

    // Regenerate thumbnail with crop
    try {
      const imageRecord = image[0];
      const imagePath = getImagePath(imageRecord.projectId, imageRecord.filename);
      const thumbnailPath = getThumbnailPath(imageRecord.projectId, imageRecord.id);

      await imageProcessor.generateCroppedThumbnail(
        imagePath,
        thumbnailPath,
        {
          x: validatedData.x,
          y: validatedData.y,
          width: validatedData.width,
          height: validatedData.height,
        }
      );
    } catch (thumbnailError) {
      console.error('Error regenerating thumbnail:', thumbnailError);
      // Don't fail the request if thumbnail generation fails
    }

    return NextResponse.json(newCrop, { status: 201 });
  } catch (error) {
    console.error('Error creating crop region:', error);

    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid crop data', details: error },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create crop region' },
      { status: 500 }
    );
  }
}

// PATCH /api/images/[id]/crops - Update a crop region (used for setting active)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Expect { cropId: string, isActive: boolean } or other updates
    const { cropId, ...updateData } = body;

    if (!cropId) {
      return NextResponse.json({ error: 'cropId is required' }, { status: 400 });
    }

    const validatedData = updateCropRegionSchema.parse(updateData);

    // If setting this crop as active, deactivate all other crops for this image
    if (validatedData.isActive === true) {
      await db
        .update(cropRegions)
        .set({ isActive: false })
        .where(eq(cropRegions.imageId, id));
    }

    const updated = await db
      .update(cropRegions)
      .set(validatedData)
      .where(and(eq(cropRegions.id, cropId), eq(cropRegions.imageId, id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Crop region not found' }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('Error updating crop region:', error);

    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid crop data', details: error },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update crop region' },
      { status: 500 }
    );
  }
}

// DELETE /api/images/[id]/crops - Delete a crop region
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const cropId = searchParams.get('cropId');

    if (!cropId) {
      return NextResponse.json({ error: 'cropId is required' }, { status: 400 });
    }

    const deleted = await db
      .delete(cropRegions)
      .where(and(eq(cropRegions.id, cropId), eq(cropRegions.imageId, id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: 'Crop region not found' }, { status: 404 });
    }

    // Regenerate thumbnail from full image (no crop)
    try {
      const imageRecord = await db
        .select()
        .from(images)
        .where(eq(images.id, id))
        .limit(1);

      if (imageRecord.length > 0) {
        const img = imageRecord[0];
        const imagePath = getImagePath(img.projectId, img.filename);
        const thumbnailPath = getThumbnailPath(img.projectId, img.id);

        await imageProcessor.generateThumbnail(imagePath, thumbnailPath);
      }
    } catch (thumbnailError) {
      console.error('Error regenerating thumbnail:', thumbnailError);
      // Don't fail the request if thumbnail generation fails
    }

    return NextResponse.json({ message: 'Crop region deleted successfully' });
  } catch (error) {
    console.error('Error deleting crop region:', error);
    return NextResponse.json(
      { error: 'Failed to delete crop region' },
      { status: 500 }
    );
  }
}
