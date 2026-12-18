import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

/** Standard icon sizes — use these instead of ad-hoc numbers so icons stay consistent. */
export const iconSize = {
  card: 28, // dashboard card icons (inside a 56 px circle)
  header: 22, // hamburger, logout and other header buttons
  back: 20, // back arrows
  menu: 22, // drawer menu items
  inline: 18, // icons inside rows, fields and banners
  small: 16,
} as const;

// Logical icon names → SF Symbols (iOS) and Material Symbols (Android / web).
const icons = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  history: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' },
  leaves: { ios: 'calendar', android: 'event_available', web: 'event_available' },
  profile: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  face: { ios: 'faceid', android: 'face', web: 'face' },
  faceScan: { ios: 'person.crop.square.badge.camera', android: 'center_focus_strong', web: 'center_focus_strong' },
  attendance: { ios: 'doc.text.fill', android: 'description', web: 'description' },
  switchRole: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  power: { ios: 'power', android: 'power_settings_new', web: 'power_settings_new' },
  menu: { ios: 'line.3.horizontal', android: 'menu', web: 'menu' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  chevronLeft: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  edit: { ios: 'square.and.pencil', android: 'edit', web: 'edit' },
  lock: { ios: 'lock.rotation', android: 'lock_reset', web: 'lock_reset' },
  privacy: { ios: 'hand.raised.fill', android: 'privacy_tip', web: 'privacy_tip' },
  copy: { ios: 'doc.on.doc', android: 'content_copy', web: 'content_copy' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  holiday: { ios: 'sun.max.fill', android: 'beach_access', web: 'beach_access' },
  calendar: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  login: { ios: 'arrow.right.circle.fill', android: 'login', web: 'login' },
  classes: { ios: 'book.fill', android: 'school', web: 'school' },
  reports: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
  groups: { ios: 'person.3.fill', android: 'groups', web: 'groups' },
  location: { ios: 'location.fill', android: 'location_on', web: 'location_on' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  error: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
  pending: { ios: 'hourglass', android: 'hourglass_top', web: 'hourglass_top' },
  fingerprint: { ios: 'touchid', android: 'fingerprint', web: 'fingerprint' },
  shield: { ios: 'checkmark.shield.fill', android: 'verified_user', web: 'verified_user' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  camera: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' },
} satisfies Record<string, SymbolName>;

export type IconName = keyof typeof icons;

type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
};

export function Icon({ name, size = iconSize.menu, color = '#1769AA' }: IconProps) {
  // Explicit width/height keep the native symbol view from growing beyond `size`.
  return (
    <SymbolView
      name={icons[name]}
      size={size}
      tintColor={color}
      resizeMode="scaleAspectFit"
      style={{ width: size, height: size }}
    />
  );
}
