# Drag-and-Drop Image Sorting Implementation Plan

## Overview
Add drag-and-drop functionality to reorder images within library and project detail pages. The sort order will persist in the SQLite database using a new `sort_order` column.

## Implementation Steps

### 1. Install Dependencies
```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

**Why @dnd-kit**: React 19 compatible, modern, accessible, performant (~15KB), works with Next.js SSR.

### 2. Database Schema Changes

**Add sort_order column to both tables:**

File: `/lib/db/schema.ts`
- Add to `images` table (line ~44): `sortOrder: integer('sort_order').notNull().default(0),`
- Add to `libraryImages` table (line ~98): `sortOrder: integer('sort_order').notNull().default(0),`

**Generate and run migration:**
```bash
npm run db:generate
npm run db:migrate
```

**Initialize sort_order for existing images:**

Create `/scripts/initialize-sort-order.ts` to set sort_order based on created_at for all existing images. Run with `npx tsx scripts/initialize-sort-order.ts`.

### 3. Update API Endpoints

**Update GET endpoints to order by sort_order:**
- `/app/api/libraries/[id]/images/route.ts` (line 35): Change `.orderBy(libraryImages.createdAt)` to `.orderBy(libraryImages.sortOrder, libraryImages.createdAt)`
- `/app/api/projects/[id]/images/route.ts` (line 35): Change `.orderBy(images.createdAt)` to `.orderBy(images.sortOrder, images.createdAt)`
- `/app/projects/[id]/page.tsx` (line 38): Same change for server component query

**Update POST endpoints to assign sort_order for new uploads:**
- `/app/api/libraries/[id]/images/route.ts`: Before insert, query max sort_order and assign sequential values
- `/app/api/projects/[id]/images/route.ts`: Same logic
- `/app/api/projects/[id]/images/from-library/route.ts`: Handle promoted images

**Create new PATCH endpoints for reordering:**
- `/app/api/libraries/[id]/images/reorder/route.ts`: Accept `{ imageOrders: [{ id, sortOrder }] }`, update in transaction
- `/app/api/projects/[id]/images/reorder/route.ts`: Same pattern for project images

### 4. Library Images - Create Sortable Components

**New file:** `/components/libraries/sortable-library-grid.tsx`
- Client component wrapping DndContext and SortableContext
- Uses `rectSortingStrategy` for grid layout
- Handles `onDragEnd` to update local state and call reorder API
- Maintains existing grid layout: `grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5`
- Shows toast notifications for save success/error
- Optimistic UI updates with rollback on error

**New file:** `/components/libraries/sortable-library-image-card.tsx`
- Wraps existing `LibraryImageCard` with `useSortable` hook
- Applies transform/transition styles for drag animation
- Passes through all drag event handlers

**Update:** `/app/libraries/[id]/page.tsx`
- Import `SortableLibraryGrid`
- Replace existing grid (lines 162-166) with `<SortableLibraryGrid images={images} libraryId={id} />`

### 5. Project Images - Update Existing Components

**Update:** `/components/images/image-grid-with-selection.tsx`
- Wrap existing grid with DndContext and SortableContext
- Disable drag-and-drop when `selectionMode` is true
- Handle `onDragEnd` similar to library implementation
- Pass `disabled={selectionMode || isSaving}` to sortable cards

**New file:** `/components/images/sortable-image-card.tsx`
- Similar to library version but handles selection mode
- Shows checkbox overlay when in selection mode
- Disables drag listeners when selection mode active
- Wraps existing `ImageCard` component

### 6. Edge Cases Handled

- **New uploads**: Automatically get next available sort_order (max + 1)
- **Image deletion**: No renumbering needed (gaps are acceptable)
- **Selection mode**: Drag-and-drop disabled in projects during selection
- **Save in progress**: Drag-and-drop disabled while API request pending
- **API errors**: Optimistic UI updates roll back on failure
- **Accessibility**: Keyboard navigation supported via @dnd-kit sensors

## Critical Files to Modify

**Database & Schema:**
- `/lib/db/schema.ts`
- `/scripts/initialize-sort-order.ts` (new)

**API Routes:**
- `/app/api/libraries/[id]/images/route.ts`
- `/app/api/libraries/[id]/images/reorder/route.ts` (new)
- `/app/api/projects/[id]/images/route.ts`
- `/app/api/projects/[id]/images/reorder/route.ts` (new)
- `/app/api/projects/[id]/images/from-library/route.ts`

**Pages:**
- `/app/libraries/[id]/page.tsx`

**Components:**
- `/components/libraries/sortable-library-grid.tsx` (new)
- `/components/libraries/sortable-library-image-card.tsx` (new)
- `/components/images/image-grid-with-selection.tsx`
- `/components/images/sortable-image-card.tsx` (new)

## Testing Checklist

- [ ] Library images can be reordered via drag-and-drop
- [ ] Project images can be reordered via drag-and-drop
- [ ] Order persists after page refresh
- [ ] New uploaded images appear at the end
- [ ] Selection mode disables drag in projects
- [ ] Toast notifications show on save
- [ ] Keyboard navigation works
- [ ] No console errors
