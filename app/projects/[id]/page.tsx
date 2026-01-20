import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { projects, images } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageUploader } from '@/components/images/image-uploader';
import { ImageGridWithSelection } from '@/components/images/image-grid-with-selection';
import { ExportDialog } from '@/components/export/export-dialog';
import { LibrarySelectorDialog } from '@/components/projects/library-selector-dialog';
import { TriggerWordInput } from '@/components/projects/trigger-word-input';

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
    .orderBy(images.sortOrder, images.createdAt);

  const projectData = project[0];

  return (
    <div className="min-h-screen">
      <div className="container-wide py-12">
      {/* Header */}
      <div className="page-header">
        <div className="flex items-start justify-between mb-4">
          <div className="space-y-3">
            <Link
              href="/projects"
              className="text-sm text-muted hover:text-foreground inline-block"
            >
              ← Back to Projects
            </Link>
            <div>
              <h1>{projectData.name}</h1>
              {projectData.description && (
                <p className="text-muted mt-2">
                  {projectData.description}
                </p>
              )}
            </div>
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

        <div className="flex gap-4 text-small text-muted">
          <span>Default Resolution: {projectData.defaultResolution}</span>
          <span>•</span>
          <span>{projectImages.length} image(s)</span>
        </div>

        <div className="mt-4">
          <TriggerWordInput projectId={id} initialValue={projectData.triggerWord} />
        </div>
      </div>

      {/* Upload Section */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Add Images</CardTitle>
            <LibrarySelectorDialog projectId={id}>
              <Button variant="outline">Add from Library</Button>
            </LibrarySelectorDialog>
          </div>
        </CardHeader>
        <CardContent>
          <ImageUploader projectId={id} />
        </CardContent>
      </Card>

      {/* Images Grid */}
      <div className="page-content">
        <ImageGridWithSelection images={projectImages} projectId={id} />
      </div>
      </div>
    </div>
  );
}
