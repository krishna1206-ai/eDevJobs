import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardScreen } from '../components/KeyboardScreen';
import { AppText, Button, Card, Field, Logo } from '../components/ui';
import { useApp } from '../store';
import { colors } from '../theme';
import { isEmail } from '../utils';

const MIN_PASSWORD = 8;

// Forgot password, for candidates and recruiters:
// 1. enter email -> a reset code is emailed; 2. enter the code and a new password.
// Opened from Sign in (?next=...) or Recruiter login (?from=admin).
export default function ForgotPassword() {
  const { next, from, email: emailParam } = useLocalSearchParams();
  const { requestPasswordReset, resetPassword } = useApp();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState(typeof emailParam === 'string' ? emailParam : '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function onSend() {
    if (busy) return;
    if (!isEmail(email)) {
      setErrors({ email: 'Please enter a valid email.' });
      return;
    }
    setBusy(true);
    const message = await requestPasswordReset(email);
    setBusy(false);
    if (message) {
      setErrors({ form: message });
      return;
    }
    setErrors({});
    setNotice(step === 'code' ? 'A new code is on its way.' : '');
    setStep('code');
  }

  async function onReset() {
    if (busy) return;
    const e = {};
    if (!/^\d{6,10}$/.test(code.trim())) e.code = 'Please enter the code from the email.';
    if (password.length < MIN_PASSWORD) e.password = `Please use at least ${MIN_PASSWORD} characters.`;
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    const result = await resetPassword(email, code, password);
    setBusy(false);
    if (result.error) {
      setErrors({ form: result.error });
      return;
    }
    if (result.isRecruiter) router.replace('/admin');
    else router.replace(typeof next === 'string' && next.startsWith('/') ? next : '/jobs');
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <KeyboardScreen>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20, width: '100%', maxWidth: 480, alignSelf: 'center' }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Logo size={32} />
            <AppText style={{ fontSize: 22, fontWeight: '800', marginTop: 8, textAlign: 'center' }}>
              {step === 'email' ? 'Forgot your password?' : 'Set a new password'}
            </AppText>
            <AppText style={{ fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 20 }}>
              {step === 'email'
                ? `Enter the email of your ${from === 'admin' ? 'recruiter ' : ''}account and we’ll email you a code to reset it.`
                : `We sent a code to ${email.trim()}. It can take a minute and may land in spam.`}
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
                  error={errors.email}
                />
                {errors.form ? <AppText style={{ color: colors.danger, fontSize: 13 }}>{errors.form}</AppText> : null}
                <Button title={busy ? 'Sending…' : 'Send reset code'} onPress={onSend} disabled={busy || !email.trim()} />
              </>
            ) : (
              <>
                <Field
                  label="Code from the email"
                  value={code}
                  onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 10))}
                  placeholder="12345678"
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  returnKeyType="next"
                  error={errors.code}
                />
                <Field
                  label="New password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder={`At least ${MIN_PASSWORD} characters`}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="go"
                  onSubmitEditing={onReset}
                  error={errors.password}
                />
                <Pressable onPress={() => setShowPassword((v) => !v)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start', marginTop: -6 }}>
                  <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                    {showPassword ? 'Hide password' : 'Show password'}
                  </AppText>
                </Pressable>
                {notice ? <AppText style={{ color: colors.success, fontSize: 13 }}>{notice}</AppText> : null}
                {errors.form ? <AppText style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{errors.form}</AppText> : null}
                <Button title={busy ? 'Saving…' : 'Save new password'} onPress={onReset} disabled={busy} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Pressable
                    onPress={() => {
                      setStep('email');
                      setErrors({});
                      setNotice('');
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
      </KeyboardScreen>
    </SafeAreaView>
  );
}
