'use client';

import { useState, useCallback, useEffect } from 'react';
import Cropper from 'react-easy-crop';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { parseResolution } from '@/lib/utils/validators';

interface CropToolProps {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  targetResolution: string;
  onSaveCrop: (crop: {
    x: number;
    y: number;
    width: number;
    height: number;
    croppedAreaX?: number;
    croppedAreaY?: number;
    croppedAreaWidth?: number;
    croppedAreaHeight?: number;
    zoom?: number;
  }) => Promise<void>;
  saving: boolean;
  hasCrop: boolean;
  initialCroppedArea?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  initialZoom?: number;
}

interface Point {
  x: number;
  y: number;
}

interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function CropTool({
  imageUrl,
  imageWidth,
  imageHeight,
  targetResolution,
  onSaveCrop,
  saving,
  hasCrop,
  initialCroppedArea,
  initialZoom,
}: CropToolProps) {
  // Parse target resolution for aspect ratio (always square for LoRa)
  const { width: targetWidth, height: targetHeight } =
    parseResolution(targetResolution);
  const aspect = targetWidth / targetHeight;

  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(initialZoom || 1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);

  // Use saved percentage-based croppedArea directly (like localStorage example)
  const initialCroppedAreaPercentages = initialCroppedArea || undefined;

  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedArea(croppedArea);
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = async () => {
    if (!croppedAreaPixels || !croppedArea) return;

    await onSaveCrop({
      x: Math.round(croppedAreaPixels.x),
      y: Math.round(croppedAreaPixels.y),
      width: Math.round(croppedAreaPixels.width),
      height: Math.round(croppedAreaPixels.height),
      // Save percentage-based croppedArea for perfect restoration (like localStorage example)
      croppedAreaX: croppedArea.x,
      croppedAreaY: croppedArea.y,
      croppedAreaWidth: croppedArea.width,
      croppedAreaHeight: croppedArea.height,
      zoom: zoom,
    });
  };

  return (
    <div className="space-y-4">
      {/* Crop Area */}
      <div className="relative h-[500px] bg-muted rounded-lg overflow-hidden border">
        <Cropper
          image={imageUrl}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropComplete}
          initialCroppedAreaPercentages={initialCroppedAreaPercentages}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4">
        <div className="flex-1 space-y-2">
          <Label>Zoom & Pan</Label>
          <input
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full"
          />
          <p className="text-xs text-muted-foreground">
            Target: {targetResolution} ({targetWidth}×{targetHeight})
          </p>
        </div>

        <Button onClick={handleSave} disabled={saving || !croppedAreaPixels} size="lg">
          {saving ? 'Saving...' : hasCrop ? 'Update Crop' : 'Save Crop'}
        </Button>
      </div>

      {/* Crop Info */}
      {croppedAreaPixels && (
        <div className="bg-muted p-3 rounded text-sm">
          <p className="font-medium mb-1">Crop Region:</p>
          <p>
            Position: ({Math.round(croppedAreaPixels.x)}, {Math.round(croppedAreaPixels.y)}) •
            Size: {Math.round(croppedAreaPixels.width)}×{Math.round(croppedAreaPixels.height)}px
          </p>
        </div>
      )}
    </div>
  );
}
