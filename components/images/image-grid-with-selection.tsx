'use client';

import { useState } from 'react';
import { Image } from '@/lib/db/schema';
import { ImageCard } from './image-card';
import { Button } from '@/components/ui/button';
import { PromoteDialog } from '@/components/projects/promote-dialog';
import { Checkbox } from '@/components/ui/checkbox';

interface ImageGridWithSelectionProps {
  images: Image[];
  projectId: string;
}

export function ImageGridWithSelection({ images, projectId }: ImageGridWithSelectionProps) {
  const [selectedImageIds, setSelectedImageIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);

  if (images.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No images yet. Upload some to get started!</p>
      </div>
    );
  }

  const toggleImageSelection = (imageId: string) => {
    setSelectedImageIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedImageIds(new Set(images.map((img) => img.id)));
  };

  const clearSelection = () => {
    setSelectedImageIds(new Set());
  };

  const toggleSelectionMode = () => {
    if (selectionMode) {
      // Exiting selection mode - clear selection
      clearSelection();
    }
    setSelectionMode(!selectionMode);
  };

  const handlePromoteComplete = () => {
    // Clear selection and exit selection mode after promotion
    clearSelection();
    setSelectionMode(false);
  };

  const selectedImages = Array.from(selectedImageIds)
    .map((id) => images.find((img) => img.id === id))
    .filter(Boolean) as Image[];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant={selectionMode ? 'default' : 'outline'}
            size="sm"
            onClick={toggleSelectionMode}
          >
            {selectionMode ? 'Exit Selection' : 'Select Images'}
          </Button>

          {selectionMode && (
            <>
              <div className="text-sm text-muted-foreground">
                {selectedImageIds.size} of {images.length} selected
              </div>
              <Button variant="ghost" size="sm" onClick={selectAll}>
                Select All
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearSelection}
                disabled={selectedImageIds.size === 0}
              >
                Clear
              </Button>
            </>
          )}
        </div>

        {selectionMode && selectedImageIds.size > 0 && (
          <PromoteDialog
            projectId={projectId}
            selectedImageIds={Array.from(selectedImageIds)}
            selectedImageNames={selectedImages.map((img) => img.originalFilename)}
            onComplete={handlePromoteComplete}
          >
            <Button>Promote to Library</Button>
          </PromoteDialog>
        )}
      </div>

      {/* Image Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {images.map((image) => (
          <div key={image.id} className="relative group">
            {selectionMode && (
              <div className="absolute top-2 left-2 z-10">
                <Checkbox
                  checked={selectedImageIds.has(image.id)}
                  onCheckedChange={() => toggleImageSelection(image.id)}
                  className="bg-white dark:bg-gray-800 border-2 shadow-lg"
                />
              </div>
            )}
            <div
              className={
                selectionMode && selectedImageIds.has(image.id)
                  ? 'ring-2 ring-primary ring-offset-2 rounded-lg'
                  : ''
              }
            >
              <ImageCard image={image} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
