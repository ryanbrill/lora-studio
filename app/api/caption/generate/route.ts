import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { images, libraryImages } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { createCaptionGenerator, type AIProvider, type CaptionStyle, type CaptionMode } from '@/lib/services/caption-generator';
import { getCroppedImagePath } from '@/lib/utils/file-storage';
import { promises as fs } from 'fs';
import sharp from 'sharp';
import path from 'path';

// Debug directory for saving debug images
const DEBUG_DIR = './public/debug-captions';

/**
 * Save debug image for inspection
 */
async function saveDebugImage(imageSource: string | Buffer, imageId: string, label: string, debugMode: boolean): Promise<void> {
  if (!debugMode) return;

  try {
    await fs.mkdir(DEBUG_DIR, { recursive: true });
    const debugPath = path.join(DEBUG_DIR, `${imageId}-${label}.jpg`);

    if (typeof imageSource === 'string') {
      // If it's a path, copy the file
      await fs.copyFile(imageSource, debugPath);
    } else {
      // If it's a buffer, write it
      await fs.writeFile(debugPath, imageSource);
    }

    console.log(`[DEBUG] Saved debug image: ${debugPath}`);
  } catch (error) {
    console.error('[DEBUG] Failed to save debug image:', error);
  }
}

// Request validation schema
const generateCaptionSchema = z.object({
  imageId: z.string(),
  imageType: z.enum(['project', 'library']),
  provider: z.enum(['openai', 'gemini', 'claude']),
  style: z.enum(['character', 'style', 'product']),
  keywords: z.array(z.string()).optional(),
  existingCaption: z.string().optional(),
  mode: z.enum(['generate', 'improve']),
  debug: z.boolean().optional().default(false),
});

// POST /api/caption/generate - Generate caption for a single image
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = generateCaptionSchema.parse(body);
    const debugMode = validatedData.debug || false;

    if (debugMode) {
      console.log('\n=== CAPTION GENERATION DEBUG ===');
      console.log('Request:', {
        imageId: validatedData.imageId,
        imageType: validatedData.imageType,
        provider: validatedData.provider,
        style: validatedData.style,
        mode: validatedData.mode,
        keywords: validatedData.keywords,
      });
    }

    // Fetch image from database based on type
    let imageSource: string | Buffer | null = null;
    let existingCaption: string | null = null;

    if (validatedData.imageType === 'project') {
      const imageResult = await db
        .select()
        .from(images)
        .where(eq(images.id, validatedData.imageId))
        .limit(1);

      if (imageResult.length === 0) {
        return NextResponse.json(
          { error: 'Image not found' },
          { status: 404 }
        );
      }

      const imageData = imageResult[0];

      // Check if a cropped version exists and use it preferentially
      const croppedPath = getCroppedImagePath(imageData.projectId, imageData.id);
      let useCroppedVersion = false;

      try {
        await fs.access(croppedPath);
        useCroppedVersion = true;
      } catch {
        // Cropped version doesn't exist, will use original
      }

      imageSource = useCroppedVersion ? croppedPath : path.join('./public', imageData.filePath);
      existingCaption = imageData.caption;

      if (debugMode) {
        console.log('Project image:', {
          imageId: imageData.id,
          projectId: imageData.projectId,
          useCroppedVersion,
          imagePath: typeof imageSource === 'string' ? imageSource : 'Buffer',
          dimensions: `${imageData.width}x${imageData.height}`,
          existingCaption: existingCaption ? 'Yes' : 'No',
        });

        await saveDebugImage(imageSource, imageData.id, useCroppedVersion ? 'cropped' : 'original', debugMode);
      }
    } else if (validatedData.imageType === 'library') {
      const imageResult = await db
        .select()
        .from(libraryImages)
        .where(eq(libraryImages.id, validatedData.imageId))
        .limit(1);

      if (imageResult.length === 0) {
        return NextResponse.json(
          { error: 'Library image not found' },
          { status: 404 }
        );
      }

      const imageData = imageResult[0];
      const originalPath = path.join('./public', imageData.originalPath);
      existingCaption = imageData.defaultCaption;

      // Check if crop data exists and apply crop in memory
      if (imageData.defaultCropData) {
        try {
          const cropData = JSON.parse(imageData.defaultCropData);

          if (debugMode) {
            console.log('Library image with crop:', {
              imageId: imageData.id,
              libraryId: imageData.libraryId,
              originalPath,
              cropData: {
                x: cropData.x,
                y: cropData.y,
                width: cropData.width,
                height: cropData.height,
              },
              originalDimensions: `${imageData.width}x${imageData.height}`,
              existingCaption: existingCaption ? 'Yes' : 'No',
            });
          }

          // Apply crop using sharp in memory
          const croppedBuffer = await sharp(originalPath)
            .extract({
              left: Math.round(cropData.x),
              top: Math.round(cropData.y),
              width: Math.round(cropData.width),
              height: Math.round(cropData.height),
            })
            .toBuffer();

          imageSource = croppedBuffer;

          if (debugMode) {
            // Get cropped dimensions
            const metadata = await sharp(croppedBuffer).metadata();
            console.log('Cropped in memory:', {
              croppedDimensions: `${metadata.width}x${metadata.height}`,
            });
            await saveDebugImage(croppedBuffer, imageData.id, 'library-cropped', debugMode);
          }
        } catch (error) {
          console.error('Error applying crop to library image:', error);
          // Fall back to original image if crop fails
          imageSource = originalPath;

          if (debugMode) {
            console.log('Falling back to original due to crop error');
          }
        }
      } else {
        // No crop data, use original
        imageSource = originalPath;

        if (debugMode) {
          console.log('Library image without crop:', {
            imageId: imageData.id,
            libraryId: imageData.libraryId,
            originalPath,
            dimensions: `${imageData.width}x${imageData.height}`,
            existingCaption: existingCaption ? 'Yes' : 'No',
          });
          await saveDebugImage(originalPath, imageData.id, 'library-original', debugMode);
        }
      }
    }

    if (!imageSource) {
      return NextResponse.json(
        { error: 'Could not determine image source' },
        { status: 500 }
      );
    }

    // Check if improve mode requires existing caption
    if (validatedData.mode === 'improve') {
      const captionToImprove = validatedData.existingCaption || existingCaption;
      if (!captionToImprove) {
        return NextResponse.json(
          { error: 'Improve mode requires an existing caption' },
          { status: 400 }
        );
      }
      validatedData.existingCaption = captionToImprove;
    }

    // Create caption generator with debug mode if enabled
    const generator = createCaptionGenerator(debugMode);

    if (debugMode) {
      console.log('\nGenerating caption...');
    }

    // Generate caption (using either file path or cropped buffer)
    const result = await generator.generateCaption(imageSource, {
      provider: validatedData.provider as AIProvider,
      style: validatedData.style as CaptionStyle,
      keywords: validatedData.keywords,
      mode: validatedData.mode as CaptionMode,
      existingCaption: validatedData.existingCaption,
    });

    if (debugMode) {
      console.log('\nCaption result:', {
        success: result.success,
        captionLength: result.caption?.length,
        tokensUsed: result.tokensUsed,
        caption: result.caption,
      });
      console.log('=== END DEBUG ===\n');
    }

    // Return result
    if (result.success) {
      return NextResponse.json({
        success: true,
        caption: result.caption,
        tokensUsed: result.tokensUsed,
        provider: result.provider,
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          provider: result.provider,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error generating caption:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to generate caption' },
      { status: 500 }
    );
  }
}
