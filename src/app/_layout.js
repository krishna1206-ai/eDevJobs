import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { RouteLoader } from '../components/RouteLoader';
import { Splash } from '../components/Splash';
import { AppProvider } from '../store';
import { colors, font } from '../theme';

export default function RootLayout() {
  return (
    <AppProvider>
      <View style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.dark,
          headerTitleStyle: { fontFamily: font, fontWeight: '700' },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(candidate)" options={{ headerShown: false }} />
        <Stack.Screen name="job/[id]" options={{ title: 'Job details' }} />
        <Stack.Screen name="apply/[id]" options={{ title: 'Apply' }} />
        <Stack.Screen name="success" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="onboarding" options={{ title: 'Your details' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy Policy' }} />
        <Stack.Screen name="sign-in" options={{ title: 'Sign in' }} />
        <Stack.Screen name="forgot-password" options={{ title: 'Reset password' }} />
        <Stack.Screen name="admin/login" options={{ title: 'Recruiter login' }} />
        <Stack.Screen name="admin/index" options={{ title: 'Admin dashboard' }} />
        <Stack.Screen name="admin/new-job" options={{ title: 'Post a job' }} />
        <Stack.Screen name="admin/list" options={{ title: 'List' }} />
        <Stack.Screen name="admin/job/[id]" options={{ title: 'Applicants' }} />
      </Stack>
      <RouteLoader />
      <Splash />
      </View>
    </AppProvider>
  );
}
