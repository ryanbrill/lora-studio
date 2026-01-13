'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PhotoLibrary, LibraryImage } from '@/lib/db/schema';
import { LibraryImageUploader } from '@/components/libraries/library-image-uploader';
import { LibraryImageCard } from '@/components/libraries/library-image-card';

export default function LibraryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [library, setLibrary] = useState<PhotoLibrary | null>(null);
  const [images, setImages] = useState<LibraryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = async () => {
    try {
      const [libraryResponse, imagesResponse] = await Promise.all([
        fetch(`/api/libraries/${id}`),
        fetch(`/api/libraries/${id}/images`),
      ]);

      if (!libraryResponse.ok) {
        if (libraryResponse.status === 404) {
          router.push('/libraries');
          return;
        }
        throw new Error('Failed to fetch library');
      }

      const libraryData = await libraryResponse.json();
      const imagesData = imagesResponse.ok ? await imagesResponse.json() : [];

      setLibrary(libraryData);
      setImages(imagesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id, router]);

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this library? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch(`/api/libraries/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete library');
      }

      router.push('/libraries');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete library');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="container-wide py-12">
          <div className="text-center py-16">
            <p className="text-muted text-lg">Loading library...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !library) {
    return (
      <div className="min-h-screen">
        <div className="container-wide py-12">
          <div className="text-center py-16">
            <p className="text-red-600 text-lg">{error || 'Library not found'}</p>
            <Link href="/libraries">
              <Button className="mt-4">Back to Libraries</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="container-wide py-12">
        {/* Header */}
        <div className="page-header">
          <div className="flex items-start justify-between mb-4">
            <div className="space-y-3">
              <Link
                href="/libraries"
                className="text-sm text-muted hover:text-foreground inline-block"
              >
                ← Back to Libraries
              </Link>
              <div>
                <h1>{library.name}</h1>
                {library.description && (
                  <p className="text-muted mt-2">
                    {library.description}
                  </p>
                )}
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Library'}
              </Button>
            </div>
          </div>

          <div className="flex gap-4 text-small text-muted">
            <span>Created: {new Date(library.createdAt).toLocaleDateString()}</span>
            <span>•</span>
            <span>{images.length} image(s)</span>
          </div>
        </div>

        {/* Upload Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Upload Images</CardTitle>
          </CardHeader>
          <CardContent>
            <LibraryImageUploader libraryId={id} onUploadComplete={fetchData} />
          </CardContent>
        </Card>

        {/* Images Grid */}
        <div className="page-content">
          <h2>Images</h2>
          {images.length === 0 ? (
            <div className="text-center py-12 text-muted">
              <p className="text-lg">No images yet</p>
              <p className="text-sm">Upload images using the form above</p>
            </div>
          ) : (
            <div className="grid gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {images.map((image) => (
                <LibraryImageCard key={image.id} image={image} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
