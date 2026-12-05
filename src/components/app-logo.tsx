import { Image } from '@/components/image';
import { cn } from '@/lib/cn';

const LOGO = require('../../assets/images/logo.png');

/** The app's mascot mark (the same art as the home-screen icon). */
export function AppLogo({ className }: { className?: string }) {
  return <Image source={LOGO} className={cn('size-9 rounded-xl', className)} contentFit="cover" accessibilityIgnoresInvertColors />;
}
