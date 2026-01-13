# Photo Libraries - Feature Implementation Plan

## 📋 Overview

Add "Photo Libraries" as a first-class resource in LoRa Studio - reusable collections of images with default crops and captions that can be added to multiple LoRa projects. This creates a source-of-truth for commonly used images and enables efficient dataset curation across projects.

---

## ✅ Implementation Status

**Completed Phases:**
- ✅ **Phase 1**: Core Photo Libraries Foundation - Database, CRUD operations, UI
- ✅ **Phase 2**: Library Image Management - Upload, deduplication, crop/caption editing
- ✅ **Phase 3**: Add Library Images to Projects - Batch selection and addition

**Remaining Phases:**
- ⏳ **Phase 4**: Promote Project Images to Library - NOT STARTED
- ⏳ **Phase 5**: UX & Polish - NOT STARTED

**Additional Improvements Completed:**
- ✅ Reorganized project directory structure to match libraries
- ✅ Added zoom persistence to crop data
- ✅ Enhanced crop transfer from libraries to projects

---

## 🎯 Goals

1. **Reusability:** Maintain image collections that can be used across multiple LoRa projects
2. **Efficiency:** Avoid re-uploading and re-editing the same images for different projects
3. **Deduplication:** Prevent storing duplicate images using content-based hashing
4. **Flexibility:** Library images have defaults, but can be customized per-project
5. **Source of Truth:** Promote project images to libraries to build curated collections over time

---

## 🏗️ Architecture Overview

### Database Schema
```
photoLibraries
  - id (primary key)
  - name (required)
  - description (optional)
  - createdAt
  - updatedAt

libraryImages
  - id (primary key)
  - libraryId (foreign key)
  - filename
  - contentHash (SHA-256 of original file, indexed for dedup)
  - originalPath
  - thumbnailPath
  - width
  - height
  - fileSize
  - mimeType
  - defaultCaption (optional)
  - defaultCropData (JSON, optional: {x, y, width, height, zoom})
  - createdAt
  - updatedAt

projectImages (enhanced)
  - ... existing fields ...
  - sourceLibraryId (nullable foreign key to photoLibraries)
  - sourceLibraryImageId (nullable foreign key to libraryImages)
  - contentHash (add this for tracking, indexed)
```

### File Storage Strategy (✅ IMPLEMENTED)
```
/public/uploads/
  /libraries/
    /[libraryId]/
      /originals/
        - [imageId]-original.ext (actual extension preserved)
      /thumbnails/
        - [imageId]-thumb.jpg
        - [imageId]-crop-thumb.jpg (if default crop exists)
  /projects/
    /[projectId]/
      /originals/
        - [imageId].ext (actual extension preserved)
      /thumbnails/
        - [imageId]-thumb.jpg
      /cropped/
        - [imageId]-cropped.jpg (at project resolution)
```

**Key Points:**
- Library images are stored separately from project images
- When added to project, files are **copied** (not referenced)
- This ensures project independence and safe library deletion
- Content hash prevents storing identical files across libraries

---

## 📦 PHASE 1: Core Photo Libraries Foundation

### Dependencies
No new dependencies needed - reuse existing:
- `sharp` for image processing
- `crypto` (Node.js built-in) for SHA-256 hashing
- `formidable` for file uploads

### Database Schema Updates
- [x] Add `photoLibraries` table to `/lib/db/schema.ts`
- [x] Add `libraryImages` table to `/lib/db/schema.ts`
- [x] Add `sourceLibraryId`, `sourceLibraryImageId`, `contentHash` to `images` table
- [x] Add indexes on `contentHash` fields for both `libraryImages` and `images`
- [x] Run: `npx drizzle-kit generate` to generate migrations
- [x] Run: `npx drizzle-kit migrate` to apply migrations

### Hash & Deduplication Service
- [x] Create `/lib/services/content-hasher.ts`
  - `computeFileHash(filePath: string): Promise<string>` - SHA-256 of file
  - `findDuplicateInLibrary(libraryId: number, hash: string): Promise<LibraryImage | null>`
  - `findDuplicateAcrossLibraries(hash: string): Promise<LibraryImage[]>`
