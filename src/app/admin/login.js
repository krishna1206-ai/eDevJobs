import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card, Field, Logo } from '../../components/ui';
import { useApp } from '../../store';
import { colors } from '../../theme';

export default function AdminLogin() {
  const { adminLogin } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onLogin() {
    if (busy || !email.trim() || !password) return;
    setBusy(true);
    const message = await adminLogin(email, password);
    setBusy(false);
    if (message) {
      setError(message);
    } else {
      setError('');
      router.replace('/admin');
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Logo size={32} />
            <AppText style={{ fontSize: 22, fontWeight: '800', marginTop: 8 }}>Recruiter login</AppText>
            <AppText style={{ fontSize: 14, color: colors.muted, textAlign: 'center' }}>
              Post jobs, review applicants and hire.
            </AppText>
          </View>

          <Card style={{ gap: 16 }}>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              returnKeyType="go"
              onSubmitEditing={onLogin}
              error={error}
            />
            <Button title={busy ? 'Logging in…' : 'Log in'} onPress={onLogin} disabled={busy || !email.trim() || !password} />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
