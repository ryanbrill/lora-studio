import { notFound } from 'next/navigation';
import Link from 'next/link';
import { db } from '@/lib/db';
import { projects } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { Card, CardContent } from '@/components/ui/card';
import { ProjectForm } from '@/components/projects/project-form';

interface EditProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProjectPage({ params }: EditProjectPageProps) {
  const { id } = await params;

  const project = await db
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);

  if (project.length === 0) {
    notFound();
  }

  const projectData = project[0];

  return (
    <div className="min-h-screen">
      <div className="container-wide py-12">
        <div className="page-header">
          <Link
            href={`/projects/${id}`}
            className="text-sm text-muted hover:text-foreground inline-block"
          >
            ← Back to project
          </Link>
          <h1>Edit Project</h1>
          <p className="text-muted">Update project details and settings</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <ProjectForm
              initialData={{
                id: projectData.id,
                name: projectData.name,
                description: projectData.description || undefined,
                defaultResolution: projectData.defaultResolution,
              }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
