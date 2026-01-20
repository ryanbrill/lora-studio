import { z } from 'zod';

// Project validators
export const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100),
  description: z.string().optional(),
  triggerWord: z.string().max(100).optional(),
  defaultResolution: z
    .string()
    .regex(/^\d+x\d+$/, 'Resolution must be in format WIDTHxHEIGHT (e.g., 512x512)')
    .default('512x512'),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  triggerWord: z.string().max(100).optional().nullable(),
  defaultResolution: z
    .string()
    .regex(/^\d+x\d+$/, 'Resolution must be in format WIDTHxHEIGHT')
    .optional(),
});

// Image validators
export const updateImageSchema = z.object({
  caption: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// Crop region validators
export const createCropRegionSchema = z.object({
  name: z.string().optional(),
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  width: z.number().int().min(1),
  height: z.number().int().min(1),
  // Percentage-based crop area for perfect restoration (like localStorage example)
  croppedAreaX: z.number().optional(),
  croppedAreaY: z.number().optional(),
  croppedAreaWidth: z.number().optional(),
  croppedAreaHeight: z.number().optional(),
  zoom: z.number().optional(),
  isActive: z.boolean().optional().default(false),
});

export const updateCropRegionSchema = z.object({
  name: z.string().optional(),
  x: z.number().int().min(0).optional(),
  y: z.number().int().min(0).optional(),
  width: z.number().int().min(1).optional(),
  height: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});

// Resolution utilities
export const parseResolution = (resolution: string): { width: number; height: number } => {
  const [width, height] = resolution.split('x').map(Number);
  return { width, height };
};

export const formatResolution = (width: number, height: number): string => {
  return `${width}x${height}`;
};

// Photo Library validators
export const createLibrarySchema = z.object({
  name: z.string().min(1, 'Library name is required').max(100),
  description: z.string().optional(),
});

export const updateLibrarySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
});

// Library Image validators
export const updateLibraryImageSchema = z.object({
  defaultCaption: z.string().optional(),
  defaultCropData: z.string().optional(), // JSON string
});

// Type exports
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type UpdateImageInput = z.infer<typeof updateImageSchema>;
export type CreateCropRegionInput = z.infer<typeof createCropRegionSchema>;
export type UpdateCropRegionInput = z.infer<typeof updateCropRegionSchema>;
export type CreateLibraryInput = z.infer<typeof createLibrarySchema>;
export type UpdateLibraryInput = z.infer<typeof updateLibrarySchema>;
export type UpdateLibraryImageInput = z.infer<typeof updateLibraryImageSchema>;
