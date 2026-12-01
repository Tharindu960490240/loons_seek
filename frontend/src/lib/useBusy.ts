'use client';
import { useCallback, useRef, useState } from 'react';
import { useToast } from '@/components/Toast';

/**
 * One busy flag for a screen's server actions. `run(key, fn)`:
 * - marks `key` busy (so that button shows its spinner and the others can be disabled),
 * - ignores repeat clicks while anything is still waiting for the server,
 * - shows the server's error message if it fails, and always clears the flag.
 * Returns fn's result, or undefined if it failed or was ignored.
 */
export function useBusy() {
  const [busy, setBusy] = useState<string | null>(null);
  const running = useRef(false);
  const toast = useToast();
  const run = useCallback(
    async <T,>(key: string, fn: () => Promise<T>): Promise<T | undefined> => {
      if (running.current) return undefined;
      running.current = true;
      setBusy(key);
      try {
        return await fn();
      } catch (e) {
        toast((e as Error).message, 'error');
        return undefined;
      } finally {
        running.current = false;
        setBusy(null);
      }
    },
    [toast],
  );
  return { busy, run, isBusy: (key: string) => busy === key, anyBusy: busy !== null };
}
