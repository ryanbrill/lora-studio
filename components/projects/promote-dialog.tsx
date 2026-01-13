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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PhotoLibrary } from '@/lib/db/schema';

interface PromoteDialogProps {
  projectId: string;
  selectedImageIds: string[];
  selectedImageNames: string[];
  children: React.ReactNode;
  onComplete?: () => void;
}

type LibraryWithCount = PhotoLibrary & { imageCount: number };

export function PromoteDialog({
  projectId,
  selectedImageIds,
  selectedImageNames,
  children,
  onComplete,
}: PromoteDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [libraries, setLibraries] = useState<LibraryWithCount[]>([]);
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newLibraryName, setNewLibraryName] = useState('');
  const [newLibraryDescription, setNewLibraryDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Fetch libraries when dialog opens
  useEffect(() => {
    if (open) {
      fetchLibraries();
      setError(null);
      setSuccessMessage(null);
      setIsCreatingNew(false);
      setNewLibraryName('');
      setNewLibraryDescription('');
    }
  }, [open]);

  const fetchLibraries = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/libraries');
      if (response.ok) {
        const data = await response.json();
        setLibraries(data);
        // Don't auto-select - let user choose
      }
    } catch (err) {
      console.error('Failed to fetch libraries:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLibraryChange = (value: string) => {
    if (value === 'new') {
      setIsCreatingNew(true);
      setSelectedLibraryId('');
    } else {
      setIsCreatingNew(false);
      setSelectedLibraryId(value);
    }
  };

  const handlePromote = async () => {
    if (selectedImageIds.length === 0) return;

    // Validation
    if (isCreatingNew) {
      if (!newLibraryName.trim()) {
        setError('Library name is required');
        return;
      }
    } else if (!selectedLibraryId) {
      setError('Please select a library');
      return;
    }

    setPromoting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch(`/api/projects/${projectId}/images/promote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageIds: selectedImageIds,
          targetLibraryId: isCreatingNew ? 'new' : selectedLibraryId,
          libraryName: isCreatingNew ? newLibraryName.trim() : undefined,
          libraryDescription: isCreatingNew ? newLibraryDescription.trim() : undefined,
          skipDuplicates: true,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to promote images');
      }

      const result = await response.json();

      // Show success message
      const messages: string[] = [];
      if (result.promoted > 0) {
        messages.push(`Successfully promoted ${result.promoted} image${result.promoted !== 1 ? 's' : ''}`);
      }
      if (result.skipped > 0) {
        messages.push(`Skipped ${result.skipped} duplicate${result.skipped !== 1 ? 's' : ''}`);
      }
      if (result.failed > 0) {
        messages.push(`Failed to promote ${result.failed} image${result.failed !== 1 ? 's' : ''}`);
      }

      setSuccessMessage(messages.join('. '));

      // Wait a bit before closing to show the message
      setTimeout(() => {
        setOpen(false);
        if (onComplete) {
          onComplete();
        }
        router.refresh();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to promote images');
    } finally {
      setPromoting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="w-full max-w-[90vw] sm:max-w-2xl md:max-w-[768px]">
        <DialogHeader>
          <DialogTitle>Promote Images to Library</DialogTitle>
          <DialogDescription>
            Add {selectedImageIds.length} selected image{selectedImageIds.length !== 1 ? 's' : ''} to
            a photo library for reuse across projects
          </DialogDescription>
        </DialogHeader>

        <div className="w-full space-y-6 py-4">
          {/* Selected images preview */}
          <div className="space-y-2">
            <Label>Selected Images ({selectedImageIds.length})</Label>
            <div className="max-h-32 overflow-y-auto border rounded-md p-3 bg-muted/30">
              <ul className="text-sm space-y-1">
                {selectedImageNames.slice(0, 10).map((name, idx) => (
                  <li key={idx} className="text-muted-foreground truncate">
                    • {name}
                  </li>
                ))}
                {selectedImageNames.length > 10 && (
                  <li className="text-muted-foreground italic">
                    ... and {selectedImageNames.length - 10} more
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* Library selector */}
          <div className="space-y-2">
            <Label>Target Library</Label>
            <Select
              value={isCreatingNew ? 'new' : selectedLibraryId}
              onValueChange={handleLibraryChange}
              disabled={loading || promoting}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a library or create new" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">
                  <span className="font-semibold">+ Create New Library</span>
                </SelectItem>
                {libraries.map((lib) => (
                  <SelectItem key={lib.id} value={lib.id}>
                    {lib.name} ({lib.imageCount} images)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* New library form */}
          {isCreatingNew && (
            <div className="space-y-4 p-4 border rounded-md bg-muted/30">
              <div className="space-y-2">
                <Label htmlFor="library-name">Library Name *</Label>
                <Input
                  id="library-name"
                  placeholder="e.g., Character Portraits"
                  value={newLibraryName}
                  onChange={(e) => setNewLibraryName(e.target.value)}
                  disabled={promoting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="library-description">Description (optional)</Label>
                <Textarea
                  id="library-description"
                  placeholder="Describe this library..."
                  value={newLibraryDescription}
                  onChange={(e) => setNewLibraryDescription(e.target.value)}
                  disabled={promoting}
                  rows={3}
                />
              </div>
            </div>
          )}

          {/* Success message */}
          {successMessage && (
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200 px-4 py-3 rounded text-sm">
              {successMessage}
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          {/* Info about duplicates */}
          <div className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 px-4 py-3 rounded">
            <strong>Note:</strong> Duplicate images (by content hash) will be automatically skipped.
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex justify-between items-center pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={promoting}
          >
            Cancel
          </Button>
          <Button onClick={handlePromote} disabled={promoting || selectedImageIds.length === 0}>
            {promoting
              ? 'Promoting...'
              : `Promote ${selectedImageIds.length} Image${selectedImageIds.length !== 1 ? 's' : ''}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
