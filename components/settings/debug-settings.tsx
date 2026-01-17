'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';

const DEBUG_MODE_KEY = 'lora-studio-caption-debug';

export function DebugSettings() {
  const [debugMode, setDebugMode] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Load setting from localStorage on mount
  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(DEBUG_MODE_KEY);
    if (saved !== null) {
      setDebugMode(saved === 'true');
    }
  }, []);

  const handleToggle = (checked: boolean) => {
    setDebugMode(checked);
    localStorage.setItem(DEBUG_MODE_KEY, String(checked));
  };

  // Prevent hydration mismatch
  if (!mounted) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Debug Settings</CardTitle>
        <CardDescription>
          Developer tools for testing and debugging AI caption generation
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="debug-mode">Caption Debug Mode</Label>
            <p className="text-sm text-muted-foreground">
              Enable detailed logging and save debug images for caption generation
            </p>
          </div>
          <Switch
            id="debug-mode"
            checked={debugMode}
            onCheckedChange={handleToggle}
          />
        </div>

        {debugMode && (
          <Alert>
            <AlertDescription>
              <div className="space-y-2 text-sm">
                <p className="font-semibold">Debug mode is enabled. You'll see:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Detailed console logs in browser DevTools</li>
                  <li>Full prompts sent to AI providers</li>
                  <li>Image dimensions and crop information</li>
                  <li>Debug images saved to <code className="bg-muted px-1 py-0.5 rounded">/debug-captions/</code></li>
                </ul>
                <p className="text-xs text-muted-foreground mt-3">
                  Open your browser's DevTools Console (F12) to see debug output when generating captions.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
