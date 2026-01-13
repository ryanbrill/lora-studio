import { Card, CardContent } from '@/components/ui/card';
import { LibraryForm } from '@/components/libraries/library-form';

export default function NewLibraryPage() {
  return (
    <div className="min-h-screen">
      <div className="container-wide py-12">
        <div className="page-header">
          <h1>Create New Library</h1>
          <p className="text-muted">Set up a new photo library for reusable images</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <LibraryForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
