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
 */
const CAPTION_STYLE_GUIDES = {
  'training-optimized': `Style: Training-Optimized (Recommended for LoRa)

This style uses comma-separated tags and natural language tags optimized for training diffusion models (Stable Diffusion, FLUX, etc.).

Guidelines:
- Start with the main subject or concept (e.g., "portrait of a woman", "landscape photo", "product shot")
- Include specific visual attributes: pose, expression, clothing, colors, materials, textures
- Describe lighting: natural light, studio lighting, golden hour, dramatic lighting, soft lighting, etc.
- Mention composition: close-up, wide shot, from above, low angle, centered, rule of thirds
- Add environment/setting details: indoor, outdoor, urban, nature, specific locations
- Include artistic style if relevant: photorealistic, cinematic, artistic, documentary style
- Add technical photo qualities: sharp focus, bokeh, depth of field, high detail, 8k, professional
- Use descriptive but concise phrases separated by commas
- Put the most important elements first

Example: "portrait of a young woman, confident expression, looking at camera, wearing casual denim jacket, natural outdoor lighting, golden hour, soft focus background, warm color tones, shallow depth of field, professional photography, high detail"

DO NOT use hashtags, markdown formatting, or XML-style tags like <subject>. Use natural, comma-separated descriptions.`,

  'detailed': `Style: Detailed Natural Language

This style provides comprehensive, sentence-based descriptions ideal for models that benefit from natural language understanding.

Guidelines:
- Write 2-4 complete, descriptive sentences
- First sentence: Describe the main subject, action, or scene
- Second sentence: Detail the environment, setting, lighting, and atmosphere
- Additional sentences: Mention colors, textures, composition, and artistic qualities
- Use rich, descriptive language while remaining accurate
- Include spatial relationships (foreground, background, left, right)
- Describe mood and visual tone
- Be specific about materials, fabrics, surfaces, and textures

Example: "A young woman in her mid-twenties sits on a wooden bench in an urban park setting. She wears a casual denim jacket over a white t-shirt, with natural sunlight creating soft shadows across her face. The background shows blurred greenery with warm autumn colors, creating a shallow depth of field effect. The overall composition is centered with warm color grading, giving the image a cinematic, professional quality."`,

  'concise': `Style: Concise

Brief, focused captions that capture the essential elements without excessive detail.

Guidelines:
- Keep to 1-2 sentences maximum
- Focus on the primary subject and most important visual elements
- Include key attributes: subject, action, setting, lighting
- Omit minor details unless they define the image
- Use clear, direct language
- Still mention important training details like lighting and composition

Example: "Portrait of a young woman in casual attire, seated outdoors with natural lighting and warm tones."`,

  'technical': `Style: Technical Photography

Focus on photographic and technical aspects important for replicating specific camera and lighting setups.

Guidelines:
- Describe apparent camera settings: aperture (f-stop), focal length, shutter speed if motion
- Detail lighting setup: key light, fill light, rim light, light temperature, direction
- Mention lens characteristics: wide angle, telephoto, macro, focal length (e.g., 85mm, 24mm)
- Include depth of field details: shallow DoF, deep focus, bokeh quality
- Describe composition techniques: rule of thirds, leading lines, symmetry, framing
- Note image quality: sharpness, noise/grain, dynamic range, color science
- Reference photography styles: studio portrait, environmental portrait, street photography
- Include post-processing hints if obvious: color grading, contrast, saturation

Example: "Portrait captured with 85mm lens at f/2.8, creating shallow depth of field with smooth bokeh. Subject positioned using rule of thirds with key light from camera left at 45 degrees, creating subtle Rembrandt lighting. Natural golden hour illumination provides warm color temperature around 5500K. Sharp focus on eyes with gradual falloff to background. Shot composition follows environmental portrait style with subject in natural setting."`,

  'artistic': `Style: Artistic & Aesthetic

Emphasize artistic qualities, mood, visual style, and aesthetic elements relevant for creative model training.

Guidelines:
- Describe the overall aesthetic and artistic style (cinematic, editorial, fine art, etc.)
- Capture the mood and emotional tone (melancholic, joyful, mysterious, peaceful)
- Mention artistic techniques: color theory, visual harmony, contrast, texture
- Reference art movements or styles if applicable: impressionistic, minimalist, dramatic
- Describe the visual experience and atmosphere
- Include color palette descriptions: monochromatic, complementary colors, warm/cool tones
- Note artistic composition: visual balance, negative space, focal points
- Mention any stylistic processing: film look, vintage, modern, high-key, low-key

Example: "An intimate, cinematic portrait capturing a moment of genuine warmth and introspection. The composition employs a harmonious warm color palette dominated by golden and amber tones, creating a dreamlike, nostalgic atmosphere. Soft, directional lighting caresses the subject's features while the painterly background blur emphasizes the human connection. The image evokes an editorial fashion photography style with its careful attention to visual balance and emotional resonance."`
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
const OPENAI_MODEL = 'gpt-4o';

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
const CLAUDE_MODEL = 'claude-3-5-sonnet-20240620';

/**
 * Maximum image size for API submissions (to reduce token usage)
 * Images are resized in-memory before encoding to base64
 */
const MAX_IMAGE_SIZE = 384;

// ============================================================================
// End of model configurations
// ============================================================================

// Caption style types
export type CaptionStyle =
  | 'training-optimized'
  | 'detailed'
  | 'concise'
  | 'technical'
  | 'artistic';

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

  constructor(apiKeys: ProviderAPIKeys) {
    this.apiKeys = apiKeys;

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
   */
  async generateCaption(
    imagePath: string,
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
          return await this.generateWithOpenAI(imagePath, config);
        case 'gemini':
          return await this.generateWithGemini(imagePath, config);
        case 'claude':
          return await this.generateWithClaude(imagePath, config);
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
    imagePath: string,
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
      const resizedImageBuffer = await sharp(imagePath)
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
        max_tokens: 500,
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
    imagePath: string,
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
      const resizedImageBuffer = await sharp(imagePath)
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
    imagePath: string,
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
      const resizedImageBuffer = await sharp(imagePath)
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
    return CAPTION_STYLE_GUIDES[style] || CAPTION_STYLE_GUIDES['training-optimized'];
  }

  /**
   * Generate captions for multiple images (bulk processing)
   */
  async generateBulkCaptions(
    imagePaths: string[],
    config: CaptionGeneratorConfig,
    onProgress?: (completed: number, total: number) => void
  ): Promise<CaptionResult[]> {
    const results: CaptionResult[] = [];
    const total = imagePaths.length;

    for (let i = 0; i < imagePaths.length; i++) {
      const result = await this.generateCaption(imagePaths[i], config);
      results.push(result);

      // Report progress
      if (onProgress) {
        onProgress(i + 1, total);
      }

      // Add delay between requests to avoid rate limiting
      if (i < imagePaths.length - 1) {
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
 */
export function createCaptionGenerator(): CaptionGenerator {
  const apiKeys: ProviderAPIKeys = {
    openai: process.env.OPENAI_API_KEY,
    gemini: process.env.GOOGLE_AI_API_KEY,
    claude: process.env.ANTHROPIC_API_KEY,
  };

  return new CaptionGenerator(apiKeys);
}
