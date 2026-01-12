# LoRa Studio - Implementation Todo List

## 📊 Current Status
- ✅ **Phase 1: Core Foundation** - COMPLETED
- ✅ **Phase 2: Image Upload & Manual Editing** - COMPLETED
- ✅ **Phase 3: Manual Crop Control** - COMPLETED
- ✅ **Phase 4: Basic Export** - COMPLETED
- 🎯 **Next: Phase 5 - Auto-Captioning (AI)**

---

## 🎯 MVP PHASE 1: Core Foundation ✅ COMPLETED

### Database Setup
- [x] Install core dependencies: `npm install better-sqlite3 drizzle-orm zod`
- [x] Install dev dependencies: `npm install -D drizzle-kit @types/better-sqlite3`
- [x] Create `/drizzle.config.ts` - Drizzle configuration
- [x] Create `/lib/db/schema.ts` - MVP schema (3 tables: projects, images, cropRegions)
- [x] Create `/lib/db/index.ts` - Database client
- [x] Create `/data` directory for SQLite database
- [x] Run: `npx drizzle-kit generate` to generate migrations
- [x] Run: `npx drizzle-kit migrate` to apply migrations

### Validation & Utilities
- [x] Create `/lib/utils/validators.ts` - Zod schemas for projects, images, crops

### Base UI Components
- [x] Create `/components/ui/button.tsx`
- [x] Create `/components/ui/input.tsx`
- [x] Create `/components/ui/card.tsx`
- [x] Create `/components/ui/dialog.tsx`
- [x] Create `/components/ui/label.tsx`
- [x] Create `/components/ui/textarea.tsx`
- [x] Create `/components/ui/select.tsx` - Dropdown for resolution selection

### Project Management API
- [x] Create `/app/api/projects/route.ts` - GET (list all), POST (create)
- [x] Create `/app/api/projects/[id]/route.ts` - GET (single), PATCH (update), DELETE

### Project Management UI
- [x] Create `/components/projects/project-card.tsx` - Display project as card
- [x] Create `/components/projects/project-form.tsx` - Create/edit form with resolution dropdown
- [x] Create `/app/projects/page.tsx` - Projects list/dashboard
- [x] Create `/app/projects/new/page.tsx` - Create new project
- [x] Update `/app/page.tsx` - Landing page with link to projects

### Phase 1 Validation
- [x] ✅ Can create a new project
- [x] ✅ Can list all projects
- [x] ✅ Can view a single project
- [x] ✅ Can edit a project
- [x] ✅ Can delete a project

---

## 🎯 MVP PHASE 2: Image Upload & Manual Editing ✅ COMPLETED

### Image Processing Dependencies
- [x] Install: `npm install formidable sharp react-dropzone`
- [x] Install dev: `npm install -D @types/formidable`

### Image Processing Services
- [x] Create `/lib/services/image-processor.ts` - Sharp service (metadata extraction, thumbnails)
- [x] Create `/lib/utils/file-storage.ts` - File upload/save/delete utilities
- [x] Create `/lib/utils/format.ts` - Browser-safe formatting utilities
- [x] Create `/public/uploads/.gitkeep` - Ensure uploads directory exists

### Image API Routes
- [x] Create `/app/api/projects/[id]/images/route.ts` - POST (upload), GET (list images)
- [x] Create `/app/api/images/[id]/route.ts` - GET (single), PATCH (update caption), DELETE

### Image UI Components
- [x] Create `/components/images/image-uploader.tsx` - Drag & drop with react-dropzone
- [x] Create `/components/images/image-grid.tsx` - Simple grid (no virtualization yet)
- [x] Create `/components/images/image-card.tsx` - Thumbnail card with quick info

### Image Pages
- [x] Create `/app/projects/[id]/page.tsx` - Image grid view with uploader
- [x] Create `/app/projects/[id]/image/[imageId]/page.tsx` - Image editor with caption textarea

### Phase 2 Validation
- [x] ✅ Can drag & drop upload images to a project
- [x] ✅ Can view images in grid
- [x] ✅ Can click image to open editor
- [x] ✅ Can manually type/edit captions
- [x] ✅ Can save caption changes
- [x] ✅ Can delete images

---

## 🎯 MVP PHASE 3: Manual Crop Control ✅ COMPLETED

### Crop Dependencies
- [x] Install: `npm install react-easy-crop`

### Crop API Routes
- [x] Create `/app/api/images/[id]/crops/route.ts` - GET (list), POST (create), PATCH (update), DELETE
- [x] Enhanced to automatically regenerate thumbnails when crops are saved/deleted

### Crop UI Components
- [x] Create `/components/images/crop-tool.tsx` - Interactive crop with react-easy-crop (simplified for single crop)
- [x] ~~Create `/components/images/crop-list.tsx`~~ - Removed (simplified to single crop per image)

