import { useUniwind } from 'uniwind';

import { Image } from '@/components/image';
import { cn } from '@/lib/cn';

const LOGO_LIGHT = require('../../assets/images/logo-light.png');
const LOGO_DARK = require('../../assets/images/logo-dark.png');

/** The split "VB" mark, in the variant drawn for the current theme. */
export function AppLogo({ className }: { className?: string }) {
  const { theme } = useUniwind();
  return (
    <Image
      source={theme === 'light' ? LOGO_LIGHT : LOGO_DARK}
      className={cn('size-9 rounded-xl border border-border', className)}
      contentFit="cover"
      accessibilityLabel="Vital Baselines logo"
      accessibilityIgnoresInvertColors
    />
  );
}
