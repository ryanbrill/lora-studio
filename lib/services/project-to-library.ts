import { db } from '@/lib/db';
import { images, libraryImages, cropRegions, photoLibraries } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { computeFileHash, findDuplicateInLibrary } from './content-hasher';
import {
  ensureDir,
  getLibraryOriginalsDir,
  getLibraryThumbnailsDir,
  getLibraryImagePath,
  getRelativeLibraryImagePath,
  getLibraryThumbnailPath,
  getRelativeLibraryThumbnailPath,
  getLibraryCroppedThumbnailPath,
  getRelativeLibraryCroppedThumbnailPath,
} from '@/lib/utils/file-storage';
import { imageProcessor } from './image-processor';

export interface PromoteImagesToLibraryResult {
  promoted: number;
  skipped: number;
  failed: number;
  duplicates: Array<{ imageId: string; filename: string; reason: string }>;
  errors: Array<{ imageId: string; error: string }>;
  promotedImages: Array<typeof libraryImages.$inferSelect>;
}

export interface PromoteOptions {
  skipDuplicates?: boolean; // If true, skip duplicates; if false, add anyway
}

/**
 * Promote project images to a library by copying files and metadata
 */
export async function promoteProjectImagesToLibrary(
  imageIds: string[],
  targetLibraryId: string,
  options: PromoteOptions = { skipDuplicates: true }
): Promise<PromoteImagesToLibraryResult> {
  const result: PromoteImagesToLibraryResult = {
    promoted: 0,
    skipped: 0,
    failed: 0,
    duplicates: [],
    errors: [],
    promotedImages: [],
  };

  // Verify library exists
  const library = await db
    .select()
    .from(photoLibraries)
    .where(eq(photoLibraries.id, targetLibraryId))
    .limit(1);

  if (library.length === 0) {
    throw new Error('Target library not found');
  }

  // Ensure library subdirectories exist
  await ensureDir(getLibraryOriginalsDir(targetLibraryId));
  await ensureDir(getLibraryThumbnailsDir(targetLibraryId));

  for (const imageId of imageIds) {
    try {
      // Fetch project image
      const projectImage = await db
        .select()
        .from(images)
        .where(eq(images.id, imageId))
        .limit(1);

      if (projectImage.length === 0) {
        result.failed++;
        result.errors.push({
          imageId,
          error: 'Project image not found',
        });
        continue;
      }

      const projImage = projectImage[0];

      // Get or compute content hash
      let contentHash = projImage.contentHash;
      if (!contentHash) {
        const sourceOriginalPath = path.join('./public', projImage.filePath);
        contentHash = await computeFileHash(sourceOriginalPath);
      }

      // Check for duplicates in target library
      if (options.skipDuplicates) {
        const duplicate = await findDuplicateInLibrary(targetLibraryId, contentHash);
        if (duplicate) {
          result.skipped++;
          result.duplicates.push({
            imageId,
            filename: projImage.originalFilename,
            reason: `Duplicate of ${duplicate.filename}`,
          });
          continue;
        }
      }

      // Create new library image ID
      const newLibraryImageId = randomUUID();

      // Determine file extension
      const ext = path.extname(projImage.filename);

      // Copy original file to library directory
      const sourceOriginalPath = path.join('./public', projImage.filePath);
      const destOriginalPath = getLibraryImagePath(targetLibraryId, newLibraryImageId, ext);
      await fs.copyFile(sourceOriginalPath, destOriginalPath);

      // Get project image metadata
      const metadata = projImage.metadata ? JSON.parse(projImage.metadata) : {};
      const sourceThumbnailPath = metadata.thumbnailPath
        ? path.join('./public', metadata.thumbnailPath)
        : null;

      // Fetch crop region if exists
      const cropRegion = await db
        .select()
        .from(cropRegions)
        .where(and(eq(cropRegions.imageId, imageId), eq(cropRegions.isActive, true)))
        .limit(1);

      let defaultCropData = null;
      const destThumbnailPath = getLibraryThumbnailPath(targetLibraryId, newLibraryImageId);

      if (cropRegion.length > 0) {
        // Image has a crop - use it as default crop data
        const crop = cropRegion[0];
        defaultCropData = JSON.stringify({
          x: crop.x,
          y: crop.y,
          width: crop.width,
          height: crop.height,
          croppedAreaX: crop.croppedAreaX,
          croppedAreaY: crop.croppedAreaY,
          croppedAreaWidth: crop.croppedAreaWidth,
          croppedAreaHeight: crop.croppedAreaHeight,
          zoom: crop.zoom,
        });

        // Generate cropped thumbnail from original with crop data
        await imageProcessor.generateCroppedThumbnail(
          destOriginalPath,
          destThumbnailPath,
          {
            x: crop.x,
            y: crop.y,
            width: crop.width,
            height: crop.height,
          },
          256
        );

        // Also generate the crop-thumb version
        const destCropThumbnailPath = getLibraryCroppedThumbnailPath(
          targetLibraryId,
          newLibraryImageId
        );
        await imageProcessor.generateCroppedThumbnail(
          destOriginalPath,
          destCropThumbnailPath,
          {
            x: crop.x,
            y: crop.y,
            width: crop.width,
            height: crop.height,
          },
          256
        );
      } else {
        // No crop - copy or generate regular thumbnail
        if (sourceThumbnailPath) {
          await fs.copyFile(sourceThumbnailPath, destThumbnailPath);
        } else {
          // Generate thumbnail if it doesn't exist
          await imageProcessor.generateThumbnail(destOriginalPath, destThumbnailPath, 256);
        }
      }

      // Get file size of copied file
      const stats = await fs.stat(destOriginalPath);

      // Create library image record
      const newLibraryImage = {
        id: newLibraryImageId,
        libraryId: targetLibraryId,
        filename: projImage.originalFilename,
        contentHash,
        originalPath: getRelativeLibraryImagePath(targetLibraryId, newLibraryImageId, ext),
        thumbnailPath: getRelativeLibraryThumbnailPath(targetLibraryId, newLibraryImageId),
        width: projImage.width,
        height: projImage.height,
        fileSize: stats.size,
        mimeType: projImage.mimeType,
        defaultCaption: projImage.caption || null,
        defaultCropData,
      };

      const inserted = await db.insert(libraryImages).values(newLibraryImage).returning();

      // Update project image with library references (backlink)
      await db
        .update(images)
        .set({
          sourceLibraryId: targetLibraryId,
          sourceLibraryImageId: newLibraryImageId,
          contentHash,
        })
        .where(eq(images.id, imageId));

      result.promoted++;
      result.promotedImages.push(inserted[0]);
    } catch (error) {
      result.failed++;
      result.errors.push({
        imageId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return result;
}

/**
 * Create a new library and promote images to it
 */
export async function createLibraryAndPromoteImages(
  libraryName: string,
  libraryDescription: string | null,
  imageIds: string[],
  options: PromoteOptions = { skipDuplicates: true }
): Promise<{ library: typeof photoLibraries.$inferSelect; result: PromoteImagesToLibraryResult }> {
  // Create new library
  const newLibrary = {
    id: randomUUID(),
    name: libraryName,
    description: libraryDescription,
  };

  const insertedLibrary = await db.insert(photoLibraries).values(newLibrary).returning();

  // Promote images to the new library
  const result = await promoteProjectImagesToLibrary(
    imageIds,
    insertedLibrary[0].id,
    options
  );

  return {
    library: insertedLibrary[0],
    result,
  };
}
