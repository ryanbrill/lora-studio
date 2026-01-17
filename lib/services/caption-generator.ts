import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';
import { promises as fs } from 'fs';
import path from 'path';
import sharp from 'sharp';

// ============================================================================
// CAPTION GENERATION PROMPTS - Edit these to customize caption behavior
// ============================================================================

/**
 * Base system prompt for caption generation
 */
const BASE_SYSTEM_PROMPT = `You are an expert at creating training captions for LoRa (Low-Rank Adaptation) models used in AI image generation systems like Stable Diffusion, FLUX, and similar diffusion models.

Your captions will be used to train custom LoRa models, so accuracy and detail are critical. Focus on visual elements that the model needs to learn and reproduce.`;

/**
 * System prompt for improving existing captions
 */
const IMPROVE_CAPTION_PROMPT = `${BASE_SYSTEM_PROMPT}

Analyze the image carefully and improve the existing caption by:
- Adding missing visual details that are important for model training
- Correcting any inaccuracies in the description
- Ensuring the caption follows the specified style guidelines
- Maintaining consistency with trigger words if they appear to be intentional

Existing caption: "{{EXISTING_CAPTION}}"

Improve this caption while following the style guidelines below.

Return only the improved caption text, with no additional commentary or explanation.`;

/**
 * System prompt for generating new captions
 */
const GENERATE_CAPTION_PROMPT = `${BASE_SYSTEM_PROMPT}

Analyze the image and generate a caption following the style guidelines below.

Return only the caption text, with no additional commentary or explanation.`;

/**
 * Style-specific guidelines for caption generation
 * Optimized for three primary LoRa training use cases
 */
const CAPTION_STYLE_GUIDES = {
  'character': `Style: Character LoRa Training

Generate captions optimized for training character-consistent LoRa models. Focus on features that define the subject's identity and appearance across different contexts.

Format: Use comma-separated descriptive phrases, starting with subject identification.

Prioritize:
1. Subject type (person, character, animal) and defining characteristics
2. Facial features: face shape, eyes, nose, mouth, distinctive features, expression
3. Physical attributes: body type, height indicators, age appearance, skin tone
4. Hair: style, length, color, texture
5. Clothing and accessories: style, colors, notable items
6. Pose and body language: stance, gesture, positioning
7. Camera framing: close-up, medium shot, full body, angle (front, side, three-quarter)
8. Expression and mood conveyed by the subject
9. Background: only if it contextualizes the character

Keep descriptions objective and visual. Focus on what makes this character recognizable across different images.

Example: "character portrait, young woman, oval face shape, large brown eyes, small nose, gentle smile, shoulder-length wavy brown hair, fair skin, wearing casual white t-shirt, relaxed standing pose, arms at sides, front-facing view, neutral expression, soft natural lighting, plain background"`,

  'style': `Style: Style LoRa Training

Generate captions optimized for training artistic style LoRa models. Focus on visual and aesthetic qualities that define the artistic approach, not the subject matter.

Format: Use comma-separated phrases emphasizing technique, color, composition, and artistic elements.

Prioritize:
1. Artistic medium: digital art, oil painting, watercolor, pencil sketch, 3D render, photography style
2. Visual style: anime, realistic, impressionist, abstract, minimalist, baroque, etc.
3. Color palette: dominant colors, color relationships, saturation, temperature (warm/cool)
4. Lighting style: dramatic, soft, high contrast, low-key, rim lighting
5. Composition: symmetry, rule of thirds, centered, dynamic, balanced
6. Texture and brushwork: smooth, rough, visible strokes, blended, sharp edges
7. Line quality: bold, delicate, loose, precise, flowing
8. Mood and atmosphere: dreamy, energetic, calm, tense, nostalgic
9. Technical qualities: detail level, focus, depth, perspective

De-emphasize specific subject details; focus on HOW it's rendered, not WHAT is rendered.

Example: "digital illustration, anime style, vibrant saturated colors, cool blue and purple color scheme, dramatic side lighting with rim light, dynamic asymmetric composition, smooth gradient shading, clean crisp line art, soft glow effects, dreamy atmospheric mood, high contrast, sharp focus, cel-shaded technique"`,

  'product': `Style: Product LoRa Training

Generate captions optimized for training product LoRa models. Focus on product features, presentation, and context that showcase the item from various angles and settings.

Format: Use comma-separated phrases starting with product category and key features.

Prioritize:
1. Product category and type
2. Key visual features: shape, size indicators, design elements
3. Materials and finishes: metal, plastic, wood, matte, glossy, textured
4. Colors and patterns: primary colors, color blocking, graphics
5. Viewing angle: front view, side view, top-down, 45-degree, detail shot
6. Presentation context: white background, lifestyle setting, in-use, on table, held in hand
7. Lighting: studio lighting, natural light, dramatic shadows, soft even lighting
8. Product condition: new, pristine, weathered (if relevant)
9. Branding elements: logos, labels, packaging (if visible)
10. Scale and context: with size reference, in environment, standalone

Keep descriptions factual and focused on visual merchandising qualities.

Example: "product photography, wireless headphones, over-ear design, matte black finish with silver metal accents, circular ear cups, padded headband, side view at 45-degree angle, on white seamless background, soft studio lighting with subtle shadow, professional product shot, high detail, clean aesthetic, modern minimal design"`
};

