'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useRouter } from 'next/navigation';

interface LibraryImageUploaderProps {
  libraryId: string;
  onUploadComplete?: () => void;
}

export function LibraryImageUploader({
  libraryId,
  onUploadComplete,
}: LibraryImageUploaderProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [errors, setErrors] = useState<any[]>([]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      setUploading(true);
      setError(null);
      setDuplicates([]);
      setErrors([]);
      setProgress(`Uploading ${acceptedFiles.length} file(s)...`);

      try {
        const formData = new FormData();
        acceptedFiles.forEach((file) => {
          formData.append('files', file);
        });

        const response = await fetch(`/api/libraries/${libraryId}/images`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Upload failed');
        }

        const result = await response.json();

        // Handle results
        let message = '';
        if (result.count > 0) {
          message += `Successfully uploaded ${result.count} image(s)`;
        }

        if (result.duplicates && result.duplicates.length > 0) {
          setDuplicates(result.duplicates);
          if (message) message += '. ';
          message += `${result.duplicates.length} duplicate(s) skipped`;
        }

        if (result.errors && result.errors.length > 0) {
          setErrors(result.errors);
        }

        setProgress(message || 'Upload complete');

        // Refresh the page to show new images
        if (result.count > 0) {
          if (onUploadComplete) {
            onUploadComplete();
          } else {
            router.refresh();
          }
        }

        // Clear progress after 3 seconds
        setTimeout(() => {
          setProgress('');
          setDuplicates([]);
          setErrors([]);
        }, 5000);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed');
      } finally {
        setUploading(false);
      }
    },
    [libraryId, router, onUploadComplete]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
      'image/heic': ['.heic'],
      'image/heif': ['.heif'],
    },
    disabled: uploading,
    multiple: true,
  });

  return (
    <div>
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-12 text-center cursor-pointer
          transition-colors duration-200
          ${
            isDragActive
              ? 'border-primary bg-primary/10'
              : 'border-border hover:border-primary/50'
          }
          ${uploading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div>
            <p className="text-lg font-medium">{progress}</p>
            <p className="text-sm text-muted-foreground mt-2">Please wait...</p>
          </div>
        ) : isDragActive ? (
          <div>
            <p className="text-lg font-medium">Drop the images here</p>
          </div>
        ) : (
          <div>
            <p className="text-lg font-medium mb-2">
              Drag & drop images here, or click to select
            </p>
            <p className="text-sm text-muted-foreground">
              Supports: JPG, PNG, HEIC, WEBP (HEIC/WEBP auto-convert to JPG)
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Duplicate images will be automatically detected and skipped
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {progress && !uploading && (
        <div className="mt-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200 px-4 py-3 rounded">
          {progress}
        </div>
      )}

      {duplicates.length > 0 && (
        <div className="mt-4 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200 px-4 py-3 rounded">
          <p className="font-medium mb-2">Duplicate images skipped:</p>
          <ul className="list-disc list-inside text-sm space-y-1">
            {duplicates.map((dup, index) => (
              <li key={index}>{dup.filename} (already exists in library)</li>
            ))}
          </ul>
        </div>
      )}

      {errors.length > 0 && (
        <div className="mt-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 px-4 py-3 rounded">
          <p className="font-medium mb-2">Upload errors:</p>
          <ul className="list-disc list-inside text-sm space-y-1">
            {errors.map((err, index) => (
              <li key={index}>
                {err.filename}: {err.error}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
