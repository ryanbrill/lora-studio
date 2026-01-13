import Link from 'next/link';
import { db } from '@/lib/db';
import { projects } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import { ProjectCard } from '@/components/projects/project-card';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const allProjects = await db.select().from(projects).orderBy(projects.createdAt);

  return (
    <div className="min-h-screen">
      <div className="container-wide py-12">
        <div className="page-header flex justify-between items-start">
          <div className="space-y-1">
            <h1>LoRa Studio</h1>
            <p className="text-muted">
              Manage your LoRa training datasets
            </p>
          </div>
          <Link href="/projects/new">
            <Button>Create Project</Button>
          </Link>
        </div>

        {allProjects.length === 0 ? (
          <div className="text-center py-16 space-y-4">
            <p className="text-muted text-lg">
              No projects yet. Create your first project to get started!
            </p>
            <Link href="/projects/new">
              <Button size="lg">Create Your First Project</Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {allProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