- [x] Create `/lib/services/dedup-checker.ts` (integrated into upload route)
  - Handle duplicate detection and user prompts
  - Return conflict resolution strategies

### Library API Routes
- [x] Create `/app/api/libraries/route.ts`
  - `GET` - List all libraries with image counts
  - `POST` - Create new library (name, description)
- [x] Create `/app/api/libraries/[id]/route.ts`
  - `GET` - Get single library with metadata
  - `PATCH` - Update library (name, description)
  - `DELETE` - Delete library and all associated images/files

### Library UI Components
- [x] Create `/components/libraries/library-card.tsx`
  - Display library with thumbnail grid preview
  - Show image count
  - Actions: Edit, Delete, Open
- [x] Create `/components/libraries/library-form.tsx`
  - Create/edit form (name required, description optional)
  - Validation with Zod

### Library Pages
- [x] Create `/app/libraries/page.tsx` - Libraries list/dashboard
- [x] Create `/app/libraries/new/page.tsx` - Create new library
- [x] Update main navigation to include "Photo Libraries" link

### Phase 1 Validation
- [x] ✅ Can create a new photo library
- [x] ✅ Can list all libraries
- [x] ✅ Can view a single library (empty for now)
- [x] ✅ Can edit library name/description
- [x] ✅ Can delete a library

---

## 📦 PHASE 2: Library Image Management

### Image Processing Service Updates
- [x] Update `/lib/services/image-processor.ts` to support library context
  - Add `processLibraryImage()` method
  - Separate storage paths for library vs project images
  - Compute content hash during processing
  - Return hash with metadata

### Library Image API Routes
- [x] Create `/app/api/libraries/[id]/images/route.ts`
  - `POST` - Upload images to library
    - Check for duplicates via content hash
    - Return duplicate info if found
    - Allow user to decide: skip, add anyway, or replace
  - `GET` - List all images in library with pagination
- [x] Create `/app/api/libraries/images/[imageId]/route.ts`
  - `GET` - Get single library image with full metadata
  - `PATCH` - Update default caption and/or default crop
  - `DELETE` - Delete library image and files

### Library Image Crop API Routes
- [x] Create `/app/api/libraries/images/[imageId]/crop/route.ts`
  - `POST` - Save default crop for library image
  - `PATCH` - Update default crop
  - `DELETE` - Remove default crop
  - Auto-regenerate crop thumbnail

### Component Abstraction
- [ ] Create `/components/images/shared/image-uploader-base.tsx` (NOT DONE - created library-specific components instead)
  - Abstract from current project image uploader
  - Accept `onUpload` callback with context (project vs library)
  - Support `uploadEndpoint` prop for API flexibility
- [ ] Create `/components/images/shared/image-grid-base.tsx` (NOT DONE - created library-specific components instead)
  - Abstract from current project image grid
  - Accept `images` prop with generic image type
  - Support `onImageClick`, `onImageDelete` callbacks
  - Support optional multi-select mode
- [ ] Create `/components/images/shared/image-editor-base.tsx` (NOT DONE - created library-specific components instead)
  - Abstract caption editing and crop tool
  - Accept `image` prop with generic image type
  - Accept `onSave` callback for persistence
  - Reuse existing crop-tool component
- [x] Create `/components/images/shared/crop-tool-base.tsx` (using existing crop-tool for both contexts)
  - Abstract from current project crop tool
  - Accept `initialCrop` and `onCropChange` props
  - Support both project and library contexts

### Library Image UI Components
- [x] Create `/components/libraries/library-image-card.tsx`
  - Display library image thumbnail
  - Show default crop/caption indicators
  - Support selection checkbox (for batch operations)
- [x] Create `/components/libraries/library-image-uploader.tsx`
  - Handle library-specific upload logic
  - Show duplicate detection feedback
