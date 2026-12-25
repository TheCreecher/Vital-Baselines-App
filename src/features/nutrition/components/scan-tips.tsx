import { Platform, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { IconBadge, type IconName, type Tint } from '@/components/icon-badge';
import { MintButton } from '@/components/mint-button';
import { Section } from '@/components/section';

type ScanTipsProps = {
  busy: boolean;
  error: string | null;
  onTake: (from: 'camera' | 'gallery') => void;
  /** 'lab' swaps the tips and privacy copy for scanning a printed lab report. */
  variant?: 'nutrition' | 'lab';
};

const TIPS: { icon: IconName; tint: Tint; title: string; body: string }[] = [
  { icon: 'gesture-swipe-horizontal', tint: 'mint', title: 'Flatten curved packaging', body: 'Press a can or pouch flat, or turn it so the label faces you straight on.' },
  { icon: 'white-balance-sunny', tint: 'amber', title: 'Avoid glare', body: 'Tilt away from lights and windows until no shine sits on the numbers.' },
  { icon: 'crop-free', tint: 'indigo', title: 'Fill the frame', body: 'Get close enough that the Nutrition Facts box fills the photo, then hold still.' },
  { icon: 'view-column-outline', tint: 'violet', title: 'One column per photo', body: 'If the panel wraps into two columns, take one photo of each column.' },
];

const LAB_TIPS: { icon: IconName; tint: Tint; title: string; body: string }[] = [
  { icon: 'white-balance-sunny', tint: 'amber', title: 'Avoid glare', body: 'Tilt the page away from lights and windows until no shine sits on the numbers.' },
  { icon: 'crop-free', tint: 'indigo', title: 'Fill the frame', body: 'Get close enough that the results table fills the photo, then hold still.' },
  { icon: 'view-column-outline', tint: 'violet', title: 'One column per photo', body: 'If the report has two columns of results, take one photo of each column.' },
  { icon: 'text-box-check-outline', tint: 'mint', title: 'Check every row', body: 'Reading is best-effort. Compare each row with the printed report before saving.' },
];

export function ScanTips({ busy, error, onTake, variant = 'nutrition' }: ScanTipsProps) {
  const lab = variant === 'lab';
  const tips = lab ? LAB_TIPS : TIPS;
  return (
    <ScrollView className="flex-1" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
      <Section title="Before you take the photo">
        <Card list>
          {tips.map((t) => (
            <View key={t.title} className="flex-row items-start gap-3 py-3">
              <IconBadge icon={t.icon} tint={t.tint} size="sm" />
              <View className="flex-1 gap-0.5">
                <Text className="text-sm font-semibold text-foreground">{t.title}</Text>
                <Text className="text-xs text-muted">{t.body}</Text>
              </View>
            </View>
          ))}
        </Card>
      </Section>

      <View className="gap-3">
        <MintButton label={busy ? 'Opening the photo…' : 'Take photo'} icon="camera-outline" onPress={() => onTake('camera')} disabled={busy} />
        <MintButton label="Choose from gallery" icon="image-outline" variant="ghost" onPress={() => onTake('gallery')} disabled={busy} />
        {error ? <Text className="text-sm text-rose">{error}</Text> : null}
      </View>

      <View className="gap-2">
        <Text className="text-xs text-muted">
          {lab ? 'The report' : 'The label'} is read on this phone. The photo is never uploaded, and it is deleted from the app when you save or close this screen. Nothing is saved until you
          confirm the values.
        </Text>
        {Platform.OS === 'android' ? (
          <Text className="text-xs text-muted">
            On Android, the text is read by Google’s ML Kit, which is built into the app. ML Kit sends Google usage and performance metrics: device and app
            details, an install identifier, how long reading took, the photo’s size and format, and error codes. Google’s published list of what it collects does not
            include the photo or the text it reads.
          </Text>
        ) : (
          <Text className="text-xs text-muted">On iPhone, the text is read by Apple’s built-in Vision framework.</Text>
        )}
      </View>
    </ScrollView>
  );
}
