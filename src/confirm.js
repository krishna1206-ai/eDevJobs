import { Alert, Platform } from 'react-native';

// Yes/No confirmation that works on phones and in the browser
// (React Native's Alert buttons do nothing on web).
export function confirm(title, message, confirmText = 'OK', cancelText = 'Cancel') {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

// Simple message that works on phones and in the browser.
export function notify(title, message) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
