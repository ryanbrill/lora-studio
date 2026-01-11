'use client';

import { useState } from 'react';
import { CropRegion } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CropListProps {
  crops: CropRegion[];
  imageUrl: string;
  onSetActive: (cropId: string) => Promise<void>;
  onDelete: (cropId: string) => Promise<void>;
  onRefresh: () => void;
}

export function CropList({
  crops,
  imageUrl,
  onSetActive,
  onDelete,
  onRefresh,
}: CropListProps) {
  const [processing, setProcessing] = useState<string | null>(null);

  const handleSetActive = async (cropId: string) => {
    setProcessing(cropId);
    try {
      await onSetActive(cropId);
      onRefresh();
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (cropId: string) => {
    if (!confirm('Are you sure you want to delete this crop region?')) {
      return;
    }

    setProcessing(cropId);
    try {
      await onDelete(cropId);
      onRefresh();
    } finally {
      setProcessing(null);
    }
  };

  if (crops.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Saved Crops</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No crop regions saved yet. Use the crop tool above to create one.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Saved Crops ({crops.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {crops.map((crop) => (
          <div
            key={crop.id}
            className={`border rounded-lg p-3 ${
              crop.isActive ? 'border-primary bg-primary/5' : ''
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h4 className="font-medium flex items-center gap-2">
                  {crop.name || 'Unnamed crop'}
                  {crop.isActive && (
                    <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </h4>
                <p className="text-sm text-muted-foreground">
                  Position: ({crop.x}, {crop.y})
                </p>
                <p className="text-sm text-muted-foreground">
                  Size: {crop.width} × {crop.height}
                </p>
              </div>
            </div>

            <div className="flex gap-2 mt-3">
              {!crop.isActive && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSetActive(crop.id)}
                  disabled={processing === crop.id}
                >
                  {processing === crop.id ? 'Setting...' : 'Set Active'}
                </Button>
              )}
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleDelete(crop.id)}
                disabled={processing === crop.id}
              >
                {processing === crop.id ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
