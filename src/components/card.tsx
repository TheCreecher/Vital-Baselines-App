import { Surface } from 'heroui-native';
import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/lib/cn';

type CardProps = {
  children: ReactNode;
  /** Render children as a divided list of rows (use with <ListRow>). */
  list?: boolean;
  /** Full-bleed media at the top, clipped by the card radius. */
  media?: ReactNode;
  /** Tighter inner padding for compact tiles. */
  compact?: boolean;
  className?: string;
};

/**
 * The one card container: a hairline-bordered navy panel. Do NOT hand-roll cards in screens.
 */
export function Card({ children, list, media, compact, className }: CardProps) {
  const base = 'rounded-3xl border border-border overflow-hidden';
  if (list) {
    const items = Children.toArray(children).filter(Boolean);
    return (
      <Surface className={cn(base, 'px-4', className)}>
        {items.map((child, i) => (
          <View key={i}>
            {i > 0 ? <View className="h-px bg-border" /> : null}
            {child}
          </View>
        ))}
      </Surface>
    );
  }
  if (media) {
    return (
      <Surface className={cn(base, className)}>
        {media}
        <View className="p-4 gap-3">{children}</View>
      </Surface>
    );
  }
  return <Surface className={cn(base, compact ? 'p-3 gap-2' : 'p-4 gap-3', className)}>{children}</Surface>;
}
