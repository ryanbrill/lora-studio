import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { images, projects } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { ImageEditor } from '@/components/images/image-editor';

export const dynamic = 'force-dynamic';

export default async function ImageDetailPage({
  params,
}: {
  params: Promise<{ id: string; imageId: string }>;
}) {
  const { id, imageId } = await params;

  // Fetch image
  const image = await db
    .select()
    .from(images)
    .where(eq(images.id, imageId))
    .limit(1);

  if (image.length === 0) {
    notFound();
  }

  // Fetch project
  const project = await db
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);

  if (project.length === 0) {
    notFound();
  }

  return <ImageEditor image={image[0]} project={project[0]} />;
}
