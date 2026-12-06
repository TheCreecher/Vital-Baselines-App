import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { Palette } from '@/constants/theme';

export default function AppTabs() {
  return (
    <NativeTabs backgroundColor={Palette.ink} tintColor={Palette.sky} iconColor={Palette.muted}>
      <NativeTabs.Trigger name="log" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Log</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="list.clipboard.fill" md="assignment" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="nutrition" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Nutrition</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Dashboard</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="dashboard" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="labs" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Medical</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="flask.fill" md="science" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="export" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Reports</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.and.arrow.up" md="ios_share" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
