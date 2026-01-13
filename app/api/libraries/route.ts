import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { photoLibraries, libraryImages } from '@/lib/db/schema';
import { createLibrarySchema } from '@/lib/utils/validators';
import { randomUUID } from 'crypto';
import { sql, eq } from 'drizzle-orm';

// GET /api/libraries - List all libraries with image counts
export async function GET() {
  try {
    // Get all libraries with image counts
    const libraries = await db
      .select({
        id: photoLibraries.id,
        name: photoLibraries.name,
        description: photoLibraries.description,
        createdAt: photoLibraries.createdAt,
        updatedAt: photoLibraries.updatedAt,
        imageCount: sql<number>`count(${libraryImages.id})`,
      })
      .from(photoLibraries)
      .leftJoin(libraryImages, eq(photoLibraries.id, libraryImages.libraryId))
      .groupBy(photoLibraries.id)
      .orderBy(photoLibraries.createdAt);

    return NextResponse.json(libraries);
  } catch (error) {
    console.error('Error fetching libraries:', error);
    return NextResponse.json(
      { error: 'Failed to fetch libraries' },
      { status: 500 }
    );
  }
}

// POST /api/libraries - Create a new library
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = createLibrarySchema.parse(body);

    const newLibrary = {
      id: randomUUID(),
      ...validatedData,
    };

    await db.insert(photoLibraries).values(newLibrary);

    return NextResponse.json(newLibrary, { status: 201 });
  } catch (error) {
    console.error('Error creating library:', error);

    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid library data', details: error },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create library' },
      { status: 500 }
    );
  }
}
