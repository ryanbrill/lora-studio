# LoRa Studio - Implementation Todo List

## 🎯 MVP PHASE 1: Core Foundation

### Database Setup
- [ ] Install core dependencies: `npm install better-sqlite3 drizzle-orm zod`
- [ ] Install dev dependencies: `npm install -D drizzle-kit @types/better-sqlite3`
- [ ] Create `/drizzle.config.ts` - Drizzle configuration
- [ ] Create `/lib/db/schema.ts` - MVP schema (3 tables: projects, images, cropRegions)
- [ ] Create `/lib/db/index.ts` - Database client
- [ ] Create `/data` directory for SQLite database
- [ ] Run: `npx drizzle-kit generate` to generate migrations
- [ ] Run: `npx drizzle-kit migrate` to apply migrations

### Validation & Utilities
- [ ] Create `/lib/utils/validators.ts` - Zod schemas for projects, images, crops

### Base UI Components
- [ ] Create `/components/ui/button.tsx`
- [ ] Create `/components/ui/input.tsx`
- [ ] Create `/components/ui/card.tsx`
- [ ] Create `/components/ui/dialog.tsx`
- [ ] Create `/components/ui/label.tsx`
- [ ] Create `/components/ui/textarea.tsx`

### Project Management API
- [ ] Create `/app/api/projects/route.ts` - GET (list all), POST (create)
- [ ] Create `/app/api/projects/[id]/route.ts` - GET (single), PATCH (update), DELETE

### Project Management UI
- [ ] Create `/components/projects/project-card.tsx` - Display project as card
- [ ] Create `/components/projects/project-form.tsx` - Create/edit form
- [ ] Create `/app/projects/page.tsx` - Projects list/dashboard
- [ ] Create `/app/projects/new/page.tsx` - Create new project
- [ ] Update `/app/page.tsx` - Landing page with link to projects

### Phase 1 Validation
- [ ] ✅ Can create a new project
- [ ] ✅ Can list all projects
- [ ] ✅ Can view a single project
- [ ] ✅ Can edit a project
- [ ] ✅ Can delete a project

---

## 🎯 MVP PHASE 2: Image Upload & Manual Editing

### Image Processing Dependencies
- [ ] Install: `npm install formidable sharp react-dropzone`
- [ ] Install dev: `npm install -D @types/formidable`

### Image Processing Services
- [ ] Create `/lib/services/image-processor.ts` - Sharp service (metadata extraction, thumbnails)
- [ ] Create `/lib/utils/file-storage.ts` - File upload/save/delete utilities
- [ ] Create `/public/uploads/.gitkeep` - Ensure uploads directory exists

### Image API Routes
- [ ] Create `/app/api/projects/[id]/images/route.ts` - POST (upload), GET (list images)
- [ ] Create `/app/api/images/[id]/route.ts` - GET (single), PATCH (update caption), DELETE

### Image UI Components
- [ ] Create `/components/images/image-uploader.tsx` - Drag & drop with react-dropzone
- [ ] Create `/components/images/image-grid.tsx` - Simple grid (no virtualization yet)
- [ ] Create `/components/images/image-card.tsx` - Thumbnail card with quick info

### Image Pages
- [ ] Create `/app/projects/[id]/page.tsx` - Image grid view with uploader
- [ ] Create `/app/projects/[id]/image/[imageId]/page.tsx` - Image editor with caption textarea

### Phase 2 Validation
- [ ] ✅ Can drag & drop upload images to a project
- [ ] ✅ Can view images in grid
- [ ] ✅ Can click image to open editor
- [ ] ✅ Can manually type/edit captions
- [ ] ✅ Can save caption changes
- [ ] ✅ Can delete images

---

## 🎯 MVP PHASE 3: Manual Crop Control

### Crop Dependencies
- [ ] Install: `npm install react-easy-crop`

### Crop API Routes
- [ ] Create `/app/api/images/[id]/crops/route.ts` - GET (list), POST (create), PATCH (update), DELETE

### Crop UI Components
- [ ] Create `/components/images/crop-editor.tsx` - Interactive crop with react-easy-crop
- [ ] Create `/components/images/crop-list.tsx` - List saved crops with preview

### Integration
- [ ] Add crop editor to image detail page
- [ ] Add "Save Crop" button to persist coordinates
- [ ] Add "Set Active" toggle for export selection
- [ ] Add crop deletion functionality

### Phase 3 Validation
- [ ] ✅ Can open crop editor on any image
- [ ] ✅ Can visually drag and resize crop area
- [ ] ✅ Can save multiple crop regions per image
- [ ] ✅ Can set one crop as active for export
- [ ] ✅ Crop coordinates saved to database

---

## 🎯 MVP PHASE 4: Basic Export

### Export Dependencies
- [ ] Install: `npm install archiver`
- [ ] Install dev: `npm install -D @types/archiver`

### Export Service
- [ ] Create `/lib/services/export-builder.ts` - ZIP generation with images + captions

### Export API
- [ ] Create `/app/api/projects/[id]/export/route.ts` - POST to generate and download ZIP

### Export UI
- [ ] Create `/components/export/export-dialog.tsx` - Export configuration dialog
- [ ] Add "Export Project" button to project page

### Phase 4 Validation
- [ ] ✅ Can export project as ZIP file
- [ ] ✅ ZIP contains images and .txt caption files
- [ ] ✅ Can choose to export with crops applied
- [ ] ✅ Can specify target resolution for export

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
