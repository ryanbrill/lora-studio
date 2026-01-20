import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// Projects (datasets)
export const projects = sqliteTable('projects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  triggerWord: text('trigger_word'),
  defaultResolution: text('default_resolution').notNull().default('512x512'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Images
export const images = sqliteTable('images', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  filename: text('filename').notNull(),
  originalFilename: text('original_filename').notNull(),
  filePath: text('file_path').notNull(),
  fileSize: integer('file_size').notNull(),
  mimeType: text('mime_type').notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  aspectRatio: real('aspect_ratio').notNull(),
  caption: text('caption'),
  metadata: text('metadata'), // JSON for additional data
  // Library tracking fields
  sourceLibraryId: text('source_library_id'),
  sourceLibraryImageId: text('source_library_image_id'),
  contentHash: text('content_hash'), // SHA-256 hash for deduplication
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Crop Regions
export const cropRegions = sqliteTable('crop_regions', {
  id: text('id').primaryKey(),
  imageId: text('image_id')
    .notNull()
    .references(() => images.id, { onDelete: 'cascade' }),
  name: text('name'),
  // Pixel coordinates for image processing
  x: integer('x').notNull(),
  y: integer('y').notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  // Percentage coordinates for perfect restoration (like localStorage example)
  croppedAreaX: real('cropped_area_x'),
  croppedAreaY: real('cropped_area_y'),
  croppedAreaWidth: real('cropped_area_width'),
  croppedAreaHeight: real('cropped_area_height'),
  zoom: real('zoom'),
  isActive: integer('is_active', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Photo Libraries (reusable image collections)
export const photoLibraries = sqliteTable('photo_libraries', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Library Images (images within photo libraries)
export const libraryImages = sqliteTable('library_images', {
  id: text('id').primaryKey(),
  libraryId: text('library_id')
    .notNull()
    .references(() => photoLibraries.id, { onDelete: 'cascade' }),
  filename: text('filename').notNull(),
  contentHash: text('content_hash').notNull(), // SHA-256 for deduplication
  originalPath: text('original_path').notNull(),
  thumbnailPath: text('thumbnail_path').notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  fileSize: integer('file_size').notNull(),
  mimeType: text('mime_type').notNull(),
  defaultCaption: text('default_caption'),
  defaultCropData: text('default_crop_data'), // JSON: {x, y, width, height, zoom}
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Type exports for use in application
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type Image = typeof images.$inferSelect;
export type NewImage = typeof images.$inferInsert;
export type CropRegion = typeof cropRegions.$inferSelect;
export type NewCropRegion = typeof cropRegions.$inferInsert;
export type PhotoLibrary = typeof photoLibraries.$inferSelect;
export type NewPhotoLibrary = typeof photoLibraries.$inferInsert;
export type LibraryImage = typeof libraryImages.$inferSelect;
export type NewLibraryImage = typeof libraryImages.$inferInsert;
