# LLM Photo Review Implementation Plan

## Overview
Add AI-powered photo review to LoRa Studio using Anthropic's Claude API. The system will analyze project images in batch to provide quality assessment, diversity analysis, composition feedback, and duplicate detection for optimal LoRa training datasets.

## User Requirements Summary
- **LLM Provider**: Anthropic Claude (Claude 3.5 Sonnet) - handles NSFW content appropriately
- **UI Location**: Project overview page with "Review with AI" button
- **Analysis Types**: Quality assessment, diversity analysis, composition feedback, duplicate detection
- **Review Mode**: Batch analysis (all images analyzed together for holistic recommendations)

---

## Implementation Strategy

### Phase 1: Backend Infrastructure (Database + Dependencies)

**1.1 Install Dependencies**
```bash
npm install @anthropic-ai/sdk
```

**1.2 Update Environment Configuration**
Add to `.env.local`:
```env
ANTHROPIC_API_KEY=sk-ant-api03-...
```

**1.3 Add Database Table for Caching**
Modify `/lib/db/schema.ts` to add `photoReviews` table:
```typescript
export const photoReviews = sqliteTable('photo_reviews', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  reviewData: text('review_data').notNull(), // JSON: ReviewResult
  imageCount: integer('image_count').notNull(),
  estimatedCost: real('estimated_cost'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

export type PhotoReview = typeof photoReviews.$inferSelect;
export type NewPhotoReview = typeof photoReviews.$inferInsert;
```

**1.4 Run Database Migration**
```bash
npx drizzle-kit generate
npx drizzle-kit push
```

---

### Phase 2: Type Definitions

**Create `/lib/types/photo-review.ts`**

Define comprehensive TypeScript interfaces for review results:
```typescript
export interface ReviewResult {
  projectId: string;
  imageCount: number;
  timestamp: Date;
  qualityIssues: QualityIssue[];
  diversityAnalysis: DiversityAnalysis;
  compositionSuggestions: CompositionSuggestion[];
  duplicates: DuplicateGroup[];
  summary: ReviewSummary;
}

export interface QualityIssue {
  imageId: string;
  filename: string;
  issues: Array<'blurry' | 'underexposed' | 'overexposed' | 'low_resolution' | 'poor_lighting'>;
  severity: 'low' | 'medium' | 'high';
  description: string;
}

export interface DiversityAnalysis {
  overallScore: number; // 0-100
  gaps: Array<{
    category: 'pose' | 'angle' | 'background' | 'lighting' | 'distance';
    description: string;
    suggestion: string;
  }>;
  distribution: {
    poses: Record<string, number>;
    angles: Record<string, number>;
    backgrounds: Record<string, number>;
  };
}

export interface CompositionSuggestion {
  imageId: string;
  filename: string;
  suggestions: Array<{
    type: 'crop' | 'reframe' | 'rule_of_thirds' | 'subject_focus';
    description: string;
  }>;
}

export interface DuplicateGroup {
  imageIds: string[];
  filenames: string[];
  similarity: number; // 0-100
  reason: string;
}

export interface ReviewSummary {
  overallQuality: number; // 0-100
  readinessForTraining: 'excellent' | 'good' | 'needs_work' | 'poor';
  topRecommendations: string[];
  estimatedOptimalImageCount: number;
}
```

---

### Phase 3: Service Layer (Core Logic)

**Create `/lib/services/photo-review-service.ts`**

Following the existing service pattern (like `export-builder.ts`):

**Key Components:**
- `PhotoReviewService` class with singleton export pattern
- Constructor initializes Anthropic client with API key from env
- Image preparation: resize to 768px using existing `imageProcessor`, convert to base64
- Prompt engineering: comprehensive prompt covering all 4 analysis types with LoRa training context
- Response parsing: validate and parse Claude's JSON response into `ReviewResult`
- Cost estimation: calculate tokens based on image count and size

**Critical Methods:**
```typescript
export class PhotoReviewService {
  private client: Anthropic;

  constructor() {
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  async reviewProject(projectId: string): Promise<ReviewResult>
  private async prepareImagesForReview(images: Image[]): Promise<PreparedImage[]>
  private buildPrompt(imageCount: number): string
  private parseClaudeResponse(response: string): ReviewResult
  estimateCost(imageCount: number): { cost: number; tokens: number }
}

export const photoReviewService = new PhotoReviewService();
```

**Image Optimization:**
- Use existing `ImageProcessor` to resize images to 768px max dimension
- Convert to base64 with proper MIME type
- Reduces token usage by ~70-80% while maintaining analysis quality

**Prompt Structure:**
- System message explaining LoRa training requirements
- Include all 4 analysis categories (quality, diversity, composition, duplicates)
- Specify JSON output schema with examples
- Add context about ideal dataset characteristics (15-30 images, variety in poses/angles/backgrounds)

**Cost Estimation:**
- Claude 3.5 Sonnet: $3/million input tokens, $15/million output tokens
- ~1500 tokens per 768px image
- Estimated cost: ~$0.08 for 10 images, ~$0.15 for 20 images, ~$0.38 for 50 images

