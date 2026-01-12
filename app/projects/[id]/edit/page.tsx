import { notFound } from 'next/navigation';
import Link from 'next/link';
import { db } from '@/lib/db';
import { projects } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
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
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="mb-6">
        <Link
          href={`/projects/${id}`}
          className="text-sm text-muted-foreground hover:text-foreground mb-2 inline-block"
        >
          ← Back to project
        </Link>
        <h1 className="text-3xl font-bold">Edit Project</h1>
      </div>

      <ProjectForm
        initialData={{
          id: projectData.id,
          name: projectData.name,
          description: projectData.description || undefined,
          defaultResolution: projectData.defaultResolution,
        }}
      />
    </div>
  );
}
