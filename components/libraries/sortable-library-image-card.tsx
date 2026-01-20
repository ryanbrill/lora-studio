import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { LibraryImageCard } from './library-image-card';
import { LibraryImage } from '@/lib/db/schema';
import { useRouter } from 'next/navigation';
import { MouseEvent, useState, useEffect } from 'react';

interface SortableLibraryImageCardProps {
  image: LibraryImage;
  index: number;
  disabled?: boolean;
  showNumbers?: boolean;
}

export function SortableLibraryImageCard({
  image,
  index,
  disabled,
  showNumbers = true,
}: SortableLibraryImageCardProps) {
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
    cursor: disabled ? 'default' : 'grab',
  };

  const handleClick = (e: MouseEvent) => {
    // Prevent navigation if we just dragged
    if (wasDragging || isDragging) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // Navigate to detail page
    router.push(`/libraries/${image.libraryId}/images/${image.id}`);
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group">
      {showNumbers && (
        <div className="absolute top-2 left-2 z-10">
          <div className="bg-black text-white px-2 py-1 rounded-full text-xs font-medium">
            {index}
          </div>
        </div>
      )}
      <div
        {...attributes}
        {...listeners}
        onClick={handleClick}
      >
        <LibraryImageCard image={image} disableLink />
      </div>
    </div>
  );
}
