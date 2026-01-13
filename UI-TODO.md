# UI Modernization TODO

A phased approach to modernizing the LoRa Studio UI layer while preserving the existing architecture and functionality.

---

## Phase 1: Foundation & Core Libraries ✅

**Goal**: Install and configure essential UI libraries and dependencies

- [x] Install shadcn/ui CLI and initialize configuration
- [x] Install Lucide React icon library
- [x] Install Framer Motion for animations
- [x] Install Sonner for toast notifications
- [x] Install class-variance-authority (cva) for better variant management
- [x] Update/verify tailwind-merge and clsx are latest versions
- [x] Add @radix-ui/react-slot for component composition
- [x] Configure Tailwind CSS variables for extended color palette
- [x] Set up proper dark mode toggle (add next-themes)
- [x] Update globals.css with extended color tokens (primary, secondary, accent, etc.)

---

## Phase 2: Base UI Components Enhancement ✅

**Goal**: Replace/upgrade hand-built primitives with production-ready shadcn/ui components

### Core Primitives
- [x] Replace Button component with shadcn/ui Button
  - [x] Migrate all existing button variants (auto-compatible)
  - [ ] Add icon support to buttons (Phase 4)
  - [ ] Add loading state variant (Phase 7)
- [x] Replace Dialog component with shadcn/ui Dialog (Radix UI based)
  - [x] Migrate existing dialog usage (auto-compatible)
  - [x] Add close button with icon (built-in to shadcn Dialog)
  - [x] Add animation transitions (built-in to shadcn Dialog)
- [x] Replace Input component with shadcn/ui Input
  - [ ] Add error state styling (Phase 3)
  - [ ] Add icon support (leading/trailing) (Phase 4)
- [x] Replace Label component with shadcn/ui Label
- [x] Replace Textarea component with shadcn/ui Textarea
  - [ ] Add character count variant (Phase 8)
  - [ ] Add auto-resize option (optional enhancement)
- [x] Replace Select component with shadcn/ui Select (Radix UI based)
  - [x] Migrate to proper accessible select (completed in export-dialog.tsx and project-form.tsx)
  - [ ] Add search/filter option for larger lists (optional enhancement)
- [x] Replace Card component with shadcn/ui Card
  - [x] Ensure CardHeader, CardContent, CardFooter work the same (verified compatible)

### New Components
- [x] Add Badge component for status indicators
- [x] Add Skeleton component for loading states
- [x] Add Separator component for visual dividers
- [x] Add Tooltip component for helpful hints
- [x] Add DropdownMenu component for action menus
- [x] Add Alert component for error/success messages (replace inline divs)
- [x] Add Progress component for upload progress
- [x] Add Tabs component for potential multi-view layouts
- [x] Add Switch component for boolean settings
- [x] Add Slider component (for crop zoom control)

---

## Phase 3: Visual Design System ✅

**Goal**: Implement consistent typography, spacing, and color system

### Typography
- [x] Define typography scale in Tailwind config
  - [x] Heading styles (h1, h2, h3, h4)
  - [x] Body text variants (large, base, small)
  - [x] Code/monospace styles
- [x] Create Typography component or utility classes
- [x] Audit and update all text elements to use consistent styles
- [x] Add proper font-weight hierarchy (light, regular, medium, semibold, bold)

### Color System
- [x] Expand color palette beyond basic foreground/background
  - [x] Primary color (brand color for CTAs)
  - [x] Secondary color (alternative actions)
  - [x] Accent color (highlights, badges)
  - [x] Success, Warning, Error, Info states
  - [x] Muted variants for subtle elements
- [x] Implement proper dark mode colors for all new tokens
- [x] Add color usage documentation/guidelines (documented in globals.css)
- [x] Update all components to use semantic color tokens

### Spacing & Layout
- [x] Audit container widths and max-widths
- [x] Standardize padding/margin scale usage
- [x] Add consistent page layouts with proper margins (container-wide, container-prose utilities)
- [x] Improve responsive breakpoint usage
- [ ] Add container queries where beneficial (deferred - not needed yet)

---

## Phase 4: Icon Integration

**Goal**: Add icons throughout the UI for better visual hierarchy and usability

### Navigation & Actions
- [ ] Add icons to all primary buttons
  - [ ] Upload: UploadCloud icon
  - [ ] Download/Export: Download icon
  - [ ] Delete: Trash2 icon
  - [ ] Edit: Pencil icon
  - [ ] Save: Check icon
  - [ ] Cancel: X icon
- [ ] Add icons to project cards (Folder, Image icons)
- [ ] Add status icons (CheckCircle, AlertCircle, XCircle)

