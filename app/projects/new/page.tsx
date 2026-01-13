import { Card, CardContent } from '@/components/ui/card';
import { ProjectForm } from '@/components/projects/project-form';

export default function NewProjectPage() {
  return (
    <div className="min-h-screen">
      <div className="container-wide py-12">
        <div className="page-header">
          <h1>Create New Project</h1>
          <p className="text-muted">Set up a new LoRa training dataset project</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <ProjectForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
