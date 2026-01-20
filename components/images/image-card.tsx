import Link from 'next/link';
import Image from 'next/image';
import { Image as ImageType } from '@/lib/db/schema';

interface ImageCardProps {
  image: ImageType;
  disableLink?: boolean;
  showLabels?: boolean;
}

export function ImageCard({ image, disableLink = false, showLabels = true }: ImageCardProps) {
  const metadata = image.metadata ? JSON.parse(image.metadata) : {};
  const thumbnailPath = metadata.thumbnailPath || image.filePath;
  // Add cache-busting query parameter using updatedAt timestamp
  // updatedAt can be a Date object or a timestamp number from the API
  const timestamp = image.updatedAt instanceof Date
    ? image.updatedAt.getTime()
    : (typeof image.updatedAt === 'number' ? image.updatedAt : Date.now());
  const imageUrl = `${thumbnailPath}?v=${timestamp}`;

  const cardContent = (
    <div className="group relative aspect-square overflow-hidden rounded-lg border bg-card hover:shadow-lg transition-all cursor-pointer">
        <Image
          src={imageUrl}
          alt={image.originalFilename}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-200"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          unoptimized
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
            <p className="text-sm font-medium truncate">{image.originalFilename}</p>
            <p className="text-xs opacity-90">
              {image.width} × {image.height}
            </p>
          </div>
        </div>
        {/* Badges */}
        {showLabels && (
          <div className="absolute top-2 right-2 flex gap-2">
            {image.sourceLibraryId && (
              <div className="bg-green-600 text-white px-3 py-1 rounded-full text-xs font-medium shadow-sm">
                From Library
              </div>
            )}
            {image.caption && (
              <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-medium shadow-sm">
                Captioned
              </div>
            )}
          </div>
        )}
      </div>
  );

  if (disableLink) {
    return cardContent;
  }

  return (
    <Link href={`/projects/${image.projectId}/image/${image.id}`}>
      {cardContent}
    </Link>
  );
}
