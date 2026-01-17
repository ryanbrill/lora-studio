# PRD: AI-Powered Auto-Caption Feature

**Version:** 1.0
**Date:** 2026-01-15
**Status:** Draft
**Owner:** [Your Name]

---

## 1. Overview

### Background
LoRa Studio currently requires users to manually write captions for all training images. This process is time-consuming, especially for large datasets with hundreds of images. Users need accurate, descriptive captions for effective LoRa model training, but creating them manually is a bottleneck in the workflow.

### Proposed Solution
Integrate AI-powered caption generation using OpenAI, Google Gemini, and Anthropic Claude APIs to automatically analyze images and generate or improve captions. This feature will be available in both project and library contexts, supporting single-image and bulk operations.

---

## 2. Goals & Objectives

### Primary Goals
1. **Reduce manual effort:** Automate caption generation for LoRa training images
2. **Improve caption quality:** Leverage state-of-the-art vision models to create detailed, accurate descriptions
3. **Maintain flexibility:** Allow users to choose AI providers and customize caption style
4. **Preserve control:** Keep users in control with confirmation dialogs and the ability to edit AI-generated captions

### Success Metrics
- 70%+ reduction in time spent captioning images (measured via user surveys)
- 80%+ of AI-generated captions accepted without modification
- Support for 3 major AI providers (OpenAI, Gemini, Claude)
- Bulk caption generation for up to 100 images in a single operation

---

## 3. User Stories

### Core Workflows

**As a LoRa trainer, I want to:**
1. Generate a caption for an uncaptioned image with one click
2. Improve an existing caption by having AI analyze the image and refine the description
3. Choose which AI provider to use for each caption generation
4. Select the LoRa type to optimize captions for my specific use case (character, style, or product)
5. Include specific keywords or tags in generated captions
6. Select multiple images and generate captions in bulk
7. Review and approve AI-generated captions before they're saved
8. Set a default AI provider in settings so I don't have to choose every time
9. Use this feature from both project detail pages and library detail pages
10. See progress when generating captions for multiple images

---

## 4. Current System Architecture

### Caption Storage
- **Project images:** `caption` field in `images` table (TEXT, nullable)
- **Library images:** `defaultCaption` field in `libraryImages` table (TEXT, nullable)

### Caption Editing UI
- **Project images:** `/components/images/image-editor.tsx` - textarea with "Save Caption" button
- **Library images:** `/components/libraries/library-image-editor.tsx` - textarea with "Save Default Caption" button

### API Endpoints
- `PATCH /api/images/[id]` - Update project image caption
- `PATCH /api/libraries/images/[imageId]` - Update library image caption

### Image Storage
- Files stored locally in `./public/uploads/projects/[projectId]/originals/`
- Library files in `./public/uploads/libraries/[libraryId]/originals/`
- Image metadata includes: width, height, fileSize, mimeType, filename

---

## 5. Feature Requirements

### 5.1 AI Provider Integration

#### Supported Providers
1. **OpenAI GPT-4 Vision** (gpt-4-vision-preview or gpt-4o)
2. **Google Gemini** (gemini-pro-vision or gemini-1.5-pro)
3. **Anthropic Claude** (claude-3-opus, claude-3-sonnet, or claude-3-haiku with vision)

#### Provider Selection
- **Global default:** Users can set a preferred provider in app settings
- **Per-request override:** Each caption generation request allows selecting a different provider via dropdown
- **API key management:** Users enter API keys in settings (stored securely, not in database)

#### Provider-Specific Features
- All providers must support image analysis and text generation
- Fallback handling: If selected provider fails, show error and allow retry with different provider
- Token/cost tracking (optional Phase 2 feature)

### 5.2 Intelligent Crop-Aware Processing

The caption generator intelligently uses cropped images when available to ensure captions describe what will actually be used in training:

#### Project Images
- **Checks for cropped version:** If a cropped image exists at `/uploads/projects/{projectId}/cropped/{imageId}-cropped.jpg`, it's used preferentially
- **Falls back to original:** If no cropped version exists, uses the original image
- **Benefit:** Captions describe the specific region the user has cropped for training

