import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { projects, images } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageUploader } from '@/components/images/image-uploader';
import { ImageGrid } from '@/components/images/image-grid';
import { ExportDialog } from '@/components/export/export-dialog';

export const dynamic = 'force-dynamic';

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Fetch project
  const project = await db
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);

  if (project.length === 0) {
    notFound();
  }

  // Fetch images for this project
  const projectImages = await db
    .select()
    .from(images)
    .where(eq(images.projectId, id))
    .orderBy(images.createdAt);

  const projectData = project[0];

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Link
              href="/projects"
              className="text-sm text-muted-foreground hover:text-foreground mb-2 inline-block"
            >
              ← Back to Projects
            </Link>
            <h1 className="text-4xl font-bold">{projectData.name}</h1>
            {projectData.description && (
              <p className="text-muted-foreground mt-2">
                {projectData.description}
              </p>
            )}
          </div>
          <div className="flex gap-3">
            <Link href={`/projects/${id}/edit`}>
              <Button variant="outline">Edit Project</Button>
            </Link>
            {projectImages.length > 0 && (
              <ExportDialog
                projectId={id}
                defaultResolution={projectData.defaultResolution}
              >
                <Button>Export Dataset</Button>
              </ExportDialog>
            )}
          </div>
        </div>

        <div className="flex gap-4 text-sm text-muted-foreground">
          <span>Default Resolution: {projectData.defaultResolution}</span>
          <span>•</span>
          <span>{projectImages.length} image(s)</span>
        </div>
      </div>

      {/* Upload Section */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Upload Images</CardTitle>
        </CardHeader>
        <CardContent>
          <ImageUploader projectId={id} />
        </CardContent>
      </Card>

      {/* Images Grid */}
      <div>
        <h2 className="text-2xl font-semibold mb-4">Images</h2>
        <ImageGrid images={projectImages} />
      </div>
    </div>
  );
}