// ============================================================================
// End of customizable prompts
// ============================================================================

// ============================================================================
// AI MODEL CONFIGURATIONS - Update these as new models are released
// ============================================================================

/**
 * OpenAI model for vision tasks
 * Current: GPT-4o (latest vision model)
 * See: https://platform.openai.com/docs/models
 */
const OPENAI_MODEL = 'gpt-5.2';

/**
 * Google Gemini model for vision tasks
 * Current: Gemini 2.0 Flash Experimental (latest with vision)
 * See: https://ai.google.dev/gemini-api/docs/models/gemini
 */
const GEMINI_MODEL = 'gemini-2.0-flash-exp';

/**
 * Anthropic Claude model for vision tasks
 * Current: Claude 3.5 Sonnet (June 2024)
 * See: https://docs.anthropic.com/en/docs/about-claude/models
 */
const CLAUDE_MODEL = 'claude-sonnet-4-5';

/**
 * Maximum image size for API submissions (to reduce token usage)
 * Images are resized in-memory before encoding to base64
 */
const MAX_IMAGE_SIZE = 384;

// ============================================================================
// End of model configurations
// ============================================================================

// Caption style types (use-case based)
export type CaptionStyle =
  | 'character'
  | 'style'
  | 'product';

// AI provider types
export type AIProvider = 'openai' | 'gemini' | 'claude';

// Generation mode
export type CaptionMode = 'generate' | 'improve';

// Configuration for caption generation
export interface CaptionGeneratorConfig {
  provider: AIProvider;
  style: CaptionStyle;
  keywords?: string[];
  mode: CaptionMode;
  existingCaption?: string;
}

// Result from caption generation
export interface CaptionResult {
  success: boolean;
  caption?: string;
  error?: string;
  tokensUsed?: number;
  provider: AIProvider;
  debugInfo?: {
    prompt?: string;
    imageSize?: string;
  };
}

// Provider API keys
export interface ProviderAPIKeys {
  openai?: string;
  gemini?: string;
  claude?: string;
}

/**
 * CaptionGenerator service for AI-powered image captioning
 */
export class CaptionGenerator {
  private openaiClient?: OpenAI;
  private geminiClient?: GoogleGenerativeAI;
  private claudeClient?: Anthropic;
  private apiKeys: ProviderAPIKeys;
  private debugMode: boolean;

  constructor(apiKeys: ProviderAPIKeys, debugMode: boolean = false) {
    this.apiKeys = apiKeys;
    this.debugMode = debugMode;

    // Initialize OpenAI client if key is provided
    if (apiKeys.openai) {
      this.openaiClient = new OpenAI({
        apiKey: apiKeys.openai,
      });
    }

    // Initialize Gemini client if key is provided
    if (apiKeys.gemini) {
      this.geminiClient = new GoogleGenerativeAI(apiKeys.gemini);
    }

    // Initialize Claude client if key is provided
    if (apiKeys.claude) {
      this.claudeClient = new Anthropic({
        apiKey: apiKeys.claude,
      });
    }
  }

  /**
   * Generate a caption for a single image
   * @param imageSource - Either a file path (string) or an image Buffer
   * @param config - Caption generation configuration
   */
  async generateCaption(
    imageSource: string | Buffer,
    config: CaptionGeneratorConfig
  ): Promise<CaptionResult> {
    try {
      // Validate provider availability
      if (config.provider === 'openai' && !this.openaiClient) {
        return {
          success: false,
          error: 'OpenAI API key not configured',
          provider: config.provider,
        };
      }

      if (config.provider === 'gemini' && !this.geminiClient) {
        return {
          success: false,
          error: 'Gemini API key not configured',
          provider: config.provider,
        };
      }

      if (config.provider === 'claude' && !this.claudeClient) {
        return {
          success: false,
          error: 'Claude API key not configured',
          provider: config.provider,
        };
      }

      // Route to appropriate provider
      switch (config.provider) {
        case 'openai':
          return await this.generateWithOpenAI(imageSource, config);
        case 'gemini':
          return await this.generateWithGemini(imageSource, config);
        case 'claude':
          return await this.generateWithClaude(imageSource, config);
        default:
          return {
            success: false,
            error: `Unknown provider: ${config.provider}`,
            provider: config.provider,
          };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: config.provider,
      };
    }
  }