#### Library Images
- **In-memory cropping:** If `defaultCropData` exists in the database, the crop is applied in memory using Sharp
- **Crop data format:** `{x, y, width, height, zoom}` stored as JSON
- **Efficient processing:** No temporary files created, crop applied and sent directly to AI
- **Falls back to original:** If crop data is invalid or missing, uses the original image
- **Benefit:** Captions always reflect the default crop region without requiring pre-generated files

This ensures that captions accurately describe what the LoRa model will be trained on, especially important for character LoRas where tight facial crops are common.

### 5.3 Caption Generation Modes

#### Mode 1: Generate Caption (New Caption)
- **Trigger:** User clicks "Generate Caption" button
- **Behavior:**
  - Send image (or cropped region) to selected AI provider with generation prompt
  - Populate textarea with generated caption (don't auto-save)
  - Show "Save Caption" button to confirm
  - If caption field is not empty, show warning: "This will replace existing caption. Continue?"

#### Mode 2: Improve Caption (Refine Existing)
- **Trigger:** User clicks "Improve Caption" button
- **Requirements:** Caption field must not be empty (button disabled if empty)
- **Behavior:**
  - Send both image (or cropped region) AND existing caption to AI provider
  - AI analyzes image and improves/refines the existing caption
  - Show preview of improved caption in modal/dialog
  - User can accept (replaces caption) or cancel (keeps original)
  - Confirmation required before saving

### 5.4 Customization Options

#### LoRa Type Selection
Dropdown with use-case-based options optimized for specific LoRa training scenarios:
- **Character** (default) - Optimized for character-consistent LoRa models. Focuses on subject identity, facial features, physical attributes, expressions, poses, and recognizable characteristics across different contexts.
- **Style** - Optimized for artistic style LoRa models. Focuses on artistic medium, visual aesthetic, color palette, composition, texture, lighting style, and mood rather than subject matter.
- **Product** - Optimized for product LoRa models. Focuses on product features, materials, angles, presentation context, and visual merchandising qualities.

#### Keyword/Tag Inclusion
- Text input field labeled "Required Keywords/Tags (comma-separated)"
- Example placeholder: "portrait, soft lighting, outdoor"
- AI must include these keywords naturally in the generated caption
- If keywords can't be naturally incorporated, append them as comma-separated tags at end

#### Caption Length (future enhancement)
- Not included in Phase 1
- Could add in Phase 2: Short (1 sentence), Medium (2-3 sentences), Long (paragraph)

### 5.5 Bulk Caption Generation

#### Selection & Trigger
- **Project context:** Users can select multiple images in `<ImageGridWithSelection>` component
- **Library context:** Add selection mode to `<SortableLibraryGrid>` component (similar to project grid)
- **Trigger:** "Generate Captions" button appears in selection toolbar when images are selected
- **Modal/Dialog:** Opens caption generation settings dialog with provider selection, style, keywords

#### Processing Flow
1. User selects multiple images (up to 100 per batch)
2. Clicks "Generate Captions" in toolbar
3. Dialog opens with:
   - Provider selection dropdown (defaults to user's preferred provider)
   - Caption style dropdown
   - Keywords input field
   - "Generate for [N] images" button
4. User confirms, processing begins
5. Progress indicator shows: "Generating captions: 5/20 completed"
6. Each image processed sequentially (to avoid rate limits)
7. Results shown in review dialog:
   - Grid/list view of all images with generated captions
   - Each entry shows thumbnail + generated caption
   - User can edit any caption before bulk save
   - Checkboxes to select which captions to save
   - "Save Selected" and "Cancel" buttons

#### Error Handling
- If any image fails, mark it as "Failed" but continue processing others
- Show error count at end: "18/20 succeeded, 2 failed"
- Allow retry for failed images
- Don't block entire batch if one image fails

#### Overwrite Protection
- For images with existing captions:
  - Mark with "⚠️ Has existing caption" badge
  - Uncheck by default (user must opt-in to overwrite)
  - Show confirmation: "X images have existing captions. Overwrite?"

### 5.6 UI/UX Design

#### Image Editor (Single Image Context)

**Location:** Below the caption textarea in both:
- `/components/images/image-editor.tsx` (project images)
- `/components/libraries/library-image-editor.tsx` (library images)

**Layout:**
```
┌─────────────────────────────────────────────────┐
│ Caption                                         │
│ ┌─────────────────────────────────────────────┐ │
│ │ [Existing or new caption text...]           │ │
│ │                                             │ │
│ │                                             │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│ AI Caption Assistant                            │
│ ┌─────────────────┬────────────────────────────┐│
│ │ Provider: ▼     │ Style: ▼ Training-optimized││
│ └─────────────────┴────────────────────────────┘│
│ Keywords (optional): [                        ] │
│ [🤖 Generate Caption] [✨ Improve Caption]      │
│                                                 │
│ [Save Caption]                                  │
└─────────────────────────────────────────────────┘
```

**Interaction States:**
- "Improve Caption" button disabled if caption is empty
- "Generate Caption" shows warning if overwriting existing caption
- Loading spinner on buttons during API call
- Success/error toast notifications

#### Bulk Caption Dialog

**Trigger:** Click "Generate Captions" in selection toolbar

**Dialog Structure:**
```
┌───────────────────────────────────────────────────┐
│ Generate Captions for 15 Images                  │
├───────────────────────────────────────────────────┤
│                                                   │
│ AI Provider:                                      │
│ ┌───────────────────────────────────────────────┐ │
│ │ Claude (Your Default)                       ▼ │ │
│ └───────────────────────────────────────────────┘ │
│                                                   │
│ Caption Style:                                    │
│ ┌───────────────────────────────────────────────┐ │
│ │ Training-optimized                          ▼ │ │
│ └───────────────────────────────────────────────┘ │
│                                                   │
│ Required Keywords (optional):                     │
│ ┌───────────────────────────────────────────────┐ │
│ │ portrait, outdoor, natural light              │ │
│ └───────────────────────────────────────────────┘ │
│                                                   │
│ ⚠️ 3 images have existing captions               │
│ [ ] Overwrite existing captions                  │
│                                                   │
│               [Cancel] [Generate Captions]        │
└───────────────────────────────────────────────────┘
```

#### Results Review Dialog (Bulk Processing)

**Shown after batch processing completes:**

```
┌────────────────────────────────────────────────────┐
│ Review Generated Captions (18/20 successful)      │
├────────────────────────────────────────────────────┤
│                                                    │
│ [✓] [Thumbnail] "A portrait of a person outdoors  │
│                  with soft natural lighting..."    │
│                 [Edit]                             │
│                                                    │
│ [✓] [Thumbnail] "Close-up shot of hands holding   │
│                  a camera with shallow depth..."   │
│                 [Edit]                             │
│                                                    │
│ [✗] [Thumbnail] ❌ Failed: API rate limit exceeded │
│                 [Retry]                            │
│                                                    │
│ ... (scrollable list)                              │
│                                                    │
│ [Select All] [Clear] [Save 17 Captions] [Cancel]  │
└────────────────────────────────────────────────────┘
```

### 5.7 Settings/Preferences

#### New Settings Page Section: "AI Caption Settings"

**Location:** Create or extend `/app/settings/page.tsx`

**Settings:**
1. **Default AI Provider**
   - Dropdown: OpenAI / Gemini / Claude
   - Default: Claude

2. **API Keys** (secure input fields)
   - OpenAI API Key: `sk-...` (masked input)
   - Google AI API Key: `...` (masked input)
   - Anthropic API Key: `sk-ant-...` (masked input)
   - Storage: Environment variables or secure local storage (NOT in SQLite)

3. **Default LoRa Type**
   - Dropdown: Character / Style / Product
   - Default: Character

4. **Bulk Processing**
   - Max images per batch: Number input (default: 100, max: 500)
   - Rate limit delay: Milliseconds between requests (default: 1000ms)

---

## 6. Technical Implementation

### 6.1 New API Routes

#### `POST /api/caption/generate`
**Purpose:** Generate caption for a single image

**Request Body:**
```typescript
{
  imageId: string;           // Project image ID or library image ID
  imageType: 'project' | 'library';
  provider: 'openai' | 'gemini' | 'claude';
  style: 'character' | 'style' | 'product';
  keywords?: string[];       // Optional keywords to include
  existingCaption?: string;  // For improve mode
  mode: 'generate' | 'improve';
}
```

**Response:**
```typescript
{
  success: boolean;
  caption?: string;
  error?: string;
  tokensUsed?: number;      // Optional usage stats
}
```

**Implementation:**
1. Validate request body
2. Fetch image from database (get file path)
3. Read image file from disk
4. Convert to base64 or appropriate format for API
5. Build prompt based on mode and style
6. Call selected provider's API
7. Parse response and extract caption
8. Return caption (don't save to DB - let client decide)

#### `POST /api/caption/generate-bulk`
**Purpose:** Generate captions for multiple images

**Request Body:**
```typescript
{
  imageIds: string[];        // Array of image IDs
  imageType: 'project' | 'library';
  provider: 'openai' | 'gemini' | 'claude';
  style: string;
  keywords?: string[];
}
```

**Response:** (Streaming or chunked)
```typescript
{
  results: Array<{
    imageId: string;
    success: boolean;
    caption?: string;
    error?: string;
  }>;
}
```

**Implementation:**
1. Process images sequentially (avoid rate limits)
2. Add delay between requests (configurable)
3. Use streaming/chunked response to send results as they complete
4. Continue processing even if individual images fail
5. Return aggregated results

### 6.2 New Service Layer

#### `/lib/services/caption-generator.ts`

**Responsibilities:**
- Abstract interface for caption generation
- Provider-specific implementations
- Image preprocessing (resize if too large, format conversion)
- Prompt engineering
- Error handling and retries

**Core Interface:**
```typescript
interface CaptionGeneratorConfig {
  provider: 'openai' | 'gemini' | 'claude';
  style: CaptionStyle;
  keywords?: string[];
  mode: 'generate' | 'improve';
  existingCaption?: string;
}

interface CaptionResult {
  success: boolean;
  caption?: string;
  error?: string;
  tokensUsed?: number;
}

class CaptionGenerator {
  async generateCaption(
    imagePath: string,
    config: CaptionGeneratorConfig
  ): Promise<CaptionResult>;

  async generateBulkCaptions(
    imagePaths: string[],
    config: CaptionGeneratorConfig,
    onProgress?: (completed: number, total: number) => void
  ): Promise<CaptionResult[]>;
}
```

**Provider Implementations:**
- `OpenAICaptionProvider` - Uses OpenAI Vision API
- `GeminiCaptionProvider` - Uses Google Generative AI API
- `ClaudeCaptionProvider` - Uses Anthropic Messages API with vision

### 6.3 Prompt Engineering

#### Base Prompt Template
```
You are an expert at creating training captions for LoRa (Low-Rank Adaptation) models used in AI image generation systems like Stable Diffusion and FLUX.

Your captions will be used to train custom LoRa models, so accuracy and detail are critical. Focus on visual elements that the model needs to learn and reproduce.

LoRa Type Options:
- character: Focus on subject identity, facial features, physical attributes, expressions, poses, and recognizable characteristics
- style: Focus on artistic medium, visual aesthetic, color palette, composition, texture, and mood
- product: Focus on product features, materials, angles, presentation context, and visual merchandising qualities

{if keywords provided}
Required keywords to include: {keywords}
{end if}

{if mode === 'improve'}
Existing caption: "{existingCaption}"
Improve this caption by analyzing the image and making it more accurate and descriptive while following the {style} guidelines.
{end if}

Return only the caption text, with no additional commentary or explanation.
```

### 6.4 Frontend Components

#### New Components

**`/components/caption/ai-caption-controls.tsx`**
- Renders AI provider dropdown, style selector, keywords input
- "Generate" and "Improve" buttons
- Loading states
- Integrates with both project and library image editors

**`/components/caption/bulk-caption-dialog.tsx`**
- Modal dialog for bulk caption settings
- Provider/style/keyword configuration
- Overwrite warnings for existing captions
- Initiates bulk processing

**`/components/caption/caption-results-dialog.tsx`**
- Displays results from bulk generation
- Editable caption fields
- Checkboxes for selective saving
- Success/failure indicators
- Retry functionality for failed items

**`/components/settings/ai-settings.tsx`**
- Settings section for AI caption configuration
- API key management (masked inputs)
- Default provider and style selection
- Bulk processing limits

#### Modified Components

**`/components/images/image-editor.tsx`**
- Add `<AICaptionControls>` component below caption textarea
- Wire up generate/improve actions
- Handle caption updates from AI

**`/components/libraries/library-image-editor.tsx`**
- Same as above, but for library context

**`/components/images/image-grid-with-selection.tsx`**
- Add "Generate Captions" button to selection toolbar
- Show when 1+ images selected
- Opens bulk caption dialog

**`/components/libraries/sortable-library-grid.tsx`**
- Add selection mode (similar to project grid)
- Add "Generate Captions" button to toolbar
- Opens bulk caption dialog

### 6.5 Database Schema Changes

#### New Table: `aiCaptionSettings`
```sql
CREATE TABLE aiCaptionSettings (
  id TEXT PRIMARY KEY,
  userId TEXT, -- For future multi-user support, nullable for now
  defaultProvider TEXT CHECK(defaultProvider IN ('openai', 'gemini', 'claude')),
  defaultStyle TEXT,
  maxBatchSize INTEGER DEFAULT 100,
  rateLimit INTEGER DEFAULT 1000, -- milliseconds between requests
  createdAt TEXT DEFAULT (datetime('now')),
  updatedAt TEXT DEFAULT (datetime('now'))
);
```

**Note:** API keys should NOT be stored in database. Use:
- Environment variables (`.env.local`)
- Or encrypted browser localStorage (for desktop app)
- Or OS keychain (for native app)

#### New Table: `captionHistory` (Optional - Phase 2)
```sql
CREATE TABLE captionHistory (
  id TEXT PRIMARY KEY,
  imageId TEXT NOT NULL,
  imageType TEXT CHECK(imageType IN ('project', 'library')),
  provider TEXT,
  generatedCaption TEXT,
  wasAccepted INTEGER DEFAULT 0, -- boolean
  createdAt TEXT DEFAULT (datetime('now'))
);
```

**Purpose:** Track which AI-generated captions were accepted/rejected for analytics

### 6.6 Environment Variables

#### `.env.local` (or `.env`)
```bash
# AI Provider API Keys
OPENAI_API_KEY=sk-...
GOOGLE_AI_API_KEY=...
ANTHROPIC_API_KEY=sk-ant-...

# Rate limiting (optional)
AI_CAPTION_RATE_LIMIT_MS=1000
AI_CAPTION_MAX_RETRIES=3
```

**Security Considerations:**
- Never commit `.env.local` to version control
- Add to `.gitignore`
- For production, use secure secret management (environment variables, Vercel env vars, etc.)

---

## 7. Implementation Phases

### Phase 1: Core Single-Image Generation (MVP) ✅ COMPLETED
**Estimated Scope:** 3-5 days

**Deliverables:**
- [x] Backend: `POST /api/caption/generate` endpoint
- [x] Service layer: `CaptionGenerator` with OpenAI provider only
- [x] Component: `<AICaptionControls>` (basic version)
- [x] Integration: Add controls to project image editor
- [x] Settings: API key input for OpenAI in settings page
- [x] Prompt engineering: Basic "generate" mode with character/style/product options

**Acceptance Criteria:**
- ✅ Users can generate captions for single project images using OpenAI
- ✅ Generated captions populate textarea (not auto-saved)
- ✅ Users can edit before saving
- ✅ Error handling for API failures

### Phase 2: Multi-Provider & Improve Mode ✅ COMPLETED
**Estimated Scope:** 2-3 days

**Deliverables:**
- [x] Add Gemini provider implementation (gemini-2.0-flash-exp)
- [x] Add Claude provider implementation (claude-3-5-sonnet-20241022)
- [x] Implement "Improve Caption" mode
- [x] Add provider selection dropdown to UI
- [x] Add confirmation dialog for overwrite warnings
- [x] Settings: API keys for all providers
- [x] Update to latest vision models: GPT-4o, Gemini 2.0, Claude 3.5 Sonnet

**Acceptance Criteria:**
- ✅ Users can choose between OpenAI GPT-4o, Google Gemini 2.0, and Anthropic Claude 3.5
- ✅ "Improve" mode refines existing captions
- ✅ Confirmation required before overwriting existing captions

### Phase 3: Use-Case Optimization & Keyword Customization ✅ COMPLETED
**Estimated Scope:** 2 days

**Deliverables:**
- [x] Implement 3 use-case-based caption styles (character, style, product) with tailored prompts
- [x] Add LoRa type selector dropdown to UI
- [x] Add keywords input field
- [x] Update prompt templates to incorporate use-case optimization and keywords
- [x] Write modern 2026 vision model prompts for each LoRa type
- [x] Settings: Default LoRa type preference

**Acceptance Criteria:**
- ✅ Users can select LoRa type (character, style, product)
- ✅ Users can specify required keywords
- ✅ AI incorporates keywords naturally into captions
- ✅ Captions are optimized for each specific LoRa training use case

### Phase 4: Library Image Support ✅ COMPLETED
**Estimated Scope:** 1-2 days

**Deliverables:**
- [x] Extend API to support `imageType: 'library'`
- [x] Add `<AICaptionControls>` to library image editor
- [x] Update caption saving logic for `defaultCaption` field

**Acceptance Criteria:**
- ✅ Feature works identically in library context
- ✅ Captions save to `defaultCaption` field for library images

### Phase 5: Bulk Caption Generation
**Estimated Scope:** 4-5 days

**Deliverables:**
- [ ] Backend: `POST /api/caption/generate-bulk` endpoint
- [ ] Component: `<BulkCaptionDialog>`
- [ ] Component: `<CaptionResultsDialog>`
- [ ] Add selection toolbar button to project grid
- [ ] Add selection mode to library grid
- [ ] Implement progress tracking and streaming responses
- [ ] Rate limiting and error recovery

**Acceptance Criteria:**
- Users can select multiple images and generate captions in bulk
- Progress indicator shows real-time status
- Results dialog allows review and selective saving
- Failed images can be retried individually
- Existing captions protected by default (opt-in to overwrite)

### Phase 6: Polish & Analytics (Optional)
**Estimated Scope:** 2-3 days

**Deliverables:**
- [ ] Caption history tracking (`captionHistory` table)
- [ ] Usage analytics dashboard (captions generated, acceptance rate, provider usage)
- [ ] Token/cost tracking and display
- [ ] Keyboard shortcuts for generate/improve actions
- [ ] Batch processing optimizations (parallel requests with rate limiting)

---

## 8. Security & Privacy Considerations

### API Key Security
- **Never store API keys in database** (plaintext or hashed)
- Use environment variables for server-side keys
- For client-side (desktop app), use OS keychain or encrypted storage
- Mask API keys in UI (show only last 4 characters)
- Allow users to delete/rotate keys

### Image Privacy
- Images sent to third-party AI providers (OpenAI, Google, Anthropic)
- **User consent required:** Add disclaimer in settings: "Images will be sent to [Provider] for analysis"
- Consider adding opt-in checkbox: "I understand my images will be processed by third-party AI services"
- Review each provider's data retention policies
- For sensitive images, recommend users use local-only captioning tools

### Rate Limiting & Cost Control
- Implement server-side rate limiting to prevent abuse
- Track API usage per session/day
- Add cost estimation (optional) based on token usage
- Allow users to set max batch size to control costs
- Implement exponential backoff for retries

### Error Handling
- Don't expose API keys in error messages
- Generic error messages for users, detailed logs server-side
- Handle network failures gracefully
- Timeout protection for long-running requests (30s max per image)

---

## 9. Testing Strategy

### Unit Tests
- [ ] Prompt generation for each style
- [ ] Keyword incorporation logic
- [ ] Provider API call mocking
- [ ] Error handling and retries

### Integration Tests
- [ ] End-to-end caption generation flow
- [ ] Bulk processing with mixed success/failure scenarios
- [ ] Provider fallback logic
- [ ] Database updates for saved captions

### Manual Testing Checklist
- [ ] Generate caption for uncaptioned image
- [ ] Generate caption for captioned image (verify warning)
- [ ] Improve existing caption
- [ ] Cancel improvement (verify original preserved)
- [ ] Switch between providers (verify different results)
- [ ] Test each caption style
- [ ] Include keywords in generation
- [ ] Bulk generate for 10+ images
- [ ] Bulk generate with some failures
- [ ] Review and selectively save bulk results
- [ ] Verify library image captioning works identically
- [ ] Test with various image formats (JPEG, PNG, WebP, HEIC)
- [ ] Test with large images (verify resizing/compression)
- [ ] API key validation and error messages
- [ ] Settings persistence

---

## 10. Dependencies & Prerequisites

### NPM Packages
```json
{
  "openai": "^4.x",           // OpenAI SDK
  "@google/generative-ai": "^0.1.x", // Google Gemini SDK
  "@anthropic-ai/sdk": "^0.x", // Anthropic Claude SDK
  "zod": "^3.x"               // Already installed - for validation
}
```

### API Accounts Required
- OpenAI account + API key (with vision model access)
- Google AI account + API key (Gemini access)
- Anthropic account + API key (Claude 3 access)

### System Requirements
- Node.js 18+ (for native fetch support)
- File system access to read image files
- Sufficient disk space for temporary image processing

---

## 11. Open Questions & Future Enhancements

### Open Questions
1. Should we cache generated captions to avoid re-generating for the same image?
2. Do we need undo/redo for caption changes?
3. Should users be able to compare captions from different providers side-by-side?
4. Do we want to support custom prompt templates (advanced users)?

### Future Enhancements (Post-V1)
1. **Local captioning:** Integrate local vision models (e.g., LLaVA, BLIP) for privacy
2. **Caption templates:** Save and reuse custom caption formats
3. **Batch export:** Export all captions as CSV or JSON
4. **A/B testing:** Compare captions from multiple providers for same image
5. **Caption quality scoring:** Rate and track caption quality
6. **Multi-language support:** Generate captions in different languages
7. **Custom fine-tuned models:** Train provider models on user's caption style
8. **Voice input:** Dictate keywords or caption improvements
9. **Caption suggestions:** Show 3 variations, let user pick best one

---

## 12. Appendix

### Example Generated Captions

**Character LoRa Style:**
```
character portrait, young woman, oval face shape, large brown eyes, small nose, gentle smile,
shoulder-length wavy brown hair, fair skin, wearing casual denim jacket over white t-shirt,
relaxed standing pose, front-facing view, looking at camera, neutral pleasant expression,
soft natural lighting, outdoor setting, golden hour warm tones, blurred background
```

**Style LoRa Style:**
```
digital photography, portrait composition, cinematic aesthetic, warm color grading with golden
and amber tones, soft diffused natural lighting with golden hour quality, shallow depth of field
with smooth bokeh, high contrast with preserved shadow detail, rule of thirds composition,
environmental portrait style, editorial fashion photography approach, film-like color science,
professional retouching, intimate mood
```

**Product LoRa Style:**
```
product photography, denim jacket, casual fashion item, medium blue wash denim, silver metal
buttons, front view, worn by model in lifestyle context, outdoor natural setting, soft natural
lighting with golden hour warmth, styled with white t-shirt, relaxed fit cut, high quality fabric
texture visible, professional lifestyle photography, authentic presentation, fashion editorial style
```

### Provider Comparison

| Feature | OpenAI GPT-4o | Google Gemini 2.0 | Anthropic Claude 3.5 |
|---------|---------------|-------------------|----------------------|
| Model | gpt-4o | gemini-2.0-flash-exp | claude-3-5-sonnet-20240620 |
| Image Size Limit | 20MB | 20MB | 5MB |
| Supported Formats | JPEG, PNG, WebP, GIF | JPEG, PNG, WebP | JPEG, PNG, WebP, GIF |
| Context Window | 128K tokens | 1M tokens | 200K tokens |
| Pricing (per 1K tokens) | $0.005 | Free (rate limited) | $0.003 |
| Response Quality | Excellent | Excellent | Excellent |
| Speed | Fast | Very Fast | Medium |
| Status | ✅ Implemented | ✅ Implemented | ✅ Implemented |

---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 2.1 | 2026-01-16 | Added intelligent crop-aware caption generation: Project images use pre-generated cropped versions when available; Library images apply defaultCropData crops in memory before sending to AI. Captions now focus on the user's intended crop area for all image types. |
| 2.0 | 2026-01-16 | **Major Update**: Replaced generic style options (training-optimized, detailed, concise, technical, artistic) with use-case-based options (character, style, product). Rewrote all caption generation prompts using 2026 best practices for vision models, with targeted optimization for each LoRa training scenario. |
| 1.3 | 2026-01-15 | Added in-memory image resizing to 384x384 before API submission to reduce token usage |
| 1.2 | 2026-01-15 | Extracted model IDs to constants at top of file for easy updates as new models are released |
| 1.1 | 2026-01-15 | Updated prompts with LoRa-specific training guidance, moved to top of file for easy editing |
| 1.0 | 2026-01-15 | Initial draft based on user requirements and codebase exploration |

---

## Approval

- [ ] Product Owner Review
- [ ] Engineering Review
- [ ] Design Review
- [ ] Security Review
- [ ] Ready for Implementation
