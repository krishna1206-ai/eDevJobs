import { Redirect, router } from 'expo-router';
import { CANDIDATE_SIGN_IN } from '../components/AccountCard';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card, Field, Logo } from '../components/ui';
import { useApp } from '../store';
import { colors } from '../theme';
import { isEmail } from '../utils';

// Candidate sign-in with a one-time code sent by email (no password).
// Signing in keeps applications available on any phone or browser.
export default function SignIn() {
  if (!CANDIDATE_SIGN_IN) return <Redirect href="/jobs" />;
  return <SignInForm />;
}

function SignInForm() {
  const { profile, sendLoginCode, verifyLoginCode } = useApp();
  const [email, setEmail] = useState(profile.email || '');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('email');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSend() {
    if (busy) return;
    if (!isEmail(email)) {
      setError('Please enter a valid email.');
      return;
    }
    setBusy(true);
    const message = await sendLoginCode(email);
    setBusy(false);
    setError(message);
    if (!message) {
      setCode('');
      setStep('code');
    }
  }

  async function onVerify() {
    if (busy) return;
    if (!/^\d{6,10}$/.test(code.trim())) {
      setError('Please enter the code from the email.');
      return;
    }
    setBusy(true);
    const message = await verifyLoginCode(email, code);
    setBusy(false);
    setError(message);
    if (!message) {
      if (router.canGoBack()) router.back();
      else router.replace('/applications');
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20, width: '100%', maxWidth: 480, alignSelf: 'center' }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Logo size={32} />
            <AppText style={{ fontSize: 22, fontWeight: '800', marginTop: 8 }}>
              {step === 'email' ? 'Sign in to keep your applications' : 'Check your email'}
            </AppText>
            <AppText style={{ fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 20 }}>
              {step === 'email'
                ? 'We’ll email you a code. No password needed. Your applications on this device move to your account.'
                : `We sent a code to ${email.trim()}. It may take a minute, and can land in spam.`}
            </AppText>
          </View>

          <Card style={{ gap: 16 }}>
            {step === 'email' ? (
              <>
                <Field
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  returnKeyType="send"
                  onSubmitEditing={onSend}
                  error={error}
                />
                <Button title={busy ? 'Sending…' : 'Send code'} onPress={onSend} disabled={busy || !email.trim()} />
              </>
            ) : (
              <>
                <Field
                  label="Code"
                  value={code}
                  onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 10))}
                  placeholder="123456"
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  returnKeyType="go"
                  onSubmitEditing={onVerify}
                  error={error}
                />
                <Button title={busy ? 'Checking…' : 'Sign in'} onPress={onVerify} disabled={busy || !code} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Pressable
                    onPress={() => {
                      setStep('email');
                      setError('');
                    }}
                    accessibilityRole="button"
                    hitSlop={8}
                  >
                    <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>Change email</AppText>
                  </Pressable>
                  <Pressable onPress={onSend} accessibilityRole="button" hitSlop={8} disabled={busy}>
                    <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>Send a new code</AppText>
                  </Pressable>
                </View>
              </>
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
