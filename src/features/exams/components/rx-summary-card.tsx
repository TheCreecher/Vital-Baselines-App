import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge } from '@/components/icon-badge';
import type { LogEntry } from '@/features/log/types/log';
import { cn } from '@/lib/cn';
import { examDateOf, latestRxEntry } from '@/features/exams/utils/rx';
import { MS, fmtDate } from '@/lib/dates';

const RX_COLS = ['sph', 'cyl', 'axis', 'add'] as const;

/** The current glasses (and contacts) prescription, with exam date and when the next annual exam is due. */
export function RxSummaryCard({ entries, now }: { entries: LogEntry[]; now: number }) {
  const gl = latestRxEntry(entries, 'gl');
  const cl = latestRxEntry(entries, 'cl');
  const exam = gl ?? cl;
  const examAt = exam ? new Date(examDateOf(exam)).getTime() : undefined;
  const dueIn = examAt !== undefined ? Math.round((examAt + 365 * MS.day - now) / MS.day) : undefined;

  return (
    <Card compact className="gap-2 px-3">
      <View className="flex-row items-center gap-2.5">
        <IconBadge icon="glasses" tint="violet" />
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-semibold text-foreground">Current prescription</Text>
          <Text className="text-xs text-muted" numberOfLines={1}>
            {exam ? `Exam ${fmtDate(examDateOf(exam))}${typeof exam.values.exam_kind === 'string' ? ` · ${exam.values.exam_kind}` : ''}` : 'No prescription logged yet'}
          </Text>
        </View>
        {dueIn !== undefined ? (
          <View className={cn('rounded-full px-2.5 py-1', dueIn < 0 ? 'bg-rose/20' : 'bg-inset')}>
            <Text className={cn('text-xs font-semibold', dueIn < 0 ? 'text-rose' : 'text-lavender')}>{dueIn < 0 ? `Exam overdue ${-dueIn} d` : `Next exam ${dueIn} d`}</Text>
          </View>
        ) : null}
      </View>
      {gl ? <RxTable entry={gl} prefix="gl" title={`Glasses${typeof gl.values.rx_pd === 'number' ? ` · PD ${gl.values.rx_pd} mm` : ''}`} /> : null}
      {cl ? <RxTable entry={cl} prefix="cl" title="Contacts" contacts /> : null}
    </Card>
  );
}

function RxTable({ entry, prefix, title, contacts }: { entry: LogEntry; prefix: 'gl' | 'cl'; title: string; contacts?: boolean }) {
  const cols: string[] = contacts ? [...RX_COLS, 'bc', 'dia'] : [...RX_COLS, 'prism'];
  return (
    <View className="gap-1 rounded-xl bg-inset px-3 py-2">
      <Text className="text-xs font-semibold uppercase tracking-wider text-lavender">{title}</Text>
      <View className="flex-row">
        <Text className="w-8 text-xs text-dim" />
        {cols.map((c) => (
          <Text key={c} className="flex-1 text-center text-xs text-dim">
            {c.toUpperCase()}
          </Text>
        ))}
      </View>
      {(['od', 'os'] as const).map((eye) => (
        <View key={eye} className="flex-row">
          <Text className="w-8 text-xs font-semibold text-muted">{eye.toUpperCase()}</Text>
          {cols.map((c) => {
            const v = entry.values[`${prefix}_${eye}_${c}`];
            return (
              <Text key={c} className="flex-1 text-center text-sm text-foreground" numberOfLines={1}>
                {v === undefined ? '—' : String(v)}
              </Text>
            );
          })}
        </View>
      ))}
    </View>
  );
}
