'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { LibraryCard } from '@/components/libraries/library-card';
import { PhotoLibrary } from '@/lib/db/schema';

type LibraryWithCount = PhotoLibrary & { imageCount: number };

export default function LibrariesPage() {
  const [libraries, setLibraries] = useState<LibraryWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLibraries() {
      try {
        const response = await fetch('/api/libraries');
        if (!response.ok) {
          throw new Error('Failed to fetch libraries');
        }
        const data = await response.json();
        setLibraries(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchLibraries();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="container-wide py-12">
          <div className="text-center py-16">
            <p className="text-muted text-lg">Loading libraries...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen">
        <div className="container-wide py-12">
          <div className="text-center py-16">
            <p className="text-red-600 text-lg">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="container-wide py-12">
        <div className="page-header flex justify-between items-start">
          <div className="space-y-1">
            <h1>Photo Libraries</h1>
            <p className="text-muted">
              Manage reusable image collections for your projects
            </p>
          </div>
          <Link href="/libraries/new">
            <Button>Create Library</Button>
          </Link>
        </div>

        {libraries.length === 0 ? (
          <div className="text-center py-16 space-y-4">
            <p className="text-muted text-lg">
              No libraries yet. Create your first library to get started!
            </p>
            <Link href="/libraries/new">
              <Button size="lg">Create Your First Library</Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {libraries.map((library) => (
              <LibraryCard key={library.id} library={library} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
