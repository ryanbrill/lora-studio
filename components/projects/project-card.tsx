import Link from 'next/link';
import { Project } from '@/lib/db/schema';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const formattedDate = new Date(project.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <Link href={`/projects/${project.id}`} className="no-underline hover:no-underline">
      <Card className="hover:shadow-lg hover:bg-muted/50 transition-all cursor-pointer">
        <CardHeader>
          <CardTitle className="text-xl">{project.name}</CardTitle>
          <CardDescription>
            {project.description || 'No description'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Default: {project.defaultResolution}</span>
            <span>{formattedDate}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