### Integration
- [x] Add crop tool integrated directly into image detail page
- [x] Add "Save Crop" / "Update Crop" button to persist coordinates
- [x] Simplified workflow - one crop per image (automatically active)
- [x] Combined image preview and crop tool into unified "Crop & Frame Image" section
- [x] Crop thumbnails automatically generated from cropped region

### UX Enhancements (Beyond Original Plan)
- [x] Enforce single crop per image workflow (delete old when saving new)
- [x] Updated project form with resolution dropdown (512x512, 1024x1024, 2048x2048)
- [x] Automatic EXIF orientation handling to prevent rotated thumbnails
- [x] Real-time crop status display with coordinates and dimensions

### Phase 3 Validation
- [x] ✅ Can open crop editor on any image
- [x] ✅ Can visually drag and resize crop area
- [x] ✅ Can save crop region per image (simplified to single crop)
- [x] ✅ Crop automatically set as active
- [x] ✅ Crop coordinates saved to database
- [x] ✅ Thumbnails show cropped region when crop is active

---

## 🎯 MVP PHASE 4: Basic Export ✅ COMPLETED

### Export Dependencies
- [x] Install: `npm install archiver`
- [x] Install dev: `npm install -D @types/archiver`

### Export Service
- [x] Create `/lib/services/export-builder.ts` - ZIP generation with images + captions

### Export API
- [x] Create `/app/api/projects/[id]/export/route.ts` - POST to generate and download ZIP

### Export UI
- [x] Create `/components/export/export-dialog.tsx` - Export configuration dialog
- [x] Add "Export Project" button to project page

### Phase 4 Validation
- [x] ✅ Can export project as ZIP file
- [x] ✅ ZIP contains images and .txt caption files
- [x] ✅ Can choose to export with crops applied
- [x] ✅ Can specify target resolution for export

---

## 🎉 MVP COMPLETE!

After completing Phase 4, you have a working LoRa image manager with:
- Project/dataset management
- Image upload with drag & drop
- Manual caption editing
- Interactive crop selection
- Dataset export as ZIP

---

## 🚀 ADVANCED PHASE 5: Auto-Captioning (AI)

### Dependencies
- [ ] Install: `npm install @huggingface/inference`
- [ ] Add `HUGGINGFACE_API_KEY` to `.env.local`

### Caption Service
- [ ] Create `/lib/services/caption-generator.ts` - Hugging Face BLIP-2 integration

### Caption API Routes
- [ ] Create `/app/api/images/[id]/caption/route.ts` - POST to generate single caption
- [ ] Create `/app/api/images/bulk/caption/route.ts` - POST for batch captioning
- [ ] Create `/app/api/batch-jobs/route.ts` - GET list of jobs
- [ ] Create `/app/api/batch-jobs/[id]/route.ts` - GET job status

### Batch Jobs Schema Migration
- [ ] Add `batchJobs` table to schema
- [ ] Run migrations

### UI Components
- [ ] Create `/components/batch/job-progress.tsx` - Progress indicator with polling
- [ ] Add "Generate Caption" button to image editor
- [ ] Add "Bulk Caption" action to image grid

### Phase 5 Validation
- [ ] ✅ Can generate AI caption for single image
- [ ] ✅ Generated caption is editable by user
- [ ] ✅ Can bulk generate captions for multiple images
- [ ] ✅ Can track batch job progress

---

## 🚀 ADVANCED PHASE 6: Face Detection & Smart Crop Suggestions

### Dependencies
- [ ] Install: `npm install @tensorflow/tfjs-node @vladmandic/face-api`
- [ ] Download face detection models to `/public/models/face-detection`

### Face Detection Services
- [ ] Create `/lib/services/face-detector.ts` - TensorFlow.js face detection
- [ ] Create `/lib/services/crop-suggester.ts` - Smart crop algorithms

### Face Detection Schema Migration
- [ ] Add `faceDetections` table to schema
- [ ] Run migrations

### API Routes
- [ ] Create `/app/api/images/[id]/faces/route.ts` - POST to detect faces
- [ ] Create `/app/api/images/[id]/crop-suggestions/route.ts` - POST to generate suggestions

### UI Components
- [ ] Create `/components/images/face-overlay.tsx` - Visualize detected faces
- [ ] Create `/components/images/crop-suggestions-list.tsx` - List AI suggestions
- [ ] Add "Detect Faces" button to image editor
- [ ] Add "Generate Crop Suggestions" button

### Phase 6 Validation
- [ ] ✅ Can detect faces in images
- [ ] ✅ Can generate smart crop suggestions
- [ ] ✅ Can visualize suggested crops
- [ ] ✅ Can select and save suggestions as manual crops

---

## 🚀 ADVANCED PHASE 7: Batch Operations

