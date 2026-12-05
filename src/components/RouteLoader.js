import { usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { AppText, Logo } from './ui';

const SHOW_MS = 450; // how long the loader stays before fading out
const useNative = Platform.OS !== 'web';

// Short loading screen shown each time the user moves to another page.
// The first page is covered by <Splash />, so the loader skips it.
export function RouteLoader() {
  const pathname = usePathname();
  const firstRoute = useRef(true);
  const [visible, setVisible] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (firstRoute.current) {
      firstRoute.current = false;
      return;
    }
    setVisible(true);
    opacity.setValue(1);
    const t = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: useNative }).start(({ finished }) => {
        if (finished) setVisible(false);
      });
    }, SHOW_MS);
    return () => clearTimeout(t);
  }, [pathname, opacity]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, s.root, { opacity }]}
      accessibilityLabel="Loading"
      accessibilityLiveRegion="polite"
    >
      <Logo size={30} />
      <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
      <AppText style={s.text}>Loading…</AppText>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', zIndex: 90 },
  text: { marginTop: 10, fontSize: 13, color: colors.muted },
});
