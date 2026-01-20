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
import { LibraryImage } from '@/lib/db/schema';
import { SortableLibraryImageCard } from './sortable-library-image-card';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface SortableLibraryGridProps {
  images: LibraryImage[];
  libraryId: string;
  onReorderComplete?: () => void;
}

export function SortableLibraryGrid({
  images: initialImages,
  libraryId,
  onReorderComplete,
}: SortableLibraryGridProps) {
  const [images, setImages] = useState(initialImages);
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

    console.log('Before move:', images.map(img => img.filename));
    console.log('Moving from index', oldIndex, 'to', newIndex);

    const newImages = arrayMove(images, oldIndex, newIndex);

    console.log('After move:', newImages.map(img => img.filename));

    // Optimistically update UI with synchronous render
    flushSync(() => {
      setImages(newImages);
    });
    console.log('State updated with new order');

    // Persist to database
    setIsSaving(true);
    try {
      const imageOrders = newImages.map((img, index) => ({
        id: img.id,
        sortOrder: index,
      }));

      const url = `/api/libraries/${libraryId}/images/reorder`;
      console.log('Saving image order to URL:', url);
      console.log('Library ID:', libraryId);
      console.log('Image orders:', imageOrders);

      const response = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageOrders }),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const responseText = await response.text();
        console.error('Response status:', response.status);
        console.error('Response text:', responseText);
        let errorData = {};
        try {
          errorData = JSON.parse(responseText);
        } catch (e) {
          console.error('Could not parse error response as JSON');
        }
        console.error('Failed to save order:', errorData);
        throw new Error(errorData.error || `Failed to save order (${response.status})`);
      }

      const result = await response.json();
      console.log('Save result:', result);

      toast.success('Image order saved');
      setIsSaving(false);

      // Trigger parent refresh if callback provided
      if (onReorderComplete) {
        onReorderComplete();
      } else {
        router.refresh();
      }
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
          <p className="text-lg">No images yet</p>
          <p className="text-sm">Upload images using the form above</p>
        </div>
      </div>
    );
  }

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

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={images.map((img) => img.id)}
          strategy={rectSortingStrategy}
        >
          <div className="grid gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {images.map((image, index) => (
              <SortableLibraryImageCard
                key={image.id}
                image={image}
                index={index + 1}
                disabled={isSaving}
                showNumbers={showNumbers}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
