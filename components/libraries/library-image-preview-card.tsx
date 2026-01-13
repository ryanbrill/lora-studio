import Image from 'next/image';
import { LibraryImage } from '@/lib/db/schema';
import { Checkbox } from '@/components/ui/checkbox';

interface LibraryImagePreviewCardProps {
  image: LibraryImage;
  isSelected: boolean;
  onToggle: (imageId: string) => void;
}

export function LibraryImagePreviewCard({
  image,
  isSelected,
  onToggle,
}: LibraryImagePreviewCardProps) {
  // Use cropped thumbnail if crop exists, otherwise use regular thumbnail
  const hasCrop = !!image.defaultCropData;
  const thumbnailPath = hasCrop
    ? `/uploads/libraries/${image.libraryId}/thumbnails/${image.id}-crop-thumb.jpg`
    : image.thumbnailPath;

  // Add cache-busting query parameter
  const timestamp = image.updatedAt instanceof Date
    ? image.updatedAt.getTime()
    : (typeof image.updatedAt === 'number' ? image.updatedAt : Date.now());
  const imageUrl = `${thumbnailPath}?v=${timestamp}`;

  return (
    <div
      onClick={() => onToggle(image.id)}
      className={`
        group relative aspect-square overflow-hidden rounded-lg border cursor-pointer
        transition-all
        ${isSelected ? 'ring-2 ring-primary border-primary' : 'border-border hover:border-primary/50'}
      `}
    >
      {/* Checkbox */}
      <div className="absolute top-2 left-2 z-10">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggle(image.id)}
          className="bg-white shadow-md"
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {/* Image */}
      <Image
        src={imageUrl}
        alt={image.filename}
        fill
        className="object-cover"
        sizes="(max-width: 768px) 50vw, 25vw"
        unoptimized
      />

      {/* Hover overlay with info */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
          <p className="text-xs font-medium truncate">{image.filename}</p>
          <p className="text-xs opacity-90">
            {image.width} × {image.height}
          </p>
        </div>
      </div>

      {/* Badges */}
      <div className="absolute top-2 right-2 flex gap-1">
        {image.defaultCaption && (
          <div className="bg-blue-600 text-white px-2 py-0.5 rounded text-xs font-medium shadow-sm">
            Caption
          </div>
        )}
        {hasCrop && (
          <div className="bg-purple-600 text-white px-2 py-0.5 rounded text-xs font-medium shadow-sm">
            Crop
          </div>
        )}
      </div>
    </div>
  );
}
