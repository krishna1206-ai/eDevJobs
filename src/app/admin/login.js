import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card, Field, Logo } from '../../components/ui';
import { useApp } from '../../store';
import { colors } from '../../theme';

export default function AdminLogin() {
  const { adminLogin } = useApp();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function onLogin() {
    if (adminLogin(password)) {
      setError('');
      router.replace('/admin');
    } else {
      setError('Incorrect password. Please try again.');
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
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter admin password"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              returnKeyType="go"
              onSubmitEditing={onLogin}
              error={error}
            />
            <Button title="Log in" onPress={onLogin} disabled={!password} />
          </Card>

          {/* Demo hint: remove once real accounts are connected */}
          <AppText style={{ fontSize: 12, color: colors.muted, textAlign: 'center' }}>
            Demo password: admin123
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