  /**
   * Generate caption using OpenAI GPT-4 Vision
   */
  private async generateWithOpenAI(
    imageSource: string | Buffer,
    config: CaptionGeneratorConfig
  ): Promise<CaptionResult> {
    if (!this.openaiClient) {
      return {
        success: false,
        error: 'OpenAI client not initialized',
        provider: 'openai',
      };
    }

    try {
      // Resize image in memory to reduce token usage, then encode to base64
      // Sharp accepts both file paths (string) and Buffers
      const resizedImageBuffer = await sharp(imageSource)
        .resize(MAX_IMAGE_SIZE, MAX_IMAGE_SIZE, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({ quality: 85 })
        .toBuffer();

      const base64Image = resizedImageBuffer.toString('base64');
      const mimeType = 'image/jpeg'; // Always JPEG after resize

      // Build prompt
      const prompt = this.buildPrompt(config);

      // Get resized image dimensions for debug
      const metadata = await sharp(resizedImageBuffer).metadata();

      if (this.debugMode) {
        console.log('[OpenAI] Sending to API:', {
          model: OPENAI_MODEL,
          imageDimensions: `${metadata.width}x${metadata.height}`,
          imageSize: `${Math.round(base64Image.length / 1024)}KB (base64)`,
          promptLength: prompt.length,
        });
        console.log('[OpenAI] Full prompt:\n', prompt);
      }

      // Call OpenAI Vision API
      const response = await this.openaiClient.chat.completions.create({
        model: OPENAI_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: prompt,
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        max_completion_tokens: 500,
        temperature: 0.7,
      });

      const caption = response.choices[0]?.message?.content?.trim();

      if (!caption) {
        return {
          success: false,
          error: 'No caption generated from OpenAI',
          provider: 'openai',
        };
      }

      return {
        success: true,
        caption,
        tokensUsed: response.usage?.total_tokens,
        provider: 'openai',
        debugInfo: this.debugMode ? {
          prompt,
          imageSize: `${metadata.width}x${metadata.height}`,
        } : undefined,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'OpenAI API error',
        provider: 'openai',
      };
    }
  }

  /**
   * Generate caption using Google Gemini
   */
  private async generateWithGemini(
    imageSource: string | Buffer,
    config: CaptionGeneratorConfig
  ): Promise<CaptionResult> {
    if (!this.geminiClient) {
      return {
        success: false,
        error: 'Gemini client not initialized',
        provider: 'gemini',
      };
    }

    try {
      // Resize image in memory to reduce token usage, then encode to base64
      // Sharp accepts both file paths (string) and Buffers
      const resizedImageBuffer = await sharp(imageSource)
        .resize(MAX_IMAGE_SIZE, MAX_IMAGE_SIZE, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({ quality: 85 })
        .toBuffer();

      const base64Image = resizedImageBuffer.toString('base64');
      const mimeType = 'image/jpeg'; // Always JPEG after resize

      // Build prompt
      const prompt = this.buildPrompt(config);

      // Get resized image dimensions for debug
      const metadata = await sharp(resizedImageBuffer).metadata();

      if (this.debugMode) {
        console.log('[Gemini] Sending to API:', {
          model: GEMINI_MODEL,
          imageDimensions: `${metadata.width}x${metadata.height}`,
          imageSize: `${Math.round(base64Image.length / 1024)}KB (base64)`,
          promptLength: prompt.length,
        });
        console.log('[Gemini] Full prompt:\n', prompt);
      }

      // Get the generative model
      const model = this.geminiClient.getGenerativeModel({
        model: GEMINI_MODEL,
      });

      // Generate content with image
      const result = await model.generateContent([
        prompt,
        {
          inlineData: {
            data: base64Image,
            mimeType,
          },
        },
      ]);

      const response = await result.response;
      const caption = response.text()?.trim();

      if (!caption) {
        return {
          success: false,
          error: 'No caption generated from Gemini',
          provider: 'gemini',
        };
      }

      return {
        success: true,
        caption,
        provider: 'gemini',
        debugInfo: this.debugMode ? {
          prompt,
          imageSize: `${metadata.width}x${metadata.height}`,
        } : undefined,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Gemini API error',
        provider: 'gemini',
      };
    }
  }

  /**
   * Generate caption using Anthropic Claude
   */
  private async generateWithClaude(
    imageSource: string | Buffer,
    config: CaptionGeneratorConfig
  ): Promise<CaptionResult> {
    if (!this.claudeClient) {
      return {
        success: false,
        error: 'Claude client not initialized',
        provider: 'claude',
      };
    }

    try {
      // Resize image in memory to reduce token usage, then encode to base64
      // Sharp accepts both file paths (string) and Buffers
      const resizedImageBuffer = await sharp(imageSource)
        .resize(MAX_IMAGE_SIZE, MAX_IMAGE_SIZE, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({ quality: 85 })
        .toBuffer();

      const base64Image = resizedImageBuffer.toString('base64');
      const mediaType: 'image/jpeg' = 'image/jpeg'; // Always JPEG after resize

      // Build prompt
      const prompt = this.buildPrompt(config);

      // Get resized image dimensions for debug
      const metadata = await sharp(resizedImageBuffer).metadata();

      if (this.debugMode) {
        console.log('[Claude] Sending to API:', {
          model: CLAUDE_MODEL,
          imageDimensions: `${metadata.width}x${metadata.height}`,
          imageSize: `${Math.round(base64Image.length / 1024)}KB (base64)`,
          promptLength: prompt.length,
        });
        console.log('[Claude] Full prompt:\n', prompt);
      }

      // Call Claude API with vision
      const response = await this.claudeClient.messages.create({
        model: CLAUDE_MODEL,
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mediaType,
                  data: base64Image,
                },
              },
              {
                type: 'text',
                text: prompt,
              },
            ],
          },
        ],
      });

