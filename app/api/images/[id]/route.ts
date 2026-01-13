import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { images } from '@/lib/db/schema';
import { updateImageSchema } from '@/lib/utils/validators';
import { deleteFile, getImagePath, getThumbnailPath } from '@/lib/utils/file-storage';
import { eq } from 'drizzle-orm';
import path from 'path';

// GET /api/images/[id] - Get a single image
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const image = await db
      .select()
      .from(images)
      .where(eq(images.id, id))
      .limit(1);

    if (image.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    return NextResponse.json(image[0]);
  } catch (error) {
    console.error('Error fetching image:', error);
    return NextResponse.json(
      { error: 'Failed to fetch image' },
      { status: 500 }
    );
  }
}

// PATCH /api/images/[id] - Update image (caption, metadata)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateImageSchema.parse(body);

    // Prepare update data
    const updateData: any = {
      updatedAt: new Date(),
    };

    if (validatedData.caption !== undefined) {
      updateData.caption = validatedData.caption;
    }

    if (validatedData.metadata !== undefined) {
      updateData.metadata = JSON.stringify(validatedData.metadata);
    }

    const updated = await db
      .update(images)
      .set(updateData)
      .where(eq(images.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('Error updating image:', error);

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

// DELETE /api/images/[id] - Delete an image
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Get image first to access file paths
    const image = await db
      .select()
      .from(images)
      .where(eq(images.id, id))
      .limit(1);

    if (image.length === 0) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const imageData = image[0];

    // Delete from database (this will cascade delete crop regions)
    await db.delete(images).where(eq(images.id, id));

    // Delete main image file
    const filePath = path.join('./public', imageData.filePath);
    await deleteFile(filePath);

    // Delete thumbnail
    const thumbPath = getThumbnailPath(imageData.projectId, imageData.id);
    await deleteFile(thumbPath);

    // Delete cropped image thumbnail
    const croppedPath = path.join(
      './public/uploads',
      imageData.projectId,
      `${imageData.id}_cropped.jpg`
    );
    await deleteFile(croppedPath);

    return NextResponse.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Error deleting image:', error);
    return NextResponse.json(
      { error: 'Failed to delete image' },
      { status: 500 }
    );
  }
}
