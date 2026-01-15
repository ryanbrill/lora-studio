import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { images } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// PATCH /api/projects/[id]/images/reorder - Reorder project images
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { imageOrders } = body;

    console.log('Reorder request for project:', id);
    console.log('Received imageOrders:', imageOrders);

    if (!Array.isArray(imageOrders)) {
      return NextResponse.json(
        { error: 'imageOrders array is required' },
        { status: 400 }
      );
    }

    // Validate that all items have id and sortOrder
    for (const item of imageOrders) {
      if (!item.id || typeof item.sortOrder !== 'number') {
        return NextResponse.json(
          { error: 'Each item must have id and sortOrder' },
          { status: 400 }
        );
      }
    }

    // Update all images
    let updateCount = 0;
    try {
      for (const item of imageOrders) {
        console.log('Updating image:', item.id, 'to sortOrder:', item.sortOrder);
        await db
          .update(images)
          .set({
            sortOrder: item.sortOrder,
            updatedAt: new Date(),
          })
          .where(eq(images.id, item.id));
        updateCount++;
      }
      console.log('Successfully updated', updateCount, 'images');
    } catch (dbError) {
      console.error('Database error:', dbError);
      throw dbError;
    }

    console.log('Successfully updated', updateCount, 'images');
    return NextResponse.json({ success: true, updated: updateCount });
  } catch (error) {
    console.error('Error reordering project images:', error);
    return NextResponse.json(
      { error: 'Failed to reorder images' },
      { status: 500 }
    );
  }
}