- [x] Create duplicate detection feedback (integrated into uploader)
  - Show when duplicate detected
  - Display feedback about duplicates
  - Options: handled via skip logic

### Library Image Pages
- [x] Update `/app/libraries/[id]/page.tsx`
  - Display library images in grid
  - Include image uploader
  - Show deduplication status
- [x] Create `/app/libraries/[id]/images/[imageId]/page.tsx`
  - Library image editor
  - Edit default caption
  - Edit default crop

### Phase 2 Validation
- [x] ✅ Can upload images to library
- [x] ✅ Duplicate images are detected by hash
- [x] ✅ Can choose how to handle duplicates
- [x] ✅ Can view library images in grid
- [x] ✅ Can edit default caption for library image
- [x] ✅ Can set default crop for library image
- [x] ✅ Can delete library images
- [x] ✅ Shared components work for both projects and libraries (using same CropTool)

---

## 📦 PHASE 3: Add Library Images to Projects

### Project Image Enhancement API
- [x] Update `/app/api/projects/[id]/images/route.ts` (created new endpoint instead)
  - Add `POST` support for adding from library
  - New endpoint: `/api/projects/[id]/images/from-library`
  - Accept array of `libraryImageIds`
  - Copy files to project storage
  - Copy default crop/caption (but as project-specific overrideable data)
  - Store `sourceLibraryId` and `sourceLibraryImageId` references
  - Store `contentHash` for tracking

### Library Selection UI Components
- [x] Create `/components/projects/library-selector-dialog.tsx`
  - Modal to browse and select from libraries
  - Library dropdown selector
  - Image grid with multi-select checkboxes
  - Search/filter bar (filter by caption, filename)
  - Preview pane showing selected images count
  - "Add Selected to Project" action button
- [x] Create `/components/libraries/library-image-preview-card.tsx`
  - Show library image with default crop preview
  - Show default caption
  - Checkbox for selection
  - Visual indicator of library source

### Project Image Grid Enhancement
- [x] Update `/components/images/image-card.tsx`
  - Add visual badge/icon if image came from library
  - Show library name badge
- [x] Add "Add from Library" button to project page
  - Opens library-selector-dialog
  - Next to existing upload button

### Batch Add Service
- [x] Create `/lib/services/library-to-project.ts`
  - `addLibraryImagesToProject(projectId, libraryImageIds[])`
  - Copy files with proper paths
  - Copy metadata (caption, crop)
  - Create project image records with library references
  - Create crop regions for images with default crops
  - Generate cropped images at project resolution
  - Handle errors gracefully (partial success)
  - Return summary: { added: number, failed: number, errors: [] }

### Phase 3 Validation
- [x] ✅ Can open library selector from project page
- [x] ✅ Can browse multiple libraries
- [x] ✅ Can select multiple images from a library
- [x] ✅ Can add selected images to project in batch
- [x] ✅ Added images have default crop/caption from library
- [x] ✅ Can edit crop/caption on project image without affecting library
- [x] ✅ Project images show library source indicator
- [x] ✅ Deleting project image doesn't affect library
- [x] ✅ Deleting library image doesn't break project images (already copied)

---

## 📦 ADDITIONAL WORK COMPLETED

### Directory Structure Improvements
- [x] Reorganized project file storage to match library structure
  - Changed from `/uploads/[projectId]/` to `/uploads/projects/[projectId]/`
  - Added subdirectories: `originals/`, `thumbnails/`, `cropped/`
  - Updated file naming: `_thumb.jpg` → `-thumb.jpg`, `_cropped.jpg` → `-cropped.jpg`
  - Updated all path utilities in `/lib/utils/file-storage.ts`
  - Created and ran migration script `/scripts/migrate-project-structure.ts`
  - Successfully migrated 3 projects with 220 files

### Crop Tool Enhancements
- [x] Added zoom persistence to crop data
  - Added `zoom` field to `cropRegions` table
  - Updated validators to include zoom
  - Updated CropTool to save and restore zoom level
  - Updated library crop API to handle zoom
  - Fixed bug where crops wouldn't reload with correct zoom

