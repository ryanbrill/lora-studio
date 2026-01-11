import Link from 'next/link';
import { db } from '@/lib/db';
import { projects } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import { ProjectCard } from '@/components/projects/project-card';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const allProjects = await db.select().from(projects).orderBy(projects.createdAt);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">LoRa Studio</h1>
          <p className="text-muted-foreground">
            Manage your LoRa training datasets
          </p>
        </div>
        <Link href="/projects/new">
          <Button>Create Project</Button>
        </Link>
      </div>

      {allProjects.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">
            No projects yet. Create your first project to get started!
          </p>
          <Link href="/projects/new">
            <Button>Create Your First Project</Button>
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
  );
}