### Image Components
- [ ] Add crop icon to crop tool button
- [ ] Add zoom icons (ZoomIn, ZoomOut) to crop controls
- [ ] Add grid/list view toggle icons (Grid3x3, List)
- [ ] Add caption indicator icon (MessageSquare)
- [ ] Add image metadata icons (Maximize2 for dimensions, HardDrive for size)

### Forms
- [ ] Add search icon to searchable inputs
- [ ] Add info icons to tooltips
- [ ] Add arrow icons to select dropdowns (ChevronDown)

---

## Phase 5: Animation & Transitions

**Goal**: Add smooth, purposeful animations using Framer Motion

### Page Transitions
- [ ] Add fade-in animation to page loads
- [ ] Add stagger animation to image grid
- [ ] Add layout animations when images are added/removed

### Component Animations
- [ ] Add hover animations to cards (lift, shadow increase)
- [ ] Add click/tap animations to buttons (scale feedback)
- [ ] Add smooth open/close animations to dialogs
- [ ] Add slide-in animation to toast notifications
- [ ] Add smooth transitions to crop tool zoom
- [ ] Add loading spinner animations
- [ ] Add skeleton shimmer effect

### Micro-interactions
- [ ] Add ripple effect to buttons (optional)
- [ ] Add smooth color transitions on hover
- [ ] Add checkbox/switch toggle animations
- [ ] Add drag-and-drop visual feedback animations
- [ ] Add success checkmark animation on save

---

## Phase 6: Toast Notifications & Feedback

**Goal**: Replace inline success/error messages with toast notifications

### Setup
- [ ] Configure Sonner Toaster in root layout
- [ ] Create toast utility functions (success, error, info, warning, promise)
- [ ] Define toast styling to match design system

### Integration
- [ ] Replace image upload success/error inline messages with toasts
- [ ] Replace project create/edit success messages with toasts
- [ ] Replace image delete confirmations with toasts
- [ ] Replace crop save feedback with toasts
- [ ] Replace export generation feedback with toast
- [ ] Add loading toasts for long operations (with promise toast pattern)
- [ ] Add batch operation feedback (e.g., "3 images deleted")

---

## Phase 7: Loading States & Skeletons

**Goal**: Add proper loading states throughout the app

### Page Loading
- [ ] Add skeleton for project list loading
- [ ] Add skeleton for image grid loading
- [ ] Add skeleton for project detail page
- [ ] Add skeleton for image editor loading

### Component Loading
- [ ] Add loading state to image thumbnails (skeleton while loading)
- [ ] Add loading spinner to buttons during async operations
- [ ] Add progress bar to image upload
- [ ] Add loading overlay to export dialog during generation
- [ ] Replace static "Loading..." text with skeleton components

### Async Feedback
- [ ] Add optimistic UI updates where appropriate
- [ ] Add proper disabled states during operations
- [ ] Add loading="lazy" to images for better performance

---

## Phase 8: Enhanced Components

**Goal**: Improve existing feature components with new UI elements

### Image Uploader
- [ ] Add upload progress indicator (Progress component)
- [ ] Add file size display before upload
- [ ] Add preview thumbnails in dropzone
- [ ] Add remove file button before upload
- [ ] Improve drag-over state styling
- [ ] Add batch upload status (X of Y uploaded)
- [ ] Add file type indicator icons

### Image Grid
- [ ] Add view mode toggle (grid size options)
- [ ] Add sort options dropdown (date, name, caption status)
- [ ] Add filter options (captioned/uncaptioned, cropped/uncropped)
- [ ] Add select mode for batch operations
- [ ] Add "select all" checkbox
- [ ] Add bulk action toolbar (delete, export selected)
- [ ] Add empty state with illustration when no images

### Image Editor
- [ ] Add keyboard shortcut hints in tooltips
- [ ] Add metadata panel with icons (dimensions, size, format)
- [ ] Add caption character counter
- [ ] Add caption suggestions/templates (if applicable)
- [ ] Add previous/next image navigation
- [ ] Add zoom preview for high-res images
- [ ] Add undo/redo for caption edits (optional)

### Crop Tool
- [ ] Replace zoom input with Slider component
- [ ] Add preset crop buttons (center, fill, custom)
- [ ] Add crop info tooltip
- [ ] Add visual grid overlay option (rule of thirds)
- [ ] Add crop history/undo (optional)
- [ ] Add keyboard controls documentation

### Project Cards
- [ ] Add image count badge
- [ ] Add progress indicator (captioned/total)
- [ ] Add last modified date
- [ ] Add hover action menu (DropdownMenu)
- [ ] Add project status badge (draft, ready, etc.) - optional
- [ ] Add project thumbnail preview (first 4 images grid)

