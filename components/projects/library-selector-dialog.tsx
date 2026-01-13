'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PhotoLibrary, LibraryImage } from '@/lib/db/schema';
import { LibraryImagePreviewCard } from '@/components/libraries/library-image-preview-card';

interface LibrarySelectorDialogProps {
  projectId: string;
  children: React.ReactNode;
}

type LibraryWithCount = PhotoLibrary & { imageCount: number };

export function LibrarySelectorDialog({ projectId, children }: LibrarySelectorDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [libraries, setLibraries] = useState<LibraryWithCount[]>([]);
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>('');
  const [images, setImages] = useState<LibraryImage[]>([]);
  const [filteredImages, setFilteredImages] = useState<LibraryImage[]>([]);
  const [selectedImageIds, setSelectedImageIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch libraries when dialog opens
  useEffect(() => {
    if (open) {
      fetchLibraries();
    }
  }, [open]);

  // Fetch images when library is selected
  useEffect(() => {
    if (selectedLibraryId) {
      fetchLibraryImages(selectedLibraryId);
    } else {
      setImages([]);
      setFilteredImages([]);
    }
  }, [selectedLibraryId]);

  // Filter images based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredImages(images);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = images.filter(
        (img) =>
          img.filename.toLowerCase().includes(query) ||
          img.defaultCaption?.toLowerCase().includes(query)
      );
      setFilteredImages(filtered);
    }
  }, [searchQuery, images]);

  const fetchLibraries = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/libraries');
      if (response.ok) {
        const data = await response.json();
        setLibraries(data);
        // Auto-select first library if available
        if (data.length > 0 && !selectedLibraryId) {
          setSelectedLibraryId(data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch libraries:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLibraryImages = async (libraryId: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/libraries/${libraryId}/images`);
      if (response.ok) {
        const data = await response.json();
        setImages(data);
        setFilteredImages(data);
      }
    } catch (err) {
      console.error('Failed to fetch library images:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleImageSelection = (imageId: string) => {
    setSelectedImageIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedImageIds(new Set(filteredImages.map((img) => img.id)));
  };

  const clearSelection = () => {
    setSelectedImageIds(new Set());
  };

  const handleAddToProject = async () => {
    if (selectedImageIds.size === 0) return;

    setAdding(true);
    setError(null);

    try {
      const response = await fetch(`/api/projects/${projectId}/images/from-library`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          libraryImageIds: Array.from(selectedImageIds),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to add images');
      }

      const result = await response.json();

      // Close dialog and refresh page
      setOpen(false);
      setSelectedImageIds(new Set());
      router.refresh();

      // Show success message (you could add a toast here)
      console.log(`Added ${result.added} images to project`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add images');
    } finally {
      setAdding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Add Images from Library</DialogTitle>
          <DialogDescription>
            Select images from your photo libraries to add to this project
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col gap-4">
          {/* Library Selector */}
          <div className="flex gap-4">
            <div className="flex-1">
              <Select value={selectedLibraryId} onValueChange={setSelectedLibraryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a library" />
                </SelectTrigger>
                <SelectContent>
                  {libraries.map((lib) => (
                    <SelectItem key={lib.id} value={lib.id}>
                      {lib.name} ({lib.imageCount} images)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Input
              placeholder="Search by filename or caption..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
          </div>

          {/* Selection toolbar */}
          {selectedLibraryId && (
            <div className="flex items-center justify-between text-sm">
              <div className="text-muted-foreground">
                {selectedImageIds.size} of {filteredImages.length} selected
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={selectAll}>
                  Select All
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSelection}
                  disabled={selectedImageIds.size === 0}
                >
                  Clear
                </Button>
              </div>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          {/* Image Grid */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">Loading images...</p>
              </div>
            ) : filteredImages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">
                  {selectedLibraryId
                    ? searchQuery
                      ? 'No images match your search'
                      : 'No images in this library'
                    : 'Select a library to view images'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-4">
                {filteredImages.map((image) => (
                  <LibraryImagePreviewCard
                    key={image.id}
                    image={image}
                    isSelected={selectedImageIds.has(image.id)}
                    onToggle={toggleImageSelection}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="flex justify-between items-center pt-4 border-t">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={adding}>
              Cancel
            </Button>
            <Button
              onClick={handleAddToProject}
              disabled={selectedImageIds.size === 0 || adding}
            >
              {adding
                ? 'Adding...'
                : `Add ${selectedImageIds.size} Image${selectedImageIds.size !== 1 ? 's' : ''} to Project`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