### Library to Project Crop Transfer
- [x] Enhanced library-to-project service to transfer crops correctly
  - Create `cropRegion` entries when adding library images with default crops
  - Generate cropped images at project resolution
  - Update image metadata with cropped image path
  - Fixed bug where crops from library images weren't loading in project editor

---

## 📦 PHASE 4: Promote Project Images to Library

### Promotion API Routes
- [ ] Create `/app/api/projects/[id]/images/promote/route.ts`
  - `POST` - Promote selected images to library
  - Accept `imageIds[]` and `targetLibraryId`
  - Option to create new library if `targetLibraryId === 'new'`
  - Check for duplicates via content hash before adding
  - Copy files to library storage
  - Copy crop/caption as library defaults
  - Update project image records with library references (backlink)
  - Return promotion summary: { promoted: number, skipped: number (duplicates), errors: [] }

### Project Image Selection Enhancement
- [ ] Update `/app/projects/[id]/page.tsx`
  - Add multi-select checkboxes to image grid
  - Add "Promote Selected to Library" button in batch toolbar
  - Only show when images are selected
- [ ] Create `/components/projects/promote-dialog.tsx`
  - Modal for promotion workflow
  - Dropdown to select existing library (with search)
  - Option to "Create New Library" with inline form
  - Show selected images preview
  - Show duplicate warnings if detected
  - Options per duplicate: Skip or Add Anyway
  - "Promote" action button with progress indicator

### Promotion Service
- [ ] Create `/lib/services/project-to-library.ts`
  - `promoteProjectImagesToLibrary(imageIds[], targetLibraryId, options)`
  - Copy files to library storage
  - Handle deduplication checks
  - Create library image records
  - Update project images with backlinks
  - Return detailed results

### Phase 4 Validation
- [ ] ✅ Can select multiple project images
- [ ] ✅ Can promote to existing library
- [ ] ✅ Can create new library during promotion
- [ ] ✅ Duplicate images are detected and skipped
- [ ] ✅ Promoted images appear in library with correct defaults
- [ ] ✅ Original project images remain functional
- [ ] ✅ Project images show library backlink after promotion

---

## 🎨 PHASE 5: UX & Polish

### Usage Tracking
- [ ] Add query to count project usage per library image
- [ ] Show "Used in X projects" on library image detail page
- [ ] Add warning when deleting library image used in projects
- [ ] Show list of projects using the image (with links)

### Deduplication UX
- [ ] Create `/components/libraries/dedup-summary.tsx`
  - Show deduplication savings (e.g., "Saved 45MB by avoiding duplicates")
  - Show duplicate groups (images that are the same across libraries)
- [ ] Add dedup summary to library list page

### Search & Filter
- [ ] Add search bar to library image grid
  - Filter by filename or caption
  - Debounced real-time search
- [ ] Add search bar to library selector dialog
  - Filter across all libraries
  - Search by library name or image caption

### Keyboard Shortcuts
- [ ] Add library-specific shortcuts
  - `L` - Open library selector (from project page)
  - `Shift + A` - Select all visible images
  - `Escape` - Clear selection / close dialogs

### Bulk Operations UI
- [ ] Create `/components/shared/batch-toolbar.tsx`
  - Reusable toolbar for multi-select contexts
  - Show selection count
  - Clear selection button
  - Action buttons (context-specific)
- [ ] Apply to both project and library image grids

### Loading States
- [ ] Add skeleton loaders for library grids
- [ ] Add progress indicators for batch operations
  - Upload progress
  - Add to project progress
  - Promotion progress
- [ ] Add optimistic updates where appropriate

### Error Handling
- [ ] Add user-friendly error messages
  - Upload failures with retry option
  - Duplicate conflicts with clear choices
  - Batch operation failures with partial success info
- [ ] Add error boundary for library pages

