import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useApp } from '../store';
import { colors } from '../theme';
import { AppText, Logo } from './ui';

// Keep the native splash up until our own animated splash (same colours) is on screen.
SplashScreen.preventAutoHideAsync().catch(() => {});

const MIN_SHOW_MS = 1500;
const useNative = Platform.OS !== 'web';

// Full-screen splash shown over the app on launch. Stays until saved data has
// loaded and at least MIN_SHOW_MS has passed, then fades out.
export function Splash() {
  const { ready } = useApp();
  const [minTimePassed, setMinTimePassed] = useState(false);
  const [visible, setVisible] = useState(true);
  const fade = useRef(new Animated.Value(1)).current;
  const intro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    Animated.timing(intro, { toValue: 1, duration: 600, useNativeDriver: useNative }).start();
    const t = setTimeout(() => setMinTimePassed(true), MIN_SHOW_MS);
    return () => clearTimeout(t);
  }, [intro]);

  useEffect(() => {
    if (!ready || !minTimePassed) return;
    Animated.timing(fade, { toValue: 0, duration: 400, useNativeDriver: useNative }).start(() => setVisible(false));
  }, [ready, minTimePassed, fade]);

  if (!visible) return null;

  const scale = intro.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.root, { opacity: fade }]} accessibilityLabel="eDev Jobs is loading">
      <Animated.View style={{ alignItems: 'center', opacity: intro, transform: [{ scale }] }}>
        <Logo light size={52} />
        <AppText style={s.tagline}>Your next tech career starts here</AppText>
      </Animated.View>
      <View style={s.footer}>
        <View style={s.bar}>
          <View style={s.barFill} />
        </View>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  tagline: { color: colors.onDarkMuted, fontSize: 15, marginTop: 14, letterSpacing: 0.3 },
  footer: { position: 'absolute', bottom: 64, alignItems: 'center' },
  bar: { width: 64, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  barFill: { width: 28, height: 4, borderRadius: 2, backgroundColor: colors.brand },
});