---

### Phase 4: API Routes

**Create `/app/api/projects/[id]/review/route.ts`**

**POST Endpoint** - Trigger new review:
1. Fetch project and validate it exists
2. Fetch all project images
3. Check for cached review (< 24 hours old), return if found
4. Call `photoReviewService.reviewProject()`
5. Store result in `photoReviews` table
6. Return `ReviewResult` as JSON

**GET Endpoint** - Fetch latest review:
1. Query most recent review from `photoReviews` table
2. Return cached result with freshness indicator
3. Return 404 if no review exists

**Error Handling:**
- Missing API key: return 500 with helpful message
- Invalid project: return 404
- API errors: return 500 with user-friendly message
- Rate limiting: implement exponential backoff (3 retries)

**Create `/app/api/projects/[id]/review/estimate/route.ts`**

**GET Endpoint** - Calculate cost estimate:
1. Count images in project
2. Use `photoReviewService.estimateCost(imageCount)`
3. Return estimate without calling Claude API

---

### Phase 5: Frontend Components

**Create `/components/review/photo-review-dialog.tsx`**

Following the pattern from `export-dialog.tsx`:
- Client component (`'use client'`)
- Dialog with trigger (button passed as children)
- State management: `open`, `isReviewing`, `result`, `error`, `costEstimate`
- Three states: confirmation → loading → results

**Dialog Flow:**

**1. Confirmation State (Initial)**
- Show cost estimate fetched from `/api/projects/[id]/review/estimate`
- Display image count and estimated cost prominently
- Explain what will be analyzed (4 categories)
- "Start Review" button to confirm
- Cache indicator if recent review exists

**2. Loading State**
- Indeterminate progress spinner
- "Analyzing your images..." message
- Estimated time indicator
- No cancel button (reviews are fast, 10-20 seconds)

**3. Results State**
- Summary card at top showing overall score and readiness
- Tabbed interface for 4 categories:
  - **Quality** tab: list of images with issues, severity badges, delete buttons
  - **Diversity** tab: score visualization, identified gaps with suggestions
  - **Composition** tab: list of images with suggestions, links to crop editor
  - **Duplicates** tab: grouped duplicates with thumbnails, "keep one" selection

**State Management:**
```typescript
const [open, setOpen] = useState(false);
const [isReviewing, setIsReviewing] = useState(false);
const [result, setResult] = useState<ReviewResult | null>(null);
const [error, setError] = useState<string | null>(null);
const [costEstimate, setCostEstimate] = useState<number | null>(null);
```

**Create `/components/review/review-summary-card.tsx`**

Display summary at top of results:
- Overall quality score (0-100) with visual progress bar
- Training readiness badge (color-coded: excellent=green, good=blue, needs_work=yellow, poor=red)
- Top 3 recommendations as bullet list
- Estimated optimal image count

**Create `/components/review/quality-issue-card.tsx`**

For each image with quality issues:
- Thumbnail preview (link to full image)
- Filename and dimensions
- List of specific issues (blur, exposure, etc.)
- Severity badge
- Description text
- Quick action buttons (View, Delete)

**Create `/components/review/duplicate-group-card.tsx`**

For each group of duplicates:
- Show thumbnails of all images in group (2-4 typically)
- Similarity percentage
- Reason for duplicate detection
- Radio buttons to select which image to keep
- "Remove others" button

---

### Phase 6: Integration

**Modify `/app/projects/[id]/page.tsx`**

Add "Review with AI" button next to "Export Dataset" button:

```typescript
// Add import
import { PhotoReviewDialog } from '@/components/review/photo-review-dialog';

// Modify button section (lines 64-76)
<div className="flex gap-3">
  <Link href={`/projects/${id}/edit`}>
    <Button variant="outline">Edit Project</Button>
  </Link>
  {projectImages.length > 0 && (
    <>
      <PhotoReviewDialog projectId={id}>
        <Button variant="outline">Review with AI</Button>
      </PhotoReviewDialog>
      <ExportDialog
        projectId={id}
        defaultResolution={projectData.defaultResolution}
      >
        <Button>Export Dataset</Button>
      </ExportDialog>
    </>
  )}
</div>
```

Position: Between "Edit Project" and "Export Dataset" buttons.

---

## Key Technical Decisions

### 1. Why Claude 3.5 Sonnet?
- Strong vision capabilities for image analysis
- Handles NSFW content appropriately without restrictions for legitimate use
- 200K token context window supports batch analysis (20-30 images)
- Cost-effective ($3 input / $15 output per million tokens)

### 2. Why Batch Analysis?
- Provides holistic dataset context for diversity analysis
- More cost-effective than per-image analysis
- Enables duplicate detection across images
- Typical review completes in 10-20 seconds

### 3. Why Cache Results?
- Prevent redundant API calls (24-hour cache)
- Reduces costs significantly for repeated views
- Tracks review history per project
- Enables incremental reviews in future (only analyze new images)

