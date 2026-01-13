import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import { db } from '@/lib/db';
import { libraryImages } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

/**
 * Compute SHA-256 hash of a file
 * @param filePath - Path to the file to hash
 * @returns SHA-256 hash as hex string
 */
export async function computeFileHash(filePath: string): Promise<string> {
  const fileBuffer = await fs.readFile(filePath);
  const hashSum = createHash('sha256');
  hashSum.update(fileBuffer);
  return hashSum.digest('hex');
}

/**
 * Find duplicate image within a specific library by content hash
 * @param libraryId - Library to search in
 * @param hash - Content hash to search for
 * @returns Library image if found, null otherwise
 */
export async function findDuplicateInLibrary(
  libraryId: string,
  hash: string
): Promise<typeof libraryImages.$inferSelect | null> {
  const results = await db
    .select()
    .from(libraryImages)
    .where(and(eq(libraryImages.libraryId, libraryId), eq(libraryImages.contentHash, hash)))
    .limit(1);

  return results.length > 0 ? results[0] : null;
}

/**
 * Find all duplicate images across all libraries by content hash
 * @param hash - Content hash to search for
 * @returns Array of library images with matching hash
 */
export async function findDuplicateAcrossLibraries(
  hash: string
): Promise<Array<typeof libraryImages.$inferSelect>> {
  return await db
    .select()
    .from(libraryImages)
    .where(eq(libraryImages.contentHash, hash));
}
