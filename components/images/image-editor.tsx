'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Image as ImageType, Project, CropRegion } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatFileSize } from '@/lib/utils/format';
import { CropTool } from './crop-tool';
import { AICaptionControls } from '@/components/caption/ai-caption-controls';

interface ImageEditorProps {
  image: ImageType;
  project: Project;
}

export function ImageEditor({ image, project }: ImageEditorProps) {
  const router = useRouter();
  const [caption, setCaption] = useState(image.caption || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeCrop, setActiveCrop] = useState<CropRegion | null>(null);
  const [cropLoading, setCropLoading] = useState(true);
  const [savingCrop, setSavingCrop] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/images/${image.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caption }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save caption');
      }

      setSuccess('Caption saved successfully');
      router.refresh();

      // Clear success message after 2 seconds
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this image? This cannot be undone.')) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      const response = await fetch(`/api/images/${image.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete image');
      }

      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
      setDeleting(false);
    }
  };

  // Fetch active crop
  const fetchActiveCrop = async () => {
    setCropLoading(true);
    try {
      const response = await fetch(`/api/images/${image.id}/crops`);
      if (response.ok) {
        const crops = await response.json();
        const active = crops.find((c: CropRegion) => c.isActive) || crops[0] || null;
        setActiveCrop(active);
      }
    } catch (err) {
      console.error('Failed to fetch crop:', err);
    } finally {
      setCropLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveCrop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image.id]);

  // Crop handler - enforces single crop per image
  const handleSaveCrop = async (cropData: {
    x: number;
    y: number;
    width: number;
    height: number;
    croppedAreaX?: number;
    croppedAreaY?: number;
    croppedAreaWidth?: number;
    croppedAreaHeight?: number;
    zoom?: number;
  }) => {
    setSavingCrop(true);
    setError(null);

    try {
      // Delete existing crop if any
      if (activeCrop) {
        await fetch(`/api/images/${image.id}/crops?cropId=${activeCrop.id}`, {
          method: 'DELETE',
        });
      }

      // Save new crop as active
      const response = await fetch(`/api/images/${image.id}/crops`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cropData,
          name: `${project.defaultResolution} crop`,
          isActive: true,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save crop');
      }

      setSuccess('Crop saved successfully');
      setTimeout(() => setSuccess(null), 2000);
      await fetchActiveCrop();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save crop');
    } finally {
      setSavingCrop(false);
    }
  };

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-6xl">
        {/* Header */}
        <div className="page-header">
          <Link
            href={`/projects/${project.id}`}
            className="text-sm text-muted hover:text-foreground inline-block"
          >
            ← Back to {project.name}
          </Link>
          <h1>{image.originalFilename}</h1>
        </div>

      {/* Alerts */}
      {error && (
        <div className="mb-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200 px-4 py-3 rounded">
          {success}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Image Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Image Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative aspect-square w-full overflow-hidden rounded-lg border bg-muted">
              <Image
                src={image.filePath}
                alt={image.originalFilename}
                fill
                className="object-contain"
                priority
              />
            </div>
          </CardContent>
        </Card>

        {/* Caption & Metadata */}
        <div className="space-y-6">
          {/* Caption Editor */}
          <Card>
            <CardHeader>
              <CardTitle>Caption</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="caption">Image Caption</Label>
                <Textarea
                  id="caption"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Enter a caption for this image..."
                  rows={6}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Manually type or edit the caption for your LoRa training dataset
                </p>
              </div>

              {/* AI Caption Controls */}
              <AICaptionControls
                imageId={image.id}
                imageType="project"
                currentCaption={caption}
                onCaptionGenerated={(newCaption) => setCaption(newCaption)}
                onError={(err) => setError(err)}
              />

              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Caption'}
              </Button>
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle>Image Info</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Dimensions:</dt>
                  <dd className="font-medium">
                    {image.width} × {image.height}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Aspect Ratio:</dt>
                  <dd className="font-medium">{image.aspectRatio.toFixed(2)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">File Size:</dt>
                  <dd className="font-medium">{formatFileSize(image.fileSize)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Format:</dt>
                  <dd className="font-medium">{image.mimeType}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Image'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Crop Section */}
      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Crop & Frame Image</CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              {activeCrop
                ? `Crop saved at (${activeCrop.x}, ${activeCrop.y}) - ${activeCrop.width}×${activeCrop.height}px`
                : 'No crop set - zoom and pan to select the region for your training dataset'}
            </p>
          </CardHeader>
          <CardContent>
            {cropLoading ? (
              <div className="h-[500px] flex items-center justify-center bg-muted rounded-lg">
                <p className="text-muted-foreground">Loading crop data...</p>
              </div>
            ) : (
              <CropTool
                key={activeCrop?.id || 'no-crop'}
                imageUrl={image.filePath}
                imageWidth={image.width}
                imageHeight={image.height}
                targetResolution={project.defaultResolution}
                onSaveCrop={handleSaveCrop}
                saving={savingCrop}
                hasCrop={!!activeCrop}
                initialCroppedArea={activeCrop && activeCrop.croppedAreaX !== null && activeCrop.croppedAreaY !== null ? {
                  x: activeCrop.croppedAreaX!,
                  y: activeCrop.croppedAreaY!,
                  width: activeCrop.croppedAreaWidth!,
                  height: activeCrop.croppedAreaHeight!,
                } : undefined}
                initialZoom={activeCrop?.zoom ?? undefined}
              />
            )}
          </CardContent>
        </Card>
      </div>
      </div>
    </div>
  );
}
