import { NextRequest, NextResponse } from 'next/server';
import { IncomingForm, File as FormidableFile } from 'formidable';
import { Readable } from 'stream';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db';
import { images, projects } from '@/lib/db/schema';
import { imageProcessor } from '@/lib/services/image-processor';
import {
  ensureDir,
  getProjectUploadDir,
  generateUniqueFilename,
  getImagePath,
  getRelativeImagePath,
  getThumbnailPath,
  getRelativeThumbnailPath,
  isValidImageType,
  saveUploadedFile,
} from '@/lib/utils/file-storage';
import { eq } from 'drizzle-orm';

// GET /api/projects/[id]/images - List all images in a project
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const projectImages = await db
      .select()
      .from(images)
      .where(eq(images.projectId, id))
      .orderBy(images.createdAt);

    return NextResponse.json(projectImages);
  } catch (error) {
    console.error('Error fetching images:', error);
    return NextResponse.json(
      { error: 'Failed to fetch images' },
      { status: 500 }
    );
  }
}

// POST /api/projects/[id]/images - Upload images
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

    // Ensure upload directory exists
    await ensureDir(getProjectUploadDir(id));

    // Parse multipart form data
    const formData = await request.formData();
    const files = formData.getAll('files');

    if (files.length === 0) {
      return NextResponse.json({ error: 'No files uploaded' }, { status: 400 });
    }

    const uploadedImages = [];

    for (const file of files) {
      if (!(file instanceof File)) continue;

      // Validate file type
      if (!isValidImageType(file.type)) {
        console.warn(`Skipping invalid file type: ${file.type}`);
        continue;
      }

      const imageId = randomUUID();
      const filename = generateUniqueFilename(file.name);
      const filePath = getImagePath(id, filename);

      // Save file
      const arrayBuffer = await file.arrayBuffer();
      await saveUploadedFile(Buffer.from(arrayBuffer), id, filename);

      // Extract metadata
      const metadata = await imageProcessor.getMetadata(filePath);

      // Generate thumbnail
      const thumbnailPath = getThumbnailPath(id, imageId);
      await imageProcessor.generateThumbnail(filePath, thumbnailPath);

      // Insert into database
      const newImage = {
        id: imageId,
        projectId: id,
        filename,
        originalFilename: file.name,
        filePath: getRelativeImagePath(id, filename),
        fileSize: file.size,
        mimeType: file.type,
        width: metadata.width,
        height: metadata.height,
        aspectRatio: metadata.aspectRatio,
        caption: null,
        metadata: JSON.stringify({
          thumbnailPath: getRelativeThumbnailPath(id, imageId),
          format: metadata.format,
        }),
      };

      await db.insert(images).values(newImage);
      uploadedImages.push(newImage);
    }

    return NextResponse.json(
      { images: uploadedImages, count: uploadedImages.length },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error uploading images:', error);
    return NextResponse.json(
      { error: 'Failed to upload images' },
      { status: 500 }
    );
  }
}

// Disable body parsing for file uploads
export const config = {
  api: {
    bodyParser: false,
  },
};
