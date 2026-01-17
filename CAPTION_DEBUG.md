# Caption Generation Debug Guide

This guide explains how to verify and test the AI caption generation system, including seeing exactly what images and prompts are being sent to the AI providers.

## Quick Start

1. Go to **Settings** → Toggle **"Caption Debug Mode"** ON
2. Open **Browser DevTools** (F12) → Go to **Console** tab
3. Generate a caption on any image
4. Watch the detailed logs and check `/debug-captions/` for saved images

## Enable Debug Mode

Debug mode is controlled via the Settings page UI:

1. Navigate to **Settings** (from the main menu or `/settings`)
2. Scroll to the **Debug Settings** section
3. Toggle **"Caption Debug Mode"** to ON
4. No restart needed - changes take effect immediately!

**Note:** The setting is stored in your browser's localStorage and persists across sessions.

## What Debug Mode Shows

When debug mode is enabled, you'll see detailed logging in:
- **Browser DevTools Console** (F12 → Console tab) - Client-side logs
- **Terminal/Server Console** - Server-side logs with full details

### 1. **Request Information**
```
=== CAPTION GENERATION DEBUG ===
Request: {
  imageId: 'abc123...',
  imageType: 'project' | 'library',
  provider: 'openai' | 'gemini' | 'claude',
  style: 'character' | 'style' | 'product',
  mode: 'generate' | 'improve',
  keywords: ['keyword1', 'keyword2']
}
```

### 2. **Image Processing Details**

#### For Project Images:
```
Project image: {
  imageId: 'abc123...',
  projectId: 'xyz789...',
  useCroppedVersion: true,  // or false
  imagePath: './public/uploads/projects/.../cropped/abc123-cropped.jpg',
  dimensions: '2048x1536',
  existingCaption: 'Yes' | 'No'
}
```

#### For Library Images with Crop:
```
Library image with crop: {
  imageId: 'abc123...',
  libraryId: 'xyz789...',
  originalPath: './public/uploads/libraries/.../originals/abc123-original.jpg',
  cropData: {
    x: 100,
    y: 150,
    width: 800,
    height: 600
  },
  originalDimensions: '2048x1536',
  existingCaption: 'Yes' | 'No'
}

Cropped in memory: {
  croppedDimensions: '800x600'
}
```

#### For Library Images without Crop:
```
Library image without crop: {
  imageId: 'abc123...',
  libraryId: 'xyz789...',
  originalPath: './public/uploads/libraries/.../originals/abc123-original.jpg',
  dimensions: '2048x1536',
  existingCaption: 'Yes' | 'No'
}
```

### 3. **AI Provider Details**
```
[OpenAI] Sending to API: {
  model: 'gpt-5.2',
  imageDimensions: '384x384',  // After resizing
  imageSize: '45KB (base64)',
  promptLength: 1250
}

[OpenAI] Full prompt:
You are an expert at creating training captions for LoRa (Low-Rank Adaptation) models...
[full prompt text shown here]
```

### 4. **Caption Result**
```
Caption result: {
  success: true,
  captionLength: 156,
  tokensUsed: 1234,
  caption: 'character portrait, young woman, oval face shape...'
}
=== END DEBUG ===
```

## Inspecting Debug Images

Debug mode also saves copies of the images being sent to the AI providers:

**Location:** `./public/debug-captions/`

**Files created:**
- `{imageId}-original.jpg` - Original project image (if no crop exists)
- `{imageId}-cropped.jpg` - Pre-generated cropped project image
- `{imageId}-library-original.jpg` - Library image without crop
- `{imageId}-library-cropped.jpg` - Library image with in-memory crop applied

**Access them in your browser:**
```
http://localhost:3000/debug-captions/{imageId}-cropped.jpg
```

## Testing Steps

### Test 1: Project Image with Crop
1. Enable debug mode in Settings
2. Open browser DevTools Console (F12)
3. Navigate to a project image that has a crop
3. Click "Generate Caption"
4. Check terminal for:
   - ✅ `useCroppedVersion: true`
   - ✅ Cropped image path being used
5. Check `./public/debug-captions/` for saved cropped image
6. Verify the caption describes the cropped area

### Test 2: Project Image without Crop
1. Navigate to a project image that hasn't been cropped
2. Click "Generate Caption"
3. Check terminal for:
   - ✅ `useCroppedVersion: false`
   - ✅ Original image path being used
4. Check `./public/debug-captions/` for saved original image

### Test 3: Library Image with Default Crop
1. Navigate to a library image that has `defaultCropData` set
2. Click "Generate Caption"
3. Check terminal for:
   - ✅ "Library image with crop"
   - ✅ Crop coordinates displayed
   - ✅ "Cropped in memory" with new dimensions
4. Check `./public/debug-captions/` for `*-library-cropped.jpg`
5. Compare with original to verify crop was applied correctly

### Test 4: Library Image without Crop
1. Navigate to a library image without crop data
2. Click "Generate Caption"
3. Check terminal for:
   - ✅ "Library image without crop"
   - ✅ Original path being used
4. Check `./public/debug-captions/` for `*-library-original.jpg`

### Test 5: Compare Prompts Between Styles
1. Generate caption with style: "character"
2. Copy the full prompt from terminal
3. Switch to style: "style"
4. Generate again
5. Compare the prompts - verify they have different guidelines

### Test 6: Verify Image Resizing
1. Use a large image (e.g., 4000x3000)
2. Check terminal for:
   - ✅ `imageDimensions: '384x...'` (after resizing)
   - ✅ Reasonable base64 size (usually 40-60KB)
3. Open debug image - verify it's 384px on longest side

## Understanding the Prompt

The full prompt shown in debug mode includes:

1. **Base system prompt** - Explains the LoRa training context
2. **Style-specific guidelines** - Different for character/style/product
3. **Keywords section** - If you provided keywords
4. **Existing caption** - If in "improve" mode

Example structure:
```
You are an expert at creating training captions for LoRa models...

Style: Character LoRa Training

Format: Use comma-separated descriptive phrases...

Prioritize:
1. Subject type and defining characteristics
2. Facial features: face shape, eyes, nose...
[...rest of guidelines...]

Required keywords to include: portrait, natural light

Return only the caption text, with no additional commentary.
```

## Troubleshooting

### Debug images not saving
- Check that `./public/debug-captions/` directory exists and is writable
- Look for error messages in terminal: `[DEBUG] Failed to save debug image`

### No debug output in console
- Verify the toggle is ON in Settings → Debug Settings
- Check **both** browser DevTools Console (F12) and terminal/server console
- Try toggling OFF and ON again
- Hard refresh the page (Ctrl+Shift+R or Cmd+Shift+R)

### Crop not being applied
- For project images: Check if cropped file exists at expected path
- For library images: Verify `defaultCropData` exists in database
- Look for "Error applying crop to library image" in console

### Prompt looks wrong
- Compare with `/lib/services/caption-generator.ts` lines 48-129
- Check that the correct style is being selected
- Verify keywords are being passed correctly

### Debug mode keeps resetting
- Check if your browser is clearing localStorage on exit
- Some privacy modes/extensions clear localStorage automatically
- Toggle stays ON only in the current browser (not synced across devices)

## Disable Debug Mode

When finished testing:

1. Go back to **Settings**
2. Toggle **"Caption Debug Mode"** to OFF
3. Debug logging and image saving will stop immediately

## Performance Impact

Debug mode has minimal performance impact:
- **Logging:** Negligible
- **Image saving:** ~10-20ms per image (async)
- **Metadata extraction:** ~5ms per image

Safe to use during development, but disable for production.