      const caption = response.content[0]?.type === 'text'
        ? response.content[0].text.trim()
        : null;

      if (!caption) {
        return {
          success: false,
          error: 'No caption generated from Claude',
          provider: 'claude',
        };
      }

      return {
        success: true,
        caption,
        tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
        provider: 'claude',
        debugInfo: this.debugMode ? {
          prompt,
          imageSize: `${metadata.width}x${metadata.height}`,
        } : undefined,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Claude API error',
        provider: 'claude',
      };
    }
  }

  /**
   * Build prompt based on configuration
   */
  private buildPrompt(config: CaptionGeneratorConfig): string {
    const styleGuide = this.getStyleGuide(config.style);
    const keywordsSection = config.keywords && config.keywords.length > 0
      ? `\n\nRequired keywords/tags to include naturally in the caption: ${config.keywords.join(', ')}`
      : '';

    if (config.mode === 'improve' && config.existingCaption) {
      return IMPROVE_CAPTION_PROMPT.replace('{{EXISTING_CAPTION}}', config.existingCaption)
        + '\n\n' + styleGuide + keywordsSection;
    }

    return GENERATE_CAPTION_PROMPT + '\n\n' + styleGuide + keywordsSection;
  }

  /**
   * Get style-specific guidelines
   */
  private getStyleGuide(style: CaptionStyle): string {
    return CAPTION_STYLE_GUIDES[style] || CAPTION_STYLE_GUIDES['character'];
  }

  /**
   * Generate captions for multiple images (bulk processing)
   */
  async generateBulkCaptions(
    imageSources: (string | Buffer)[],
    config: CaptionGeneratorConfig,
    onProgress?: (completed: number, total: number) => void
  ): Promise<CaptionResult[]> {
    const results: CaptionResult[] = [];
    const total = imageSources.length;

    for (let i = 0; i < imageSources.length; i++) {
      const result = await this.generateCaption(imageSources[i], config);
      results.push(result);

      // Report progress
      if (onProgress) {
        onProgress(i + 1, total);
      }

      // Add delay between requests to avoid rate limiting
      if (i < imageSources.length - 1) {
        await this.delay(1000); // 1 second delay
      }
    }

    return results;
  }

  /**
   * Delay helper for rate limiting
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Create a caption generator instance with API keys from environment variables
 * @param debugMode - Enable debug logging and image inspection
 */
export function createCaptionGenerator(debugMode: boolean = false): CaptionGenerator {
  const apiKeys: ProviderAPIKeys = {
    openai: process.env.OPENAI_API_KEY,
    gemini: process.env.GOOGLE_AI_API_KEY,
    claude: process.env.ANTHROPIC_API_KEY,
  };

  return new CaptionGenerator(apiKeys, debugMode);
}
