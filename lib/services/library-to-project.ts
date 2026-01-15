import { db } from '@/lib/db';
import { images, libraryImages, cropRegions, projects } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { imageProcessor } from './image-processor';
import { parseResolution } from '@/lib/utils/validators';
import {
  ensureDir,
  getProjectOriginalsDir,
  getProjectThumbnailsDir,
  getProjectCroppedDir,
  getImagePath,
  getRelativeImagePath,
  getThumbnailPath,
  getRelativeThumbnailPath,
  getCroppedImagePath,
  getRelativeCroppedImagePath,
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

  // Ensure all project subdirectories exist
  await ensureDir(getProjectOriginalsDir(projectId));
  await ensureDir(getProjectThumbnailsDir(projectId));
  await ensureDir(getProjectCroppedDir(projectId));

  // Get max sort_order for this project
  const maxSortOrderResult = await db
    .select({ maxOrder: sql<number>`MAX(${images.sortOrder})` })
    .from(images)
    .where(eq(images.projectId, projectId));
  let nextSortOrder = (maxSortOrderResult[0]?.maxOrder ?? -1) + 1;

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
        sortOrder: nextSortOrder++,
      };

      const inserted = await db.insert(images).values(newImage).returning();

      // If library image has default crop, create crop region for project image
      if (libImage.defaultCropData) {
        try {
          const cropData = JSON.parse(libImage.defaultCropData);

          // Get project to access target resolution
          const project = await db
            .select()
            .from(projects)
            .where(eq(projects.id, projectId))
            .limit(1);

          if (project.length > 0) {
            const targetResolution = parseResolution(project[0].defaultResolution);

            // Create crop region entry
            const newCropRegion = {
              id: randomUUID(),
              imageId: newImageId,
              name: `${project[0].defaultResolution} crop`,
              x: cropData.x,
              y: cropData.y,
              width: cropData.width,
              height: cropData.height,
              croppedAreaX: cropData.croppedAreaX,
              croppedAreaY: cropData.croppedAreaY,
              croppedAreaWidth: cropData.croppedAreaWidth,
              croppedAreaHeight: cropData.croppedAreaHeight,
              zoom: cropData.zoom,
              isActive: true,
            };

            await db.insert(cropRegions).values(newCropRegion);

            // Generate cropped image at target resolution
            const croppedImagePath = getCroppedImagePath(projectId, newImageId);
            await imageProcessor.crop(
              destOriginalPath,
              croppedImagePath,
              {
                x: cropData.x,
                y: cropData.y,
                width: cropData.width,
                height: cropData.height,
              },
              targetResolution
            );

            // Update image metadata with cropped image path
            const currentMetadata = inserted[0].metadata ? JSON.parse(inserted[0].metadata) : {};
            const updatedMetadata = {
              ...currentMetadata,
              croppedImagePath: getRelativeCroppedImagePath(projectId, newImageId),
            };

            await db
              .update(images)
              .set({ metadata: JSON.stringify(updatedMetadata) })
              .where(eq(images.id, newImageId));
          }
        } catch (cropError) {
          console.error('Error creating crop region from library image:', cropError);
          // Don't fail the entire operation if crop creation fails
        }
      }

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
