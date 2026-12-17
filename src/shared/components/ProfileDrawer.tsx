import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Animated,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  Modal,
  Platform,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/shared/auth/AuthProvider';
import { Avatar } from '@/shared/components/Avatar';
import { Icon, iconSize, type IconName } from '@/shared/components/Icon';
import { exportLogs } from '@/shared/services/appLog';
import { brandGradient, colors } from '@/shared/theme';

export type DrawerProfile = {
  name: string;
  userId: string;
  idLabel: string;
  gender?: string | null;
  info?: string | null;
  imageUri?: string | null;
};

type ProfileDrawerProps = {
  visible: boolean;
  onClose: () => void;
  profile: DrawerProfile | null;
};

type MenuItem = { key: string; label: string; icon: IconName; run: () => void; danger?: boolean };

const ANIMATION_MS = 240;

export function confirmLogout(signOut: () => Promise<void>) {
  // react-native-web's Alert.alert ignores buttons, so the confirm callback would never run on web.
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.('Do you want to log out of MCP Attendance?') ?? true) {
      void signOut();
    }
    return;
  }
  Alert.alert('Log out', 'Do you want to log out of MCP Attendance?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: () => void signOut() },
  ]);
}

/**
 * Left slide-in drawer rendered in a Modal, so it always sits above the dashboard.
 * Two separate layers: a dark backdrop (fades in, closes on tap) and an opaque white panel
 * (slides in). Styles that must apply to Animated.View use `style`, not NativeWind classes.
 */
export function ProfileDrawer({ visible, onClose, profile }: ProfileDrawerProps) {
  const { session, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.round(Math.min(width * 0.84, 380));

  const [progress] = useState(() => new Animated.Value(0));
  const [mounted, setMounted] = useState(visible);
  // Mount immediately when opened; unmount only after the close animation finishes.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: ANIMATION_MS,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, progress]);

  const isStudent = session?.role === 'STUDENT';
  const go = (path: string) => () => router.push(path as never);

  const items: MenuItem[] = [
    { key: 'profile', label: 'Update Profile', icon: 'edit', run: go(isStudent ? '/(student)/(tabs)/profile' : '/(staff)/(tabs)/account') },
    { key: 'attendance', label: 'Attendance', icon: 'attendance', run: go(isStudent ? '/(student)/(tabs)/history' : '/(staff)/attendance') },
    ...(isStudent
      ? []
      : [{ key: 'face', label: 'Face Registration', icon: 'face', run: go('/(staff)/face-registration') } as MenuItem]),
    { key: 'leaves', label: 'Leaves', icon: 'leaves', run: go(isStudent ? '/(student)/(tabs)/leaves' : '/(staff)/(tabs)/approvals') },
    { key: 'holidays', label: 'Holidays', icon: 'holiday', run: go('/holidays') },
    { key: 'password', label: 'Reset Password', icon: 'lock', run: go('/reset-password') },
    { key: 'privacy', label: 'Privacy & Policy', icon: 'privacy', run: go('/privacy') },
    {
      key: 'logs',
      label: 'Share App Logs',
      icon: 'share',
      run: () => void Share.share({ title: 'MCP Attendance logs', message: exportLogs() }),
    },
    { key: 'logout', label: 'Logout', icon: 'logout', danger: true, run: () => confirmLogout(signOut) },
  ];

  const select = (item: MenuItem) => {
    onClose();
    // Let the close animation start before navigating / opening dialogs.
    setTimeout(item.run, 180);
  };

  if (!mounted) return null;

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-drawerWidth, 0] });

  return (
    <Modal
      visible
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={StyleSheet.absoluteFill}>
        {/* Backdrop layer: dims and blocks the dashboard; tap to close. */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close menu" />
        </Animated.View>

        {/* Drawer layer: solid white panel above the backdrop. */}
        <Animated.View style={[styles.panel, { width: drawerWidth, transform: [{ translateX }] }]}>
          <LinearGradient
            colors={brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ paddingTop: insets.top + 20, paddingBottom: 20, paddingHorizontal: 20 }}>
            <Avatar uri={profile?.imageUri} name={profile?.name} size={64} ring />
            <Text className="mt-3 text-lg font-bold text-white" numberOfLines={1}>
              {profile?.name ?? '—'}
            </Text>
            {profile ? (
              <View className="mt-1 gap-0.5">
                <Text className="text-xs text-white" numberOfLines={1}>
                  User ID: {profile.userId}
                </Text>
                <Text className="text-xs text-white">{profile.idLabel}</Text>
                {profile.gender ? (
                  <Text className="text-xs text-white">
                    Gender: {profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1).toLowerCase()}
                  </Text>
                ) : null}
                {profile.info ? (
                  <Text className="text-xs text-white" numberOfLines={2}>
                    {profile.info}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </LinearGradient>

          <ScrollView
            style={styles.menu}
            contentContainerStyle={{ paddingVertical: 8, paddingBottom: insets.bottom + 16 }}
            showsVerticalScrollIndicator={false}>
            {items.map((item) => (
              <View key={item.key}>
                {item.danger ? <View style={styles.separator} /> : null}
                <Pressable
                  onPress={() => select(item)}
                  android_ripple={{ color: colors.iconBg }}
                  style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.background }]}>
                  <View
                    style={[styles.itemIcon, { backgroundColor: item.danger ? '#FDECEA' : colors.iconBg }]}>
                    <Icon name={item.icon} size={iconSize.menu} color={item.danger ? colors.error : colors.primary} />
                  </View>
                  <Text
                    style={[styles.itemLabel, { color: item.danger ? colors.error : colors.text }]}
                    numberOfLines={1}>
                    {item.label}
                  </Text>
                  {!item.danger ? (
                    <Icon name="chevronRight" size={iconSize.small} color={colors.textMuted} />
                  ) : null}
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFFFFF',
    zIndex: 10,
    elevation: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    overflow: 'hidden',
  },
  menu: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: {
    flex: 1,
    marginLeft: 16,
    fontSize: 15,
    fontWeight: '500',
  },
  separator: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: colors.border,
    marginHorizontal: 20,
    marginVertical: 6,
  },
});
