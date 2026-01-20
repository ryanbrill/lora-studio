import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ImageCard } from './image-card';
import { Image } from '@/lib/db/schema';
import { Checkbox } from '@/components/ui/checkbox';
import { useRouter } from 'next/navigation';
import { MouseEvent, useState, useEffect } from 'react';

interface SortableImageCardProps {
  image: Image;
  index: number;
  selectionMode: boolean;
  isSelected: boolean;
  onToggleSelection: () => void;
  disabled?: boolean;
  showLabels?: boolean;
}

export function SortableImageCard({
  image,
  index,
  selectionMode,
  isSelected,
  onToggleSelection,
  disabled,
  showLabels = true,
}: SortableImageCardProps) {
  const router = useRouter();
  const [wasDragging, setWasDragging] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: image.id, disabled });

  // Track when dragging ends
  useEffect(() => {
    if (isDragging) {
      setWasDragging(true);
    } else if (wasDragging) {
      // Reset after a short delay to prevent click-through
      const timer = setTimeout(() => setWasDragging(false), 200);
      return () => clearTimeout(timer);
    }
  }, [isDragging, wasDragging]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: disabled ? 'default' : selectionMode ? 'pointer' : 'grab',
  };

  const handleClick = (e: MouseEvent) => {
    // Prevent navigation if we just dragged or are in selection mode
    if (wasDragging || isDragging || selectionMode) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // Navigate to detail page
    router.push(`/projects/${image.projectId}/image/${image.id}`);
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group">
      {selectionMode ? (
        <div className="absolute top-2 left-2 z-10">
          <Checkbox
            checked={isSelected}
            onCheckedChange={onToggleSelection}
            className="bg-white dark:bg-gray-800 border-2 shadow-lg"
          />
        </div>
      ) : (
        <div className="absolute top-2 left-2 z-10">
          <div className="bg-black text-white px-2 py-1 rounded-full text-xs font-medium">
            {index}
          </div>
        </div>
      )}
      <div
        className={
          selectionMode && isSelected
            ? 'ring-2 ring-primary ring-offset-2 rounded-lg'
            : ''
        }
        {...(!selectionMode ? { ...attributes, ...listeners } : {})}
        onClick={handleClick}
      >
        <ImageCard image={image} disableLink showLabels={showLabels} />
      </div>
    </div>
  );
}
