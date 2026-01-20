import Link from 'next/link';
import { PhotoLibrary } from '@/lib/db/schema';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface LibraryCardProps {
  library: PhotoLibrary & { imageCount: number };
}

export function LibraryCard({ library }: LibraryCardProps) {
  const formattedDate = new Date(library.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const imageText = library.imageCount === 1 ? '1 image' : `${library.imageCount} images`;

  return (
    <Link href={`/libraries/${library.id}`} className="no-underline hover:no-underline">
      <Card className="hover:shadow-lg hover:bg-muted/50 transition-all cursor-pointer">
        <CardHeader>
          <CardTitle className="text-xl">{library.name}</CardTitle>
          <CardDescription>
            {library.description || 'No description'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{imageText}</span>
            <span>{formattedDate}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
