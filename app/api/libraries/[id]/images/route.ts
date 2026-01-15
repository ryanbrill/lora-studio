import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db';
import { libraryImages, photoLibraries } from '@/lib/db/schema';
import { imageProcessor } from '@/lib/services/image-processor';
import { computeFileHash, findDuplicateInLibrary } from '@/lib/services/content-hasher';
import {
  ensureDir,
  generateUniqueFilename,
  getLibraryOriginalsDir,
  getLibraryThumbnailsDir,
  getLibraryImagePath,
  getRelativeLibraryImagePath,
  getLibraryThumbnailPath,
  getRelativeLibraryThumbnailPath,
  isValidImageType,
  isHeicFormat,
  isWebpFormat,
} from '@/lib/utils/file-storage';
import path from 'path';
import { eq, desc, sql } from 'drizzle-orm';
import { promises as fs } from 'fs';

// GET /api/libraries/[id]/images - List all images in a library
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const images = await db
      .select()
      .from(libraryImages)
      .where(eq(libraryImages.libraryId, id))
      .orderBy(libraryImages.sortOrder, libraryImages.createdAt);

    return NextResponse.json(images);
  } catch (error) {
    console.error('Error fetching library images:', error);
    return NextResponse.json(
      { error: 'Failed to fetch images' },
      { status: 500 }
    );
  }
}

// POST /api/libraries/[id]/images - Upload images to library with deduplication
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify library exists
    const library = await db
      .select()
      .from(photoLibraries)
      .where(eq(photoLibraries.id, id))
      .limit(1);

    if (library.length === 0) {
      return NextResponse.json({ error: 'Library not found' }, { status: 404 });
    }

    // Ensure upload directories exist
    await ensureDir(getLibraryOriginalsDir(id));
    await ensureDir(getLibraryThumbnailsDir(id));

    // Parse multipart form data
    const formData = await request.formData();
    const files = formData.getAll('files');

    if (files.length === 0) {
      return NextResponse.json({ error: 'No files uploaded' }, { status: 400 });
    }

    const uploadedImages = [];
    const duplicates = [];
    const errors = [];

    // Get max sort_order for this library
    const maxSortOrderResult = await db
      .select({ maxOrder: sql<number>`MAX(${libraryImages.sortOrder})` })
      .from(libraryImages)
      .where(eq(libraryImages.libraryId, id));
    const nextSortOrder = (maxSortOrderResult[0]?.maxOrder ?? -1) + 1;

    for (const file of files) {
      if (!(file instanceof File)) continue;

      // Validate file type
      if (!isValidImageType(file.type, file.name)) {
        errors.push({
          filename: file.name,
          error: 'Invalid file type',
        });
        continue;
      }

      try {
        const imageId = randomUUID();
        let filename = generateUniqueFilename(file.name);
        let mimeType = file.type;
        let fileSize = file.size;

        // Check if file needs conversion to JPEG
        const isHeic = isHeicFormat(file.type, file.name);
        const isWebp = isWebpFormat(file.type, file.name);
        const needsConversion = isHeic || isWebp;

        if (needsConversion) {
          const baseFilename = path.basename(filename, path.extname(filename));
          filename = `${baseFilename}.jpg`;
          mimeType = 'image/jpeg';
        } else if (file.type === 'application/octet-stream') {
          const ext = file.name.toLowerCase().split('.').pop();
          if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
          else if (ext === 'png') mimeType = 'image/png';
        }

        const ext = path.extname(filename);
        const filePath = getLibraryImagePath(id, imageId, ext);

        // Save file
        const arrayBuffer = await file.arrayBuffer();
        const fileBuffer = Buffer.from(arrayBuffer);

        if (needsConversion) {
          // Save temporary file
          const tempFilename = `temp_${randomUUID()}${path.extname(file.name)}`;
          const tempFilePath = path.join(getLibraryOriginalsDir(id), tempFilename);
          await fs.writeFile(tempFilePath, fileBuffer);

          // Convert to JPEG
          if (isHeic) {
            await imageProcessor.convertHeicToJpeg(tempFilePath, filePath);
          } else if (isWebp) {
            await imageProcessor.convertWebpToJpeg(tempFilePath, filePath);
          }

          // Delete temporary file
          await fs.unlink(tempFilePath);

          // Update file size
          const stats = await fs.stat(filePath);
          fileSize = stats.size;
        } else {
          // Save file directly
          await fs.writeFile(filePath, fileBuffer);
        }

        // Compute content hash for deduplication
        const contentHash = await computeFileHash(filePath);

        // Check for duplicates in this library
        const duplicate = await findDuplicateInLibrary(id, contentHash);
        if (duplicate) {
          // Delete the file we just uploaded
          await fs.unlink(filePath);

          duplicates.push({
            filename: file.name,
            existingImage: duplicate,
          });
          continue;
        }

        // Extract metadata
        const metadata = await imageProcessor.getMetadata(filePath);

        // Generate thumbnail
        const thumbnailPath = getLibraryThumbnailPath(id, imageId);
        await imageProcessor.generateThumbnail(filePath, thumbnailPath);

        // Insert into database
        const newImage = {
          id: imageId,
          libraryId: id,
          filename: `${imageId}-original${ext}`,
          contentHash,
          originalPath: getRelativeLibraryImagePath(id, imageId, ext),
          thumbnailPath: getRelativeLibraryThumbnailPath(id, imageId),
          width: metadata.width,
          height: metadata.height,
          fileSize,
          mimeType,
          defaultCaption: null,
          defaultCropData: null,
          sortOrder: nextSortOrder + uploadedImages.length,
        };

        await db.insert(libraryImages).values(newImage);
        uploadedImages.push(newImage);
      } catch (error) {
        errors.push({
          filename: file.name,
          error: error instanceof Error ? error.message : 'Upload failed',
        });
      }
    }

    return NextResponse.json(
      {
        images: uploadedImages,
        duplicates,
        errors,
        count: uploadedImages.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error uploading library images:', error);
    return NextResponse.json(
      { error: 'Failed to upload images' },
      { status: 500 }
    );
  }
}