### Dependencies
- [ ] Install: `npm install react-virtuoso`

### Tags Schema Migration
- [ ] Add `tags` field to images table (JSON)
- [ ] Run migrations

### API Routes
- [ ] Create `/app/api/images/bulk/resize/route.ts` - Bulk resize
- [ ] Create `/app/api/images/bulk/tags/route.ts` - Bulk tag operations
- [ ] Create `/app/api/images/bulk/delete/route.ts` - Bulk delete

### UI Components
- [ ] Create `/components/batch/batch-resize-dialog.tsx` - Resize configuration
- [ ] Create `/components/batch/batch-tag-dialog.tsx` - Tag editor
- [ ] Create `/app/batch/page.tsx` - Batch operations page
- [ ] Add multi-select checkboxes to image grid
- [ ] Add batch actions toolbar

### Phase 7 Validation
- [ ] ✅ Can select multiple images
- [ ] ✅ Can bulk resize with progress tracking
- [ ] ✅ Can add/remove tags in bulk
- [ ] ✅ Can bulk delete with confirmation

---

## 🚀 ADVANCED PHASE 8: Advanced Export Formats

### Dependencies
- [ ] Install: `npm install csv-parse csv-stringify`

### Export Templates Schema Migration
- [ ] Add `exportTemplates` table to schema
- [ ] Run migrations

### Export Service Enhancements
- [ ] Extend ExportBuilder for Kohya format
- [ ] Extend ExportBuilder for EveryDream format
- [ ] Add metadata.json generation

### API Routes
- [ ] Create `/app/api/export-templates/route.ts` - Template CRUD

### UI Components
- [ ] Create `/components/export/format-selector.tsx` - Format dropdown
- [ ] Create `/components/export/export-preview.tsx` - Preview structure
- [ ] Enhance export dialog with format selection

### Phase 8 Validation
- [ ] ✅ Can export in Kohya format
- [ ] ✅ Can export in EveryDream format
- [ ] ✅ Can preview export structure
- [ ] ✅ Can create custom export templates

---

## 🎨 POLISH PHASE 9: UX & Performance

### Dependencies
- [ ] Install: `npm install sonner zustand date-fns`

### Performance Improvements
- [ ] Replace simple grid with react-virtuoso virtual scrolling
- [ ] Add thumbnail caching strategy
- [ ] Add database indexes for common queries
- [ ] Implement image lazy loading

### UX Improvements
- [ ] Add sonner toast notifications
- [ ] Create loading skeleton components
- [ ] Add error boundary components
- [ ] Implement keyboard shortcuts (arrows, ESC)
- [ ] Add confirmation dialogs for destructive actions
- [ ] Improve mobile responsiveness

### Documentation
- [ ] Write comprehensive README
- [ ] Document all environment variables
- [ ] Create user guide with screenshots
- [ ] Add API documentation

### Code Quality
- [ ] Add custom ESLint rules
- [ ] Write unit tests for services
- [ ] Add E2E tests for critical flows
- [ ] Improve error handling and logging

### Phase 9 Validation
- [ ] ✅ App feels snappy and responsive
- [ ] ✅ Good UX with helpful feedback
- [ ] ✅ Complete documentation
- [ ] ✅ Basic test coverage

---

## 📝 Notes

- Start with MVP Phase 1 and validate each phase before moving to the next
- The plan file is located at: `/Users/ryanbrill/.claude/plans/stateful-fluttering-balloon.md`
- Reference the plan for detailed implementation guidance
- Each phase builds on the previous one
- Test thoroughly at each validation checkpoint

---

## 🎉 MVP COMPLETE!

### ✅ Phases 1-4 Complete
We've built a complete MVP LoRa training image manager with:

**Core Features:**
- SQLite database with Drizzle ORM for project, image, and crop management
- Full project CRUD with resolution presets (512x512, 1024x1024, 2048x2048)
- Drag & drop image upload with automatic metadata extraction
- Manual caption editing for training datasets
- Interactive crop tool with zoom/pan controls (react-easy-crop)
- Single crop per image workflow (simplified UX)
- Automatic thumbnail generation from cropped regions
- EXIF-aware image processing (prevents rotation issues)
- **Dataset export as ZIP with configurable options:**
  - Apply crops or export original images
  - Target resolution selection (512x512, 768x768, 1024x1024, 2048x2048, or original)
  - Output format selection (JPEG or PNG)
  - Automatic caption file generation (.txt files)

**Technical Highlights:**
- Next.js 16.1.1 with React 19 and TypeScript 5
- Turbopack build tool configuration
- Sharp for server-side image processing
- Archiver for ZIP generation
- Browser-safe utility separation (client vs server components)
- Responsive UI with Tailwind CSS v4

**Next Steps:**
- Advanced features: AI captioning, face detection, batch operations, advanced export formats
