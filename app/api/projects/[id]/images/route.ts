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
  isHeicFormat,
  isWebpFormat,
  saveUploadedFile,
} from '@/lib/utils/file-storage';
import path from 'path';
import { eq, sql } from 'drizzle-orm';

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
      .orderBy(images.sortOrder, images.createdAt);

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

    // Get max sort_order for this project
    const maxSortOrderResult = await db
      .select({ maxOrder: sql<number>`MAX(${images.sortOrder})` })
      .from(images)
      .where(eq(images.projectId, id));
    const nextSortOrder = (maxSortOrderResult[0]?.maxOrder ?? -1) + 1;

    for (const file of files) {
      if (!(file instanceof File)) continue;

      // Validate file type (check both MIME type and file extension)
      if (!isValidImageType(file.type, file.name)) {
        console.warn(`Skipping invalid file type: ${file.type} for file: ${file.name}`);
        continue;
      }

      const imageId = randomUUID();
      let filename = generateUniqueFilename(file.name);
      let mimeType = file.type;
      let fileSize = file.size;

      // Check if file needs conversion to JPEG
      const isHeic = isHeicFormat(file.type, file.name);
      const isWebp = isWebpFormat(file.type, file.name);
      const needsConversion = isHeic || isWebp;

      if (needsConversion) {
        // Generate filename with .jpg extension for converted file
        const baseFilename = path.basename(filename, path.extname(filename));
        filename = `${baseFilename}.jpg`;
        // Update MIME type to JPEG since we'll be converting
        mimeType = 'image/jpeg';
      } else if (file.type === 'application/octet-stream') {
        // Normalize MIME type for other supported formats that came as octet-stream
        const ext = file.name.toLowerCase().split('.').pop();
        if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
        else if (ext === 'png') mimeType = 'image/png';
      }

      const filePath = getImagePath(id, filename);

      // Save file
      const arrayBuffer = await file.arrayBuffer();

      if (needsConversion) {
        // Save temporary file
        const tempFilename = `temp_${randomUUID()}${path.extname(file.name)}`;
        const tempFilePath = getImagePath(id, tempFilename);
        await saveUploadedFile(Buffer.from(arrayBuffer), id, tempFilename);

        // Convert to JPEG based on format
        if (isHeic) {
          await imageProcessor.convertHeicToJpeg(tempFilePath, filePath);
        } else if (isWebp) {
          await imageProcessor.convertWebpToJpeg(tempFilePath, filePath);
        }

        // Delete temporary file
        const fs = await import('fs/promises');
        await fs.unlink(tempFilePath);

        // Update file size to the converted JPEG size
        const stats = await fs.stat(filePath);
        fileSize = stats.size;
      } else {
        // Save file directly
        await saveUploadedFile(Buffer.from(arrayBuffer), id, filename);
      }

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
        fileSize,
        mimeType,
        width: metadata.width,
        height: metadata.height,
        aspectRatio: metadata.aspectRatio,
        caption: null,
        metadata: JSON.stringify({
          thumbnailPath: getRelativeThumbnailPath(id, imageId),
          format: metadata.format,
        }),
        sortOrder: nextSortOrder + uploadedImages.length,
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