### Phase 5 Validation
- [ ] ✅ Usage tracking works correctly
- [ ] ✅ Search and filter are fast and intuitive
- [ ] ✅ Keyboard shortcuts enhance workflow
- [ ] ✅ Batch operations have clear progress indicators
- [ ] ✅ Error handling is clear and helpful
- [ ] ✅ UI feels polished and professional

---

## 🔧 Refactoring Checklist

### Component Abstraction (Priority)
- [ ] Extract shared image upload logic
  - `useImageUpload` hook for common logic
  - Separate UI component from business logic
- [ ] Extract shared crop logic
  - `useCropTool` hook for crop state management
  - Separate crop UI from persistence
- [ ] Extract shared caption editing logic
  - `useCaptionEditor` hook
  - Reusable caption textarea component
- [ ] Create shared types
  - `BaseImage` interface for common image properties
  - `ProjectImage extends BaseImage`
  - `LibraryImage extends BaseImage`

### Service Layer Organization
- [ ] Create `/lib/services/image/` directory
  - Move `image-processor.ts` here
  - Move `content-hasher.ts` here
  - Add `image-copier.ts` for file copying logic
- [ ] Create `/lib/services/storage/` directory
  - Move `file-storage.ts` here
  - Add `path-resolver.ts` for consistent path logic
- [ ] Ensure all services work for both project and library contexts

---

## 📊 Database Migration Plan

### Step 1: Add New Tables
```sql
-- Photo Libraries table
CREATE TABLE photoLibraries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

-- Library Images table
CREATE TABLE libraryImages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  libraryId INTEGER NOT NULL,
  filename TEXT NOT NULL,
  contentHash TEXT NOT NULL,
  originalPath TEXT NOT NULL,
  thumbnailPath TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  fileSize INTEGER NOT NULL,
  mimeType TEXT NOT NULL,
  defaultCaption TEXT,
  defaultCropData TEXT, -- JSON: {x, y, width, height, zoom}
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  FOREIGN KEY (libraryId) REFERENCES photoLibraries(id) ON DELETE CASCADE
);

-- Index for deduplication
CREATE INDEX idx_libraryImages_contentHash ON libraryImages(contentHash);
CREATE INDEX idx_libraryImages_libraryId ON libraryImages(libraryId);
```

### Step 2: Enhance Existing Tables
```sql
-- Add library tracking to project images
ALTER TABLE images ADD COLUMN sourceLibraryId INTEGER;
ALTER TABLE images ADD COLUMN sourceLibraryImageId INTEGER;
ALTER TABLE images ADD COLUMN contentHash TEXT;

-- Add foreign key constraints (if supported by migration tool)
-- Note: SQLite requires recreation for foreign keys on ALTER
CREATE INDEX idx_images_sourceLibraryId ON images(sourceLibraryId);
CREATE INDEX idx_images_sourceLibraryImageId ON images(sourceLibraryImageId);
CREATE INDEX idx_images_contentHash ON images(contentHash);
```

### Step 3: Backfill Content Hashes (Optional)
- [ ] Create migration script to compute hashes for existing project images
- [ ] Run in background job to avoid blocking

---

## 🧪 Testing Checklist

### Unit Tests
- [ ] `content-hasher.ts` - Hash computation accuracy
- [ ] `dedup-checker.ts` - Duplicate detection logic
- [ ] `library-to-project.ts` - Batch add service
- [ ] `project-to-library.ts` - Promotion service

### Integration Tests
- [ ] Library CRUD operations
- [ ] Image upload with deduplication
- [ ] Add library images to project
- [ ] Promote project images to library
- [ ] Crop and caption independence (library vs project)

### E2E Tests
- [ ] Create library → Upload images → Add to project → Export
- [ ] Create project → Upload images → Promote to library → Use in another project
- [ ] Upload duplicate image → See conflict dialog → Choose option

---

## 📝 Documentation Updates

### User Guide
- [ ] Add "Photo Libraries" section to README
- [ ] Document workflow: Library → Project → Export
- [ ] Document deduplication feature
- [ ] Document promotion workflow
- [ ] Add screenshots of key features

