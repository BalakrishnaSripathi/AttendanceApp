import { Tabs } from 'expo-router';

// Tab bar is hidden: screens are reached from the home cards and the profile drawer,
// and each screen's header back button returns to Home.
export default function StaffTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="classes" />
      <Tabs.Screen name="approvals" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
