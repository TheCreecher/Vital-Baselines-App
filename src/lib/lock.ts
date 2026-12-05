import * as LocalAuthentication from 'expo-local-authentication';
import { Alert } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { usePrefsStore } from '@/features/prefs/store/prefs-store';

let authenticating = false;

/** True while the system unlock prompt is up; the lock gate ignores the app-state change it causes. */
export const isAuthenticating = () => authenticating;

export async function authenticate(reason: string): Promise<boolean> {
  authenticating = true;
  try {
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: reason, cancelLabel: 'Cancel' });
    return res.success;
  } finally {
    setTimeout(() => {
      authenticating = false;
    }, 800);
  }
}

/** Turns the app lock on (after checking the phone has a lock set) or off (after confirming it is the owner). */
export async function toggleAppLock(on: boolean): Promise<void> {
  const setLock = usePrefsStore.getState().setLock;
  if (!on) {
    const ok = await authenticate('Confirm to turn off the app lock');
    if (ok) setLock(false);
    return;
  }
  const [hardware, enrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
  if (!hardware || !enrolled) {
    Alert.alert('Set up a phone lock first', 'Add a fingerprint, face unlock or a passcode in your phone settings, then turn this on.');
    return;
  }
  const ok = await authenticate('Confirm to lock this app');
  if (!ok) return;
  Presets.System.notificationSuccess();
  setLock(true);
}