### 4. Why Resize Images to 768px?
- Reduces token usage by ~70-80%
- Maintains sufficient detail for quality/composition analysis
- Faster API responses
- Lower costs

---

## Cost Analysis

**Per Review (estimated):**
- 10 images: $0.08
- 20 images: $0.15
- 30 images: $0.23
- 50 images: $0.38

**Monthly (100 reviews, avg 20 images):**
- Without caching: $15/month
- With 80% cache hit rate: $3/month

**User Transparency:**
- Cost estimate shown before review
- Actual cost tracked in database
- Cache status displayed ("Last reviewed 2 hours ago")

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| Missing API key | Show "API key not configured" message |
| No images in project | Disable button, tooltip: "Add at least 5 images" |
| API timeout (60s) | Show "Taking longer than expected", retry option |
| Rate limit (429) | Exponential backoff (3 retries) |
| Network error | Show retry button |
| Invalid JSON response | Fallback to "Analysis failed" message |

---

## Testing Checklist

**Backend Testing:**
- [ ] Test image preparation with various sizes/formats
- [ ] Test prompt generation
- [ ] Test with mock Claude API response
- [ ] Test caching behavior (run review twice)
- [ ] Test with missing API key
- [ ] Test with invalid project ID

**Frontend Testing:**
- [ ] Test dialog open/close flow
- [ ] Test cost estimate display
- [ ] Test loading states
- [ ] Test results display with mock data
- [ ] Test error states
- [ ] Test on mobile viewport
- [ ] Test on desktop viewport

**End-to-End Testing:**
- [ ] Review small project (5-10 images)
- [ ] Review medium project (15-20 images)
- [ ] Review large project (30+ images)
- [ ] Test with poor quality images
- [ ] Test with near-duplicate images
- [ ] Verify actual costs match estimates

---

## Critical Files to Create/Modify

**Create (8 new files):**
1. `/lib/types/photo-review.ts` - Type definitions (~100 lines)
2. `/lib/services/photo-review-service.ts` - Core service (~350 lines)
3. `/app/api/projects/[id]/review/route.ts` - Main API endpoint (~180 lines)
4. `/app/api/projects/[id]/review/estimate/route.ts` - Cost estimation (~50 lines)
5. `/components/review/photo-review-dialog.tsx` - Main dialog (~300 lines)
6. `/components/review/review-summary-card.tsx` - Summary display (~80 lines)
7. `/components/review/quality-issue-card.tsx` - Quality issues (~60 lines)
8. `/components/review/duplicate-group-card.tsx` - Duplicates (~80 lines)

**Modify (2 files):**
1. `/lib/db/schema.ts` - Add `photoReviews` table (~20 lines added)
2. `/app/projects/[id]/page.tsx` - Add review button (~10 lines added)

**Configuration:**
1. `.env.local` - Add `ANTHROPIC_API_KEY`
2. `.env.example` - Document API key requirement (optional)

---

## Implementation Order

1. **Phase 1**: Database schema + dependencies (30 min)
   - Install `@anthropic-ai/sdk`
   - Update schema with `photoReviews` table
   - Run migration

2. **Phase 2**: Type definitions (30 min)
   - Create comprehensive TypeScript interfaces
   - Ensures type safety across entire feature

3. **Phase 3**: Service layer (3-4 hours)
   - Core business logic
   - Image preparation and optimization
   - Prompt engineering
   - Response parsing
   - Most complex component

4. **Phase 4**: API routes (2 hours)
   - Review endpoint (POST/GET)
   - Estimate endpoint (GET)
   - Error handling

5. **Phase 5**: Frontend components (4-5 hours)
   - Dialog component with state management
   - Supporting components (cards)
   - Results display with tabs

6. **Phase 6**: Integration (30 min)
   - Add button to project page
   - Test end-to-end flow

**Total estimated time: 10-13 hours**

---

## Future Enhancements (Out of Scope)

- Incremental reviews (only analyze new images)
- Auto-apply composition suggestions as crops
- Bulk actions (delete all low-quality images)
- Export review as PDF/JSON
- Custom prompt templates
- Multi-model support (GPT-4 Vision, Gemini)
- Scheduled/automated reviews

---

## Security Considerations

- **API Key Security**: Stored in `.env.local` (gitignored), never exposed to client
- **Image Privacy**: Images processed server-side only, base64 encoding in memory
- **Data Retention**: Anthropic doesn't train on API data by default
- **Input Validation**: Validate project ID, image count, file types
- **Rate Limiting**: Prevent abuse with backend throttling

---

## Success Criteria

✅ Users can trigger AI review from project page
✅ Cost estimate shown before review
✅ Review completes in < 30 seconds for 20 images
✅ Results displayed in clear, actionable format
✅ Reviews cached for 24 hours
✅ Actual costs match estimates within 20%
✅ Handles NSFW content without errors
✅ Error states clearly communicated to user
