import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Text, View } from 'react-native';

import { ProgressBar } from '@/components/progress-bar';
import { Palette } from '@/constants/theme';
import { rehydrateAll } from '@/features/storage/utils/rehydrate-all';
import { hotCutoff } from '@/lib/archive';
import { boot } from '@/lib/boot';
import { deviceKV } from '@/lib/db';
import { ARCHIVE_KINDS, compactKind, pendingCount } from '@/lib/storage-core/archive';

/**
 * Moves rows older than 90 days into monthly archive blocks, one kind at a time with a pause
 * between kinds, so a long history never freezes the first frame. Shown only when there is work.
 */
export function DataPrep() {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    const cutoff = hotCutoff();
    const pending = ARCHIVE_KINDS.map((k) => ({ kind: k, n: pendingCount(deviceKV, k, cutoff) }));
    const total = pending.reduce((n, p) => n + p.n, 0);
    if (total === 0) {
      if (boot.migratedThisBoot) void rehydrateAll();
      return;
    }
    setProgress({ done: 0, total });
    let cancelled = false;
    let i = 0;
    let done = 0;
    const step = () => {
      if (cancelled) return;
      if (i >= pending.length) {
        void rehydrateAll().then(() => setProgress(null));
        return;
      }
      done += compactKind(deviceKV, pending[i].kind, cutoff);
      i += 1;
      setProgress({ done, total });
      setTimeout(step, 16);
    };
    const t = setTimeout(step, 32);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  if (!progress) return null;
  return (
    <Modal visible transparent={false} animationType="none" statusBarTranslucent>
      <View className="flex-1 items-center justify-center gap-4 bg-background px-5">
        <ActivityIndicator color={Palette.mint} />
        <Text className="text-lg font-semibold text-foreground">Preparing your data…</Text>
        <Text className="text-center text-sm text-muted">Moving records older than 90 days into monthly blocks on this phone. Nothing is removed.</Text>
        <ProgressBar value={progress.total === 0 ? 1 : progress.done / progress.total} className="w-full" />
      </View>
    </Modal>
  );
}
