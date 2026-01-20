import archiver from 'archiver';
import { Readable } from 'stream';
import { db } from '@/lib/db';
import { projects, images, cropRegions } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { imageProcessor } from './image-processor';
import path from 'path';
import { promises as fs } from 'fs';
import os from 'os';

/**
 * Convert web path to filesystem path
 */
function webPathToFilesystem(webPath: string): string {
  // Convert /uploads/... to ./public/uploads/...
  return path.join('./public', webPath);
}

export interface ExportOptions {
  projectId: string;
  applyCrops: boolean;
  targetResolution?: string; // e.g., "512x512", "1024x1024"
  format?: 'jpeg' | 'png'; // Output format
}

export interface ExportResult {
  stream: Readable;
  filename: string;
}

export class ExportBuilder {
  /**
   * Parse resolution string (e.g., "512x512") to width and height
   */
  private parseResolution(resolution: string): { width: number; height: number } | null {
    const match = resolution.match(/^(\d+)x(\d+)$/);
    if (!match) return null;
    return {
      width: parseInt(match[1], 10),
      height: parseInt(match[2], 10),
    };
  }

  /**
   * Generate sanitized filename from original filename
   */
  private sanitizeFilename(filename: string, index: number): string {
    const ext = path.extname(filename);
    const base = path.basename(filename, ext);
    // Remove special characters and spaces
    const sanitized = base.replace(/[^a-zA-Z0-9-_]/g, '_');
    // Add index to ensure uniqueness
    return `${sanitized}_${index}${ext}`;
  }

  /**
   * Export a project as a ZIP file
   */
  async exportProject(options: ExportOptions): Promise<ExportResult> {
    const { projectId, applyCrops, targetResolution, format = 'jpeg' } = options;

    // Fetch project
    const project = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1)
      .then((rows) => rows[0]);

    if (!project) {
      throw new Error('Project not found');
    }

    // Fetch all images for the project
    const projectImages = await db
      .select()
      .from(images)
      .where(eq(images.projectId, projectId));

    if (projectImages.length === 0) {
      throw new Error('No images found in project');
    }

    // Parse target resolution
    let resolution: { width: number; height: number } | null = null;
    if (targetResolution) {
      resolution = this.parseResolution(targetResolution);
      if (!resolution) {
        throw new Error(`Invalid resolution format: ${targetResolution}`);
      }
    }

    // Create temporary directory for processed images
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lora-export-'));

    try {
      // Process each image
      for (let i = 0; i < projectImages.length; i++) {
        const image = projectImages[i];
        const outputFilename = this.sanitizeFilename(
          image.originalFilename,
          i + 1
        );
        const outputBasename = path.basename(outputFilename, path.extname(outputFilename));
        const outputExt = format === 'jpeg' ? '.jpg' : '.png';
        const outputImagePath = path.join(tempDir, `${outputBasename}${outputExt}`);
        const outputCaptionPath = path.join(tempDir, `${outputBasename}.txt`);

        // Convert web path to filesystem path
        const imageFilePath = webPathToFilesystem(image.filePath);

        // Process image based on options
        if (applyCrops) {
          // Check if image has an active crop
          const activeCrop = await db
            .select()
            .from(cropRegions)
            .where(eq(cropRegions.imageId, image.id))
            .limit(1)
            .then((rows) => rows[0]);

          if (activeCrop) {
            // Apply crop and optional resize
            await imageProcessor.crop(
              imageFilePath,
              outputImagePath,
              {
                x: activeCrop.x,
                y: activeCrop.y,
                width: activeCrop.width,
                height: activeCrop.height,
              },
              resolution || undefined
            );
          } else {
            // No crop, just resize if needed or copy
            if (resolution) {
              await imageProcessor.resize(imageFilePath, outputImagePath, {
                width: resolution.width,
                height: resolution.height,
                fit: 'cover',
                position: 'center',
              });
            } else {
              // Just convert format if needed
              await imageProcessor.convert(
                imageFilePath,
                outputImagePath,
                format
              );
            }
          }
        } else {
          // Don't apply crops, just resize if needed or copy
          if (resolution) {
            await imageProcessor.resize(imageFilePath, outputImagePath, {
              width: resolution.width,
              height: resolution.height,
              fit: 'cover',
              position: 'center',
            });
          } else {
            // Just convert format if needed
            await imageProcessor.convert(
              imageFilePath,
              outputImagePath,
              format
            );
          }
        }

        // Write caption file (prepend trigger word if set)
        let caption = image.caption || '';
        if (project.triggerWord) {
          caption = caption ? `${project.triggerWord}, ${caption}` : project.triggerWord;
        }
        await fs.writeFile(outputCaptionPath, caption, 'utf-8');
      }

      // Create ZIP archive
      const archive = archiver('zip', {
        zlib: { level: 9 }, // Maximum compression
      });

      // Add all files from temp directory to archive
      archive.directory(tempDir, false);

      // Finalize the archive
      await archive.finalize();

      // Generate filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const sanitizedProjectName = project.name.replace(/[^a-zA-Z0-9-_]/g, '_');
      const filename = `${sanitizedProjectName}_${timestamp}.zip`;

      // Clean up temp directory after a delay (to allow streaming to complete)
      // Note: In production, you might want a more robust cleanup mechanism
      setTimeout(async () => {
        try {
          await fs.rm(tempDir, { recursive: true, force: true });
        } catch (error) {
          console.error('Failed to cleanup temp directory:', error);
        }
      }, 60000); // 1 minute delay

      return {
        stream: archive as unknown as Readable,
        filename,
      };
    } catch (error) {
      // Clean up temp directory on error
      try {
        await fs.rm(tempDir, { recursive: true, force: true });
      } catch (cleanupError) {
        console.error('Failed to cleanup temp directory after error:', cleanupError);
      }
      throw error;
    }
  }
}

// Export singleton instance
export const exportBuilder = new ExportBuilder();
