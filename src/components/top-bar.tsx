import { useState } from "react";
import { Text, View } from "react-native";

import { AppLogo } from "@/components/app-logo";
import { Chevron } from "@/components/chevron";
import { Icon } from "@/components/icon-badge";
import { PillToggle } from "@/components/pill-toggle";
import { Pressable } from "@/components/pressable";
import { Palette } from "@/constants/theme";
import { ProfileSheet } from "@/features/profile/components/profile-sheet";
import {
  useActiveProfile,
  useProfileStore,
} from "@/features/profile/store/profile-store";
import {
  displayName,
  useSettingsStore,
  useUIStore,
} from "@/features/settings/store/settings-store";

type System = "imperial" | "metric" | "mixed";

const SYSTEMS: System[] = ["imperial", "metric"];

/** App name + settings gear, then the profile chip and unit system pill, at the top of every tab. */
export function TopBar({ showUnits = true }: { showUnits?: boolean }) {
  const profile = useActiveProfile();
  const appName = useSettingsStore((s) => s.appName);
  const openSettings = useUIStore((s) => s.openSettings);
  const setUnit = useProfileStore((s) => s.setUnit);
  const [open, setOpen] = useState(false);
  const { weight, length } = profile.units;
  const system: System = weight === "kg" && length === "cm" ? "metric" : weight === "lb" && length === "in" ? "imperial" : "mixed";
  const setSystem = (v: System) => {
    setUnit("weight", v === "metric" ? "kg" : "lb");
    setUnit("length", v === "metric" ? "cm" : "in");
    setUnit("fluid", v === "metric" ? "ml" : "oz");
  };
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3 px-1">
        <AppLogo />
        <Text
          accessibilityRole="header"
          className="flex-1 text-2xl font-bold text-foreground"
        >
          {displayName(appName)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          onPress={openSettings}
          className="size-11 items-center justify-center rounded-full border border-border bg-surface"
        >
          <Icon name="cog-outline" size={22} color={Palette.text} />
        </Pressable>
      </View>
      <View className="flex-row items-center justify-between gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Profile ${profile.name}. Change profile or units`}
          onPress={() => setOpen(true)}
          className="flex-row items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3"
        >
          <View className="size-8 rounded-full bg-inset items-center justify-center">
            <Icon name="account" size={18} color={Palette.lavender} />
          </View>
          <Text className="text-base text-foreground">{profile.name}</Text>
          <Chevron direction="down" size={18} color={Palette.lavender} />
        </Pressable>
        {showUnits ? (
          <View className="rounded-full border border-border bg-surface p-0.5">
            <PillToggle
              values={SYSTEMS}
              labels={["lb · in", "kg · cm"]}
              value={system}
              onChange={setSystem}
              size="md"
            />
          </View>
        ) : null}
        <ProfileSheet open={open} onClose={() => setOpen(false)} />
      </View>
    </View>
  );
}
