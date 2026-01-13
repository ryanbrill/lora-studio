import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

export const UPLOADS_DIR = './public/uploads';
export const PROJECTS_DIR = './public/uploads/projects';
export const LIBRARIES_DIR = './public/uploads/libraries';

/**
 * Ensure a directory exists
 */
export async function ensureDir(dirPath: string): Promise<void> {
  try {
    await fs.mkdir(dirPath, { recursive: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
      throw error;
    }
  }
}

/**
 * Get the upload directory for a project
 */
export function getProjectUploadDir(projectId: string): string {
  return path.join(PROJECTS_DIR, projectId);
}

/**
 * Get the originals directory for a project
 */
export function getProjectOriginalsDir(projectId: string): string {
  return path.join(getProjectUploadDir(projectId), 'originals');
}

/**
 * Get the thumbnails directory for a project
 */
export function getProjectThumbnailsDir(projectId: string): string {
  return path.join(getProjectUploadDir(projectId), 'thumbnails');
}

/**
 * Get the cropped images directory for a project
 */
export function getProjectCroppedDir(projectId: string): string {
  return path.join(getProjectUploadDir(projectId), 'cropped');
}

/**
 * Get the full file path for an image
 */
export function getImagePath(projectId: string, filename: string): string {
  return path.join(getProjectOriginalsDir(projectId), filename);
}

/**
 * Get the relative file path (for database storage)
 */
export function getRelativeImagePath(projectId: string, filename: string): string {
  return `/uploads/projects/${projectId}/originals/${filename}`;
}

/**
 * Generate a unique filename
 */
export function generateUniqueFilename(originalFilename: string): string {
  const ext = path.extname(originalFilename);
  const uuid = randomUUID();
  return `${uuid}${ext}`;
}

/**
 * Get thumbnail path for an image
 */
export function getThumbnailPath(projectId: string, imageId: string): string {
  return path.join(getProjectThumbnailsDir(projectId), `${imageId}-thumb.jpg`);
}

/**
 * Get relative thumbnail path
 */
export function getRelativeThumbnailPath(projectId: string, imageId: string): string {
  return `/uploads/projects/${projectId}/thumbnails/${imageId}-thumb.jpg`;
}

/**
 * Get cropped image path for an image
 */
export function getCroppedImagePath(projectId: string, imageId: string): string {
  return path.join(getProjectCroppedDir(projectId), `${imageId}-cropped.jpg`);
}

/**
 * Get relative cropped image path
 */
export function getRelativeCroppedImagePath(projectId: string, imageId: string): string {
  return `/uploads/projects/${projectId}/cropped/${imageId}-cropped.jpg`;
}

/**
 * Delete a file
 */
export async function deleteFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    // Ignore if file doesn't exist
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('Error deleting file:', error);
    }
  }
}

/**
 * Save uploaded file
 */
export async function saveUploadedFile(
  file: File | Buffer,
  projectId: string,
  filename: string
): Promise<string> {
  // Ensure all project subdirectories exist
  await ensureDir(getProjectOriginalsDir(projectId));
  await ensureDir(getProjectThumbnailsDir(projectId));
  await ensureDir(getProjectCroppedDir(projectId));

  const filePath = getImagePath(projectId, filename);

  if (file instanceof Buffer) {
    await fs.writeFile(filePath, file);
  } else if (file instanceof File) {
    const arrayBuffer = await file.arrayBuffer();
    await fs.writeFile(filePath, Buffer.from(arrayBuffer));
  }

  return filePath;
}

/**
 * Validate file type by MIME type and extension
 */
export function isValidImageType(mimeType: string, filename?: string): boolean {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'image/heic', 'image/heif'];

  // Check MIME type
  if (validTypes.includes(mimeType.toLowerCase())) {
    return true;
  }

  // Check file extension for HEIC files (browsers often send as application/octet-stream)
  if (filename && mimeType === 'application/octet-stream') {
    const ext = filename.toLowerCase().split('.').pop();
    return ext === 'heic' || ext === 'heif';
  }

  return false;
}

/**
 * Check if file is HEIC/HEIF format by MIME type or extension
 */
export function isHeicFormat(mimeType: string, filename?: string): boolean {
  const isHeicMime = mimeType.toLowerCase() === 'image/heic' || mimeType.toLowerCase() === 'image/heif';

  // Also check extension for browsers that send HEIC as application/octet-stream
  if (filename) {
    const ext = filename.toLowerCase().split('.').pop();
    return isHeicMime || ext === 'heic' || ext === 'heif';
  }

  return isHeicMime;
}

/**
 * Check if file is WEBP format by MIME type or extension
 */
export function isWebpFormat(mimeType: string, filename?: string): boolean {
  const isWebpMime = mimeType.toLowerCase() === 'image/webp';

  // Also check extension
  if (filename) {
    const ext = filename.toLowerCase().split('.').pop();
    return isWebpMime || ext === 'webp';
  }

  return isWebpMime;
}

// ========== Library-specific path utilities ==========

/**
 * Get the upload directory for a library
 */
export function getLibraryUploadDir(libraryId: string): string {
  return path.join(LIBRARIES_DIR, libraryId);
}

/**
 * Get the originals directory for a library
 */
export function getLibraryOriginalsDir(libraryId: string): string {
  return path.join(getLibraryUploadDir(libraryId), 'originals');
}

/**
 * Get the thumbnails directory for a library
 */
export function getLibraryThumbnailsDir(libraryId: string): string {
  return path.join(getLibraryUploadDir(libraryId), 'thumbnails');
}

/**
 * Get the full file path for a library image original
 */
export function getLibraryImagePath(libraryId: string, imageId: string, ext: string = '.jpg'): string {
  return path.join(getLibraryOriginalsDir(libraryId), `${imageId}-original${ext}`);
}

/**
 * Get the relative file path for a library image (for database storage)
 */
export function getRelativeLibraryImagePath(libraryId: string, imageId: string, ext: string = '.jpg'): string {
  return `/uploads/libraries/${libraryId}/originals/${imageId}-original${ext}`;
}

/**
 * Get thumbnail path for a library image
 */
export function getLibraryThumbnailPath(libraryId: string, imageId: string): string {
  return path.join(getLibraryThumbnailsDir(libraryId), `${imageId}-thumb.jpg`);
}

/**
 * Get relative thumbnail path for a library image
 */
export function getRelativeLibraryThumbnailPath(libraryId: string, imageId: string): string {
  return `/uploads/libraries/${libraryId}/thumbnails/${imageId}-thumb.jpg`;
}

/**
 * Get cropped thumbnail path for a library image
 */
export function getLibraryCroppedThumbnailPath(libraryId: string, imageId: string): string {
  return path.join(getLibraryThumbnailsDir(libraryId), `${imageId}-crop-thumb.jpg`);
}

/**
 * Get relative cropped thumbnail path for a library image
 */
export function getRelativeLibraryCroppedThumbnailPath(libraryId: string, imageId: string): string {
  return `/uploads/libraries/${libraryId}/thumbnails/${imageId}-crop-thumb.jpg`;
}

