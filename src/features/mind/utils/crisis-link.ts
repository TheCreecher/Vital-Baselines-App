import { Linking, Platform } from 'react-native';

/**
 * Dialer/text routes for the 988 card, same routes as the opening notice.
 * Separate from crisis-state.ts so bun check scripts never import react-native.
 */

export function openCrisisLine(kind: 'call' | 'text'): void {
  const url = kind === 'call' ? 'tel:988' : Platform.OS === 'android' ? 'sms:988?body=' : 'sms:988';
  void Linking.openURL(url).catch(() => undefined);
}
