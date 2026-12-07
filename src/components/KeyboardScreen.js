import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { KeyboardAvoidingView } from 'react-native';

// Wraps a form so the keyboard never covers the field being typed in.
// Android apps are edge-to-edge, so the window no longer shrinks for the keyboard:
// 'padding' is needed on both platforms (Expo keyboard-handling guide). The offset is the
// navigation header's height (0 on screens without one).
export function KeyboardScreen({ children, style }) {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={[{ flex: 1 }, style]}>
      {children}
    </KeyboardAvoidingView>
  );
}
