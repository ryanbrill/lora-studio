import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { libraryImages, photoLibraries } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { LibraryImageEditor } from '@/components/libraries/library-image-editor';

export const dynamic = 'force-dynamic';

export default async function LibraryImageDetailPage({
  params,
}: {
  params: Promise<{ id: string; imageId: string }>;
}) {
  const { id, imageId } = await params;

  // Fetch library image
  const image = await db
    .select()
    .from(libraryImages)
    .where(eq(libraryImages.id, imageId))
    .limit(1);

  if (image.length === 0) {
    notFound();
  }

  // Fetch library
  const library = await db
    .select()
    .from(photoLibraries)
    .where(eq(photoLibraries.id, id))
    .limit(1);

  if (library.length === 0) {
    notFound();
  }

  return <LibraryImageEditor image={image[0]} library={library[0]} />;
}
