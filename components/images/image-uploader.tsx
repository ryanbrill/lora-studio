'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useRouter } from 'next/navigation';

interface ImageUploaderProps {
  projectId: string;
  onUploadComplete?: () => void;
}

export function ImageUploader({ projectId, onUploadComplete }: ImageUploaderProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      setUploading(true);
      setError(null);
      setProgress(`Uploading ${acceptedFiles.length} file(s)...`);

      try {
        const formData = new FormData();
        acceptedFiles.forEach((file) => {
          formData.append('files', file);
        });

        const response = await fetch(`/api/projects/${projectId}/images`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Upload failed');
        }

        const result = await response.json();
        setProgress(`Successfully uploaded ${result.count} image(s)`);

        // Refresh the page to show new images
        if (onUploadComplete) {
          onUploadComplete();
        } else {
          router.refresh();
        }

        // Clear progress after 2 seconds
        setTimeout(() => setProgress(''), 2000);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed');
      } finally {
        setUploading(false);
      }
    },
    [projectId, router, onUploadComplete]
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
    </div>
  );
}
