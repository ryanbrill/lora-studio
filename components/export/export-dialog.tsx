'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ExportDialogProps {
  projectId: string;
  defaultResolution?: string;
  children?: React.ReactNode;
}

export function ExportDialog({
  projectId,
  defaultResolution,
  children,
}: ExportDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [applyCrops, setApplyCrops] = React.useState(true);
  const [targetResolution, setTargetResolution] = React.useState(
    defaultResolution || '512x512'
  );
  const [format, setFormat] = React.useState<'jpeg' | 'png'>('jpeg');
  const [isExporting, setIsExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleExport = async () => {
    setIsExporting(true);
    setError(null);

    try {
      const response = await fetch(`/api/projects/${projectId}/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          applyCrops,
          targetResolution,
          format,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to export project');
      }

      // Get the filename from the Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'export.zip';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      // Download the file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      // Close dialog on success
      setOpen(false);
    } catch (err) {
      console.error('Export error:', err);
      setError(err instanceof Error ? err.message : 'Failed to export project');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || <Button>Export Project</Button>}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export Project</DialogTitle>
          <DialogDescription>
            Configure your export settings. The project will be exported as a ZIP
            file containing images and caption text files.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Apply Crops Checkbox */}
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="apply-crops"
              checked={applyCrops}
              onChange={(e) => setApplyCrops(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            <Label htmlFor="apply-crops" className="cursor-pointer">
              Apply crops (export cropped regions)
            </Label>
          </div>

          {/* Target Resolution Select */}
          <div className="grid gap-2">
            <Label htmlFor="target-resolution">Target Resolution</Label>
            <Select value={targetResolution} onValueChange={setTargetResolution}>
              <SelectTrigger id="target-resolution">
                <SelectValue placeholder="Select resolution" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="512x512">512x512</SelectItem>
                <SelectItem value="768x768">768x768</SelectItem>
                <SelectItem value="1024x1024">1024x1024</SelectItem>
                <SelectItem value="2048x2048">2048x2048</SelectItem>
                <SelectItem value="">Original Size</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Format Select */}
          <div className="grid gap-2">
            <Label htmlFor="format">Output Format</Label>
            <Select value={format} onValueChange={(value) => setFormat(value as 'jpeg' | 'png')}>
              <SelectTrigger id="format">
                <SelectValue placeholder="Select format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="jpeg">JPEG</SelectItem>
                <SelectItem value="png">PNG</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800">
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isExporting}
          >
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={isExporting}>
            {isExporting ? 'Exporting...' : 'Export'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
