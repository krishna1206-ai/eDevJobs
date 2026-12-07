import { Tabs } from 'expo-router';
import { colors, font } from '../../theme';

export default function CandidateTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Hide the tab bar while typing so the keyboard has room above the form.
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontFamily: font, fontSize: 15, fontWeight: '700' },
        tabBarItemStyle: { justifyContent: 'center' },
        tabBarStyle: { borderTopColor: colors.borderLight, height: 64 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="jobs" options={{ title: 'Jobs' }} />
      <Tabs.Screen name="applications" options={{ title: 'My applications' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
