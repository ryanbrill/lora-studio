import sharp from 'sharp';
import path from 'path';
import { promises as fs } from 'fs';
import convert from 'heic-convert';

export interface ImageMetadata {
  width: number;
  height: number;
  format: string;
  size: number;
  aspectRatio: number;
}

export interface ResizeOptions {
  width: number;
  height: number;
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
  position?: 'center' | 'top' | 'bottom' | 'left' | 'right';
}

export interface CropOptions {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class ImageProcessor {
  /**
   * Get metadata from an image file
   */
  async getMetadata(filePath: string): Promise<ImageMetadata> {
    const metadata = await sharp(filePath).metadata();

    const width = metadata.width || 0;
    const height = metadata.height || 0;
    const aspectRatio = height > 0 ? width / height : 0;

    return {
      width,
      height,
      format: metadata.format || 'unknown',
      size: metadata.size || 0,
      aspectRatio,
    };
  }

  /**
   * Generate a thumbnail from an image
   */
  async generateThumbnail(
    inputPath: string,
    outputPath: string,
    size: number = 256
  ): Promise<void> {
    await sharp(inputPath)
      .rotate() // Auto-rotate based on EXIF orientation
      .resize(size, size, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 80 })
      .toFile(outputPath);
  }

  /**
   * Generate a thumbnail from a cropped region of an image
   */
  async generateCroppedThumbnail(
    inputPath: string,
    outputPath: string,
    crop: CropOptions,
    size: number = 256
  ): Promise<void> {
    await sharp(inputPath)
      .rotate() // Auto-rotate based on EXIF orientation
      .extract({
        left: Math.round(crop.x),
        top: Math.round(crop.y),
        width: Math.round(crop.width),
        height: Math.round(crop.height),
      })
      .resize(size, size, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 80 })
      .toFile(outputPath);
  }

  /**
   * Resize an image
   */
  async resize(
    inputPath: string,
    outputPath: string,
    options: ResizeOptions
  ): Promise<void> {
    await sharp(inputPath)
      .rotate() // Auto-rotate based on EXIF orientation
      .resize({
        width: options.width,
        height: options.height,
        fit: options.fit || 'cover',
        position: options.position || 'center',
      })
      .toFile(outputPath);
  }

  /**
   * Crop an image
   */
  async crop(
    inputPath: string,
    outputPath: string,
    crop: CropOptions,
    targetResolution?: { width: number; height: number }
  ): Promise<void> {
    let pipeline = sharp(inputPath)
      .rotate() // Auto-rotate based on EXIF orientation
      .extract({
        left: crop.x,
        top: crop.y,
        width: crop.width,
        height: crop.height,
      });

    if (targetResolution) {
      pipeline = pipeline.resize(
        targetResolution.width,
        targetResolution.height,
        { fit: 'fill' }
      );
    }

    await pipeline.toFile(outputPath);
  }

  /**
   * Convert image to a specific format
   */
  async convert(
    inputPath: string,
    outputPath: string,
    format: 'jpeg' | 'png' | 'webp'
  ): Promise<void> {
    const pipeline = sharp(inputPath).rotate(); // Auto-rotate based on EXIF orientation

    switch (format) {
      case 'jpeg':
        await pipeline.jpeg({ quality: 90 }).toFile(outputPath);
        break;
      case 'png':
        await pipeline.png({ quality: 90 }).toFile(outputPath);
        break;
      case 'webp':
        await pipeline.webp({ quality: 90 }).toFile(outputPath);
        break;
    }
  }

  /**
   * Convert HEIC to JPEG
   */
  async convertHeicToJpeg(
    inputPath: string,
    outputPath: string
  ): Promise<void> {
    // Read the HEIC file
    const inputBuffer = await fs.readFile(inputPath);

    // Convert HEIC to JPEG using heic-convert
    // heic-convert expects a Uint8Array, but types are incorrect - cast to any
    const outputBuffer = await convert({
      buffer: Uint8Array.from(inputBuffer) as any,
      format: 'JPEG',
      quality: 0.9, // 0-1 scale for heic-convert
    });

    // Use Sharp to apply auto-rotation and save
    await sharp(Buffer.from(outputBuffer))
      .rotate() // Auto-rotate based on EXIF orientation
      .jpeg({ quality: 90 })
      .toFile(outputPath);
  }

  /**
   * Convert WEBP to JPEG
   */
  async convertWebpToJpeg(
    inputPath: string,
    outputPath: string
  ): Promise<void> {
    await sharp(inputPath)
      .rotate() // Auto-rotate based on EXIF orientation
      .jpeg({ quality: 90 })
      .toFile(outputPath);
  }
}

// Export singleton instance
export const imageProcessor = new ImageProcessor();
