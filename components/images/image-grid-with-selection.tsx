'use client';

import { useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { Image } from '@/lib/db/schema';
import { SortableImageCard } from './sortable-image-card';
import { Button } from '@/components/ui/button';
import { PromoteDialog } from '@/components/projects/promote-dialog';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface ImageGridWithSelectionProps {
  images: Image[];
  projectId: string;
}

export function ImageGridWithSelection({ images: initialImages, projectId }: ImageGridWithSelectionProps) {
  const [images, setImages] = useState(initialImages);
  const [selectedImageIds, setSelectedImageIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showNumbers, setShowNumbers] = useState(true);
  const router = useRouter();

  // Sync local state when initialImages changes (after refresh)
  // But don't sync while we're saving to avoid overwriting optimistic updates
  useEffect(() => {
    if (!isSaving) {
      setImages(initialImages);
    }
  }, [initialImages, isSaving]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = images.findIndex((img) => img.id === active.id);
    const newIndex = images.findIndex((img) => img.id === over.id);

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const newImages = arrayMove(images, oldIndex, newIndex);

    // Optimistically update UI with synchronous render
    flushSync(() => {
      setImages(newImages);
    });

    // Persist to database
    setIsSaving(true);
    try {
      const imageOrders = newImages.map((img, index) => ({
        id: img.id,
        sortOrder: index,
      }));

      console.log('Saving image order:', imageOrders);

      const response = await fetch(
        `/api/projects/${projectId}/images/reorder`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageOrders }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Failed to save order:', errorData);
        throw new Error(errorData.error || 'Failed to save order');
      }

      const result = await response.json();
      console.log('Save result:', result);

      toast.success('Image order saved');
      setIsSaving(false);
      router.refresh();
    } catch (error) {
      console.error('Error saving order:', error);
      toast.error('Failed to save order');
      setIsSaving(false);
      // Revert on error
      setImages(initialImages);
    }
  };

  if (images.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2>Images</h2>
        </div>
        <div className="text-center py-12 text-muted-foreground">
          <p>No images yet. Upload some to get started!</p>
        </div>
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2>Images</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowNumbers(!showNumbers)}
        >
          {showNumbers ? 'Hide Numbers' : 'Show Numbers'}
        </Button>
      </div>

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
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={images.map((img) => img.id)}
          strategy={rectSortingStrategy}
        >
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {images.map((image, index) => (
              <SortableImageCard
                key={image.id}
                image={image}
                index={index + 1}
                selectionMode={selectionMode}
                isSelected={selectedImageIds.has(image.id)}
                onToggleSelection={() => toggleImageSelection(image.id)}
                disabled={selectionMode || isSaving}
                showNumbers={showNumbers}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
