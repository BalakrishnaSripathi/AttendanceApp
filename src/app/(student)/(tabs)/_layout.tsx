import { Tabs } from 'expo-router';

// Tab bar is hidden: screens are reached from the home cards and the profile drawer,
// and each screen's header back button returns to Home.
export default function StudentTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="leaves" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