### Export Dialog
- [ ] Add export preset options (Quick Save, Custom)
- [ ] Add format selection with icons
- [ ] Add resolution preview
- [ ] Add estimated file size
- [ ] Add export history (recent exports) - optional
- [ ] Improve progress feedback during ZIP generation

---

## Phase 9: Dark Mode Enhancement

**Goal**: Implement proper dark mode with user toggle control

- [ ] Add ThemeProvider from next-themes to layout
- [ ] Create theme toggle button component
- [ ] Add theme toggle to header/navbar
- [ ] Audit all colors in dark mode
  - [ ] Ensure proper contrast ratios
  - [ ] Fix any washed-out colors
  - [ ] Adjust shadows for dark mode
- [ ] Add smooth theme transition animation
- [ ] Persist theme preference in localStorage
- [ ] Add system theme detection option

---

## Phase 10: Responsive & Accessibility

**Goal**: Ensure excellent mobile experience and accessibility

### Responsive Design
- [ ] Audit mobile layout (320px, 375px, 428px widths)
- [ ] Make image grid truly responsive (1-2-3-4-5 column breakpoints)
- [ ] Add mobile-friendly touch targets (min 44x44px)
- [ ] Improve mobile navigation/header
- [ ] Add mobile-optimized dialogs (full-screen on small devices)
- [ ] Test image editor on mobile (ensure crop tool works)
- [ ] Add touch gestures to crop tool (pinch-to-zoom)

### Accessibility
- [ ] Audit all interactive elements for keyboard navigation
- [ ] Add proper ARIA labels to icons-only buttons
- [ ] Ensure focus indicators are visible
- [ ] Test with screen reader (VoiceOver/NVDA)
- [ ] Add skip-to-content link
- [ ] Ensure color contrast meets WCAG AA standards
- [ ] Add loading announcements for screen readers
- [ ] Add alt text guidance for user-uploaded images

---

## Phase 11: Performance Optimization

**Goal**: Optimize for large image collections

- [ ] Install react-virtuoso for virtual scrolling
- [ ] Implement virtual scrolling in image grid
  - [ ] Configure proper item sizing
  - [ ] Add scroll restoration
  - [ ] Test with 100+ images
- [ ] Add image lazy loading with intersection observer
- [ ] Optimize thumbnail generation (consider WebP format)
- [ ] Add image caching strategy
- [ ] Add debounce to search/filter inputs
- [ ] Consider pagination or infinite scroll option
- [ ] Audit bundle size and code-split where beneficial

---

## Phase 12: Polish & Refinement

**Goal**: Final touches and edge cases

### Empty States
- [ ] Add empty state to project list (with CTA to create first project)
- [ ] Add empty state to image grid (with CTA to upload)
- [ ] Add empty state to search results (helpful message)
- [ ] Add empty state to export dialog if no images

### Error States
- [ ] Add error boundary components
- [ ] Add 404 page styling
- [ ] Add error page styling (500)
- [ ] Improve API error message formatting
- [ ] Add retry buttons for failed operations

### Navigation
- [ ] Add breadcrumb navigation
- [ ] Add back button on detail pages
- [ ] Add confirmation dialogs for destructive actions
- [ ] Add unsaved changes warning on navigation

### Documentation
- [ ] Add onboarding tooltips for first-time users (optional)
- [ ] Add keyboard shortcuts documentation
- [ ] Add help icon with link to guide
- [ ] Add version number in footer

### Final Touches
- [ ] Add favicon variations (dark mode, different sizes)
- [ ] Add loading screen/splash for initial app load
- [ ] Add subtle background patterns or gradients
- [ ] Add Easter eggs or delightful details (optional)
- [ ] Final QA pass on all pages and components
- [ ] Cross-browser testing (Chrome, Firefox, Safari, Edge)

---

## Notes

- Each phase builds on the previous one
- Phases 1-2 are critical foundation work
- Phases 3-8 are core UI improvements
- Phases 9-12 are polish and optimization
- Feel free to reorder items within phases based on priority
- Mark items with ~~strikethrough~~ if deciding not to implement

## Estimated Scope

- **Phase 1-2**: Foundation (2-3 hours)
- **Phase 3-4**: Design System (3-4 hours)
- **Phase 5-6**: Animations & Feedback (2-3 hours)
- **Phase 7-8**: Enhanced Components (4-5 hours)
- **Phase 9-10**: Dark Mode & A11y (2-3 hours)
- **Phase 11-12**: Performance & Polish (3-4 hours)

**Total estimated effort**: 16-22 hours for full implementation
