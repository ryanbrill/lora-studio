'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { LibraryImage, PhotoLibrary } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatFileSize } from '@/lib/utils/format';
import { CropTool } from '@/components/images/crop-tool';
import { AICaptionControls } from '@/components/caption/ai-caption-controls';

interface LibraryImageEditorProps {
  image: LibraryImage;
  library: PhotoLibrary;
}

export function LibraryImageEditor({ image: initialImage, library }: LibraryImageEditorProps) {
  const router = useRouter();
  const [image, setImage] = useState<LibraryImage>(initialImage);
  const [defaultCaption, setDefaultCaption] = useState(initialImage.defaultCaption || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [savingCrop, setSavingCrop] = useState(false);

  // Refetch image data
  const refetchImage = async () => {
    try {
      const response = await fetch(`/api/libraries/images/${image.id}`);
      if (response.ok) {
        const data = await response.json();
        setImage(data);
        setDefaultCaption(data.defaultCaption || '');
      }
    } catch (err) {
      console.error('Failed to refetch image:', err);
    }
  };

  // Parse crop data if it exists
  const parsedCrop = image.defaultCropData ? JSON.parse(image.defaultCropData) : null;

  const handleSaveCaption = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/libraries/images/${image.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultCaption }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save default caption');
      }

      setSuccess('Default caption saved successfully');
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
      const response = await fetch(`/api/libraries/images/${image.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete image');
      }

      router.push(`/libraries/${library.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
      setDeleting(false);
    }
  };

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
      const method = parsedCrop ? 'PATCH' : 'POST';
      const response = await fetch(`/api/libraries/images/${image.id}/crop`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cropData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save default crop');
      }

      setSuccess('Default crop saved successfully');
      setTimeout(() => setSuccess(null), 2000);
      await refetchImage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save crop');
    } finally {
      setSavingCrop(false);
    }
  };

  const handleRemoveCrop = async () => {
    if (!confirm('Remove the default crop for this image?')) {
      return;
    }

    setSavingCrop(true);
    setError(null);

    try {
      const response = await fetch(`/api/libraries/images/${image.id}/crop`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to remove crop');
      }

      setSuccess('Default crop removed successfully');
      setTimeout(() => setSuccess(null), 2000);
      await refetchImage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove crop');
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
            href={`/libraries/${library.id}`}
            className="text-sm text-muted hover:text-foreground inline-block"
          >
            ← Back to {library.name}
          </Link>
          <h1>{image.filename}</h1>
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
                  src={image.originalPath}
                  alt={image.filename}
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
                <CardTitle>Default Caption</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="defaultCaption">Default Image Caption</Label>
                  <Textarea
                    id="defaultCaption"
                    value={defaultCaption}
                    onChange={(e) => setDefaultCaption(e.target.value)}
                    placeholder="Enter a default caption for this image..."
                    rows={6}
                    className="mt-2"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    This default caption will be used when adding this image to projects
                  </p>
                </div>

                {/* AI Caption Controls */}
                <AICaptionControls
                  imageId={image.id}
                  imageType="library"
                  currentCaption={defaultCaption}
                  onCaptionGenerated={(newCaption) => setDefaultCaption(newCaption)}
                  onError={(err) => setError(err)}
                />

                <Button onClick={handleSaveCaption} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Default Caption'}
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
              <CardTitle>Default Crop & Frame</CardTitle>
              <p className="text-sm text-muted-foreground mt-2">
                {parsedCrop
                  ? `Default crop saved at (${parsedCrop.x}, ${parsedCrop.y}) - ${parsedCrop.width}×${parsedCrop.height}px`
                  : 'No default crop set - zoom and pan to select the default crop region'}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <CropTool
                key={image.defaultCropData || 'no-crop'}
                imageUrl={image.originalPath}
                imageWidth={image.width}
                imageHeight={image.height}
                targetResolution="1024x1024"
                onSaveCrop={handleSaveCrop}
                saving={savingCrop}
                hasCrop={!!parsedCrop}
                initialCroppedArea={
                  parsedCrop?.croppedAreaX !== undefined
                    ? {
                        x: parsedCrop.croppedAreaX,
                        y: parsedCrop.croppedAreaY,
                        width: parsedCrop.croppedAreaWidth,
                        height: parsedCrop.croppedAreaHeight,
                      }
                    : undefined
                }
                initialZoom={parsedCrop?.zoom}
              />
              {parsedCrop && (
                <Button
                  variant="outline"
                  onClick={handleRemoveCrop}
                  disabled={savingCrop}
                >
                  Remove Default Crop
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