### Developer Guide
- [ ] Document component abstraction strategy
- [ ] Document service layer organization
- [ ] Document database schema for libraries
- [ ] Document file storage conventions
- [ ] Document API routes and contracts

---

## 🚀 Implementation Strategy

### Recommended Order
1. **Phase 1** (Foundation): Database + Basic CRUD - *2-3 days*
2. **Phase 2** (Library Management): Upload + Edit + Dedup - *3-4 days*
3. **Component Abstraction** (Parallel): Extract shared components - *2-3 days*
4. **Phase 3** (Add to Project): Selection + Batch Add - *2-3 days*
5. **Phase 4** (Promote): Project → Library workflow - *2 days*
6. **Phase 5** (Polish): UX improvements + Testing - *2-3 days*

**Total Estimated Time:** 13-18 days

### Key Technical Decisions

1. **Content Hash Algorithm:** SHA-256 (built-in, secure, fast enough)
2. **File Copying Strategy:** Physical copy for independence (Option A)
3. **Deduplication Scope:** Within library + across all libraries
4. **Storage Structure:** Separate `/uploads/libraries/` and `/uploads/projects/`
5. **Component Pattern:** Composition over inheritance for shared components

---

## 🎯 Success Metrics

### Feature Adoption
- [ ] % of projects using library images
- [ ] Average images per library
- [ ] Average images promoted per project

### Efficiency Gains
- [ ] Storage saved through deduplication
- [ ] Time saved reusing library images
- [ ] Average images reused across projects

### Quality
- [ ] Bug reports for library features
- [ ] User satisfaction with library workflow
- [ ] Performance (library operations < 2s)

---

## 🔮 Future Enhancements (Post-MVP)

### Phase 6: Advanced Library Features
- [ ] Library tags and categories
- [ ] Library sharing and collaboration
- [ ] Import/export libraries as ZIP
- [ ] Library templates (pre-configured collections)

### Phase 7: Smart Features
- [ ] AI-powered duplicate detection (perceptual hashing)
- [ ] Suggest similar images when adding to project
- [ ] Auto-categorize library images
- [ ] Batch caption generation for library images

### Phase 8: Performance
- [ ] Virtual scrolling for large libraries
- [ ] Lazy loading for thumbnails
- [ ] Background processing for hash computation
- [ ] Caching layer for frequently accessed libraries

---

## 📚 Resources

### Key Files to Reference
- `/lib/db/schema.ts` - Current database schema
- `/lib/services/image-processor.ts` - Image processing logic
- `/lib/utils/file-storage.ts` - File handling utilities
- `/components/images/crop-tool.tsx` - Existing crop component
- `/app/api/projects/[id]/images/route.ts` - Project image API

### External Documentation
- [SHA-256 in Node.js](https://nodejs.org/api/crypto.html#crypto_crypto_createhash_algorithm_options)
- [Sharp Image Processing](https://sharp.pixelplumbing.com/)
- [Drizzle ORM Relations](https://orm.drizzle.team/docs/rqb)

---

## ✅ Definition of Done

A photo library feature is complete when:
- [ ] All phases 1-5 are validated
- [ ] Tests are passing (unit + integration + E2E)
- [ ] Documentation is updated
- [ ] No critical bugs
- [ ] Performance is acceptable (< 2s for operations)
- [ ] Refactoring is complete (shared components work in both contexts)
- [ ] Code review is approved
- [ ] Feature is deployed to production

---

## 🎉 MVP Deliverables

After completing phases 1-4, users will be able to:
1. ✅ Create and manage photo libraries
2. ✅ Upload images to libraries with automatic deduplication
3. ✅ Set default crops and captions on library images
4. ✅ Select multiple library images and add them to projects in batch
5. ✅ Customize crops and captions per-project without affecting library
6. ✅ Promote project images to libraries for reuse
7. ✅ See where library images are used across projects
8. ✅ Avoid duplicate storage through content hashing

This transforms LoRa Studio from a project-centric tool to a content management system for AI training datasets! 🚀
