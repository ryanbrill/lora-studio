import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { images, libraryImages } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { createCaptionGenerator, type AIProvider, type CaptionStyle, type CaptionMode } from '@/lib/services/caption-generator';
import path from 'path';

// Request validation schema
const generateCaptionSchema = z.object({
  imageId: z.string(),
  imageType: z.enum(['project', 'library']),
  provider: z.enum(['openai', 'gemini', 'claude']),
  style: z.enum(['training-optimized', 'detailed', 'concise', 'technical', 'artistic']),
  keywords: z.array(z.string()).optional(),
  existingCaption: z.string().optional(),
  mode: z.enum(['generate', 'improve']),
});

// POST /api/caption/generate - Generate caption for a single image
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = generateCaptionSchema.parse(body);

    // Fetch image from database based on type
    let imagePath: string | null = null;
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
      imagePath = path.join('./public', imageData.filePath);
      existingCaption = imageData.caption;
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
      imagePath = path.join('./public', imageData.originalPath);
      existingCaption = imageData.defaultCaption;
    }

    if (!imagePath) {
      return NextResponse.json(
        { error: 'Could not determine image path' },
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

    // Create caption generator
    const generator = createCaptionGenerator();

    // Generate caption
    const result = await generator.generateCaption(imagePath, {
      provider: validatedData.provider as AIProvider,
      style: validatedData.style as CaptionStyle,
      keywords: validatedData.keywords,
      mode: validatedData.mode as CaptionMode,
      existingCaption: validatedData.existingCaption,
    });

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
