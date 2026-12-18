import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/shared/auth/AuthProvider';
import { can } from '@/shared/auth/roles';
import { Icon } from '@/shared/components/Icon';
import { colors } from '@/shared/theme';

// Two bottom tabs, Dashboard and My Attendance, for Staff / Instructor. The other screens in this group are
// reached from the home cards and the profile drawer, hide the bar, and their back button returns to Home.
export default function StaffTabsLayout() {
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  // Taller than the default so the labels are not clipped under the 22 px icons.
  const bar = can(session, 'selfAttendance')
    ? { height: 62 + insets.bottom, paddingTop: 4, paddingBottom: insets.bottom + 6 }
    : ({ display: 'none' } as const);
  // Not `href: null`: that also makes the route unreachable (it redirects to the first tab). Only the button goes.
  const hidden = {
    tabBarButton: () => null,
    tabBarItemStyle: { display: 'none' },
    tabBarStyle: { display: 'none' },
  } as const;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Dashboard',
          tabBarStyle: bar,
          tabBarIcon: ({ color }) => <Icon name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="my-attendance"
        options={{
          title: 'My Attendance',
          tabBarStyle: bar,
          tabBarIcon: ({ color }) => <Icon name="attendance" color={color} />,
        }}
      />
      <Tabs.Screen name="classes" options={hidden} />
      <Tabs.Screen name="approvals" options={hidden} />
      <Tabs.Screen name="account" options={hidden} />
    </Tabs>
  );
}
