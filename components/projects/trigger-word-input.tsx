'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface TriggerWordInputProps {
  projectId: string;
  initialValue: string | null;
}

export function TriggerWordInput({ projectId, initialValue }: TriggerWordInputProps) {
  const [value, setValue] = useState(initialValue || '');
  const [savedValue, setSavedValue] = useState(initialValue || '');
  const [isSaving, setIsSaving] = useState(false);

  const hasChanges = value !== savedValue;

  const handleSave = async () => {
    if (!hasChanges) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          triggerWord: value || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save trigger word');
      }

      setSavedValue(value);
      toast.success('Trigger word saved');
    } catch (error) {
      console.error('Error saving trigger word:', error);
      toast.error('Failed to save trigger word');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor="trigger-word" className="text-sm font-medium">
        Trigger Word
      </Label>
      <div className="flex gap-2 items-center">
        <Input
          id="trigger-word"
          type="text"
          placeholder="e.g., ohwx, sks, xyz"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={isSaving}
          className="w-80"
        />
        <Button
          onClick={handleSave}
          disabled={isSaving || !hasChanges}
          size="sm"
        >
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        This word will be prepended to each caption when exported.
      </p>
    </div>
  );
}
