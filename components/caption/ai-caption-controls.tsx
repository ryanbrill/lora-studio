'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

type AIProvider = 'openai' | 'gemini' | 'claude';
type CaptionStyle = 'training-optimized' | 'detailed' | 'concise' | 'technical' | 'artistic';
type ImageType = 'project' | 'library';

interface AICaptionControlsProps {
  imageId: string;
  imageType: ImageType;
  currentCaption: string;
  onCaptionGenerated: (caption: string) => void;
  onError: (error: string) => void;
}

export function AICaptionControls({
  imageId,
  imageType,
  currentCaption,
  onCaptionGenerated,
  onError,
}: AICaptionControlsProps) {
  const [provider, setProvider] = useState<AIProvider>('openai');
  const [style, setStyle] = useState<CaptionStyle>('training-optimized');
  const [keywords, setKeywords] = useState('');
  const [generating, setGenerating] = useState(false);
  const [improving, setImproving] = useState(false);

  const handleGenerate = async () => {
    // Warn if overwriting existing caption
    if (currentCaption.trim()) {
      const confirmed = confirm(
        'This will replace the existing caption. Continue?'
      );
      if (!confirmed) return;
    }

    setGenerating(true);
    onError(''); // Clear any existing errors

    try {
      const keywordArray = keywords
        .split(',')
        .map((k) => k.trim())
        .filter((k) => k.length > 0);

      const response = await fetch('/api/caption/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageId,
          imageType,
          provider,
          style,
          keywords: keywordArray.length > 0 ? keywordArray : undefined,
          mode: 'generate',
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate caption');
      }

      onCaptionGenerated(data.caption);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to generate caption');
    } finally {
      setGenerating(false);
    }
  };

  const handleImprove = async () => {
    if (!currentCaption.trim()) {
      onError('Cannot improve an empty caption. Generate one first.');
      return;
    }

    setImproving(true);
    onError(''); // Clear any existing errors

    try {
      const keywordArray = keywords
        .split(',')
        .map((k) => k.trim())
        .filter((k) => k.length > 0);

      const response = await fetch('/api/caption/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageId,
          imageType,
          provider,
          style,
          keywords: keywordArray.length > 0 ? keywordArray : undefined,
          mode: 'improve',
          existingCaption: currentCaption,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to improve caption');
      }

      onCaptionGenerated(data.caption);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to improve caption');
    } finally {
      setImproving(false);
    }
  };

  return (
    <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold">AI Caption Assistant</Label>
      </div>

      <Separator />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="provider" className="text-xs">
            AI Provider
          </Label>
          <Select value={provider} onValueChange={(v) => setProvider(v as AIProvider)}>
            <SelectTrigger id="provider">
              <SelectValue placeholder="Select provider" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="openai">OpenAI GPT-4o</SelectItem>
              <SelectItem value="gemini">Google Gemini 2.0</SelectItem>
              <SelectItem value="claude">Anthropic Claude 3.5</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="style" className="text-xs">
            Caption Style
          </Label>
          <Select value={style} onValueChange={(v) => setStyle(v as CaptionStyle)}>
            <SelectTrigger id="style">
              <SelectValue placeholder="Select style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="training-optimized">Training-Optimized</SelectItem>
              <SelectItem value="detailed">Detailed</SelectItem>
              <SelectItem value="concise">Concise</SelectItem>
              <SelectItem value="technical">Technical</SelectItem>
              <SelectItem value="artistic">Artistic</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="keywords" className="text-xs">
          Keywords (optional)
        </Label>
        <Input
          id="keywords"
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
          placeholder="e.g., portrait, outdoor, natural light"
          className="text-sm"
        />
        <p className="text-xs text-muted-foreground">
          Comma-separated keywords to include in the caption
        </p>
      </div>

      <div className="flex gap-2">
        <Button
          onClick={handleGenerate}
          disabled={generating || improving}
          variant="default"
          size="sm"
          className="flex-1"
        >
          {generating ? 'Generating...' : '🤖 Generate Caption'}
        </Button>
        <Button
          onClick={handleImprove}
          disabled={generating || improving || !currentCaption.trim()}
          variant="outline"
          size="sm"
          className="flex-1"
        >
          {improving ? 'Improving...' : '✨ Improve Caption'}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Generated captions will appear in the textarea above. Review and edit before saving.
      </p>
    </div>
  );
}
