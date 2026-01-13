import { db } from '@/lib/db';
import { images, libraryImages } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { imageProcessor } from './image-processor';
import {
  ensureDir,
  getProjectUploadDir,
  getImagePath,
  getRelativeImagePath,
  getThumbnailPath,
  getRelativeThumbnailPath,
} from '@/lib/utils/file-storage';

export interface AddLibraryImagesToProjectResult {
  added: number;
  failed: number;
  errors: Array<{ imageId: string; error: string }>;
  addedImages: Array<typeof images.$inferSelect>;
}

/**
 * Add library images to a project by copying files and metadata
 */
export async function addLibraryImagesToProject(
  projectId: string,
  libraryImageIds: string[]
): Promise<AddLibraryImagesToProjectResult> {
  const result: AddLibraryImagesToProjectResult = {
    added: 0,
    failed: 0,
    errors: [],
    addedImages: [],
  };

  // Ensure project upload directory exists
  await ensureDir(getProjectUploadDir(projectId));

  for (const libraryImageId of libraryImageIds) {
    try {
      // Fetch library image
      const libraryImage = await db
        .select()
        .from(libraryImages)
        .where(eq(libraryImages.id, libraryImageId))
        .limit(1);

      if (libraryImage.length === 0) {
        result.failed++;
        result.errors.push({
          imageId: libraryImageId,
          error: 'Library image not found',
        });
        continue;
      }

      const libImage = libraryImage[0];
      const newImageId = randomUUID();

      // Determine file extension from original filename
      const ext = path.extname(libImage.filename);
      const newFilename = `${newImageId}${ext}`;

      // Copy original file to project directory
      const sourceOriginalPath = path.join('./public', libImage.originalPath);
      const destOriginalPath = getImagePath(projectId, newFilename);
      await fs.copyFile(sourceOriginalPath, destOriginalPath);

      // Copy or generate thumbnail
      const sourceThumbnailPath = path.join('./public', libImage.thumbnailPath);
      const destThumbnailPath = getThumbnailPath(projectId, newImageId);

      // Check if we should use the cropped thumbnail or regular thumbnail
      if (libImage.defaultCropData) {
        // Parse crop data and generate cropped thumbnail
        const cropData = JSON.parse(libImage.defaultCropData);
        await imageProcessor.generateCroppedThumbnail(
          destOriginalPath,
          destThumbnailPath,
          {
            x: cropData.x,
            y: cropData.y,
            width: cropData.width,
            height: cropData.height,
          },
          256
        );
      } else {
        // Copy regular thumbnail
        await fs.copyFile(sourceThumbnailPath, destThumbnailPath);
      }

      // Get file size of copied file
      const stats = await fs.stat(destOriginalPath);

      // Create project image record
      const newImage = {
        id: newImageId,
        projectId,
        filename: newFilename,
        originalFilename: libImage.filename,
        filePath: getRelativeImagePath(projectId, newFilename),
        fileSize: stats.size,
        mimeType: libImage.mimeType,
        width: libImage.width,
        height: libImage.height,
        aspectRatio: libImage.width / libImage.height,
        caption: libImage.defaultCaption || null,
        metadata: JSON.stringify({
          thumbnailPath: getRelativeThumbnailPath(projectId, newImageId),
          format: path.extname(newFilename).substring(1),
          fromLibrary: true,
        }),
        sourceLibraryId: libImage.libraryId,
        sourceLibraryImageId: libImage.id,
        contentHash: libImage.contentHash,
      };

      const inserted = await db.insert(images).values(newImage).returning();
      result.added++;
      result.addedImages.push(inserted[0]);
    } catch (error) {
      result.failed++;
      result.errors.push({
        imageId: libraryImageId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return result;
}
