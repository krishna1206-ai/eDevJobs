import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardScreen } from '../components/KeyboardScreen';
import { CANDIDATE_SIGN_IN } from '../components/AccountCard';
import { AppText, Button, Card, Field, Logo } from '../components/ui';
import { useApp } from '../store';
import { colors, radius } from '../theme';
import { isEmail } from '../utils';

const MIN_PASSWORD = 8;

// Candidate account: create one or sign in with email + password.
// Opened from Apply (with ?next=/apply/<jobId>) or from the Profile tab.
export default function SignIn() {
  if (!CANDIDATE_SIGN_IN) return <Redirect href="/jobs" />;
  return <SignInForm />;
}

function SignInForm() {
  const { next } = useLocalSearchParams();
  const { profile, accountEmail, candidateSignUp, candidateSignIn } = useApp();
  const [mode, setMode] = useState('create');
  const [email, setEmail] = useState(profile.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const target = typeof next === 'string' && next.startsWith('/') ? next : '/jobs';
  // Already signed in (e.g. pressed Back after signing in): carry on.
  if (accountEmail) return <Redirect href={target} />;

  async function onSubmit() {
    if (busy) return;
    const e = {};
    if (!isEmail(email)) e.email = 'Please enter a valid email.';
    if (mode === 'create' && password.length < MIN_PASSWORD) {
      e.password = `Please use at least ${MIN_PASSWORD} characters.`;
    }
    if (mode === 'signin' && !password) e.password = 'Please enter your password.';
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    const message = mode === 'create' ? await candidateSignUp(email, password) : await candidateSignIn(email, password);
    setBusy(false);
    if (message) {
      setErrors({ form: message });
      return;
    }
    router.replace(target);
  }

  function switchMode(m) {
    setMode(m);
    setErrors({});
  }

  const applying = target.startsWith('/apply/');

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
              {mode === 'create' ? 'Create your account' : 'Welcome back'}
            </AppText>
            <AppText style={{ fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 20 }}>
              {applying
                ? 'Sign in to apply. Your applications and their status stay in your account on every device.'
                : 'Your applications and their status stay in your account on every device.'}
            </AppText>
          </View>

          <View style={{ flexDirection: 'row', backgroundColor: colors.soft, borderRadius: radius.pill, padding: 4 }}>
            {[
              ['create', 'Create account'],
              ['signin', 'Sign in'],
            ].map(([m, label]) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => switchMode(m)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={{
                    flex: 1,
                    minHeight: 40,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: radius.pill,
                    backgroundColor: active ? colors.card : 'transparent',
                  }}
                >
                  <AppText style={{ fontSize: 14, fontWeight: '700', color: active ? colors.text : colors.muted }}>{label}</AppText>
                </Pressable>
              );
            })}
          </View>

          <Card style={{ gap: 16 }}>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
              error={errors.email}
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder={mode === 'create' ? `At least ${MIN_PASSWORD} characters` : 'Your password'}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
              textContentType={mode === 'create' ? 'newPassword' : 'password'}
              returnKeyType="go"
              onSubmitEditing={onSubmit}
              error={errors.password}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: -6 }}>
              <Pressable onPress={() => setShowPassword((v) => !v)} accessibilityRole="button" hitSlop={8}>
                <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                  {showPassword ? 'Hide password' : 'Show password'}
                </AppText>
              </Pressable>
              {mode === 'signin' ? (
                <Pressable
                  onPress={() => router.push({ pathname: '/forgot-password', params: { next: target, email: email.trim() } })}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>Forgot password?</AppText>
                </Pressable>
              ) : null}
            </View>

            {errors.form ? <AppText style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{errors.form}</AppText> : null}

            <Button
              title={busy ? 'Please wait…' : mode === 'create' ? 'Create account' : 'Sign in'}
              onPress={onSubmit}
              disabled={busy}
            />
          </Card>

          <AppText style={{ fontSize: 13, color: colors.muted, textAlign: 'center' }}>
            {mode === 'create' ? 'Already have an account? ' : 'New here? '}
            <AppText
              style={{ fontSize: 13, color: colors.primary, fontWeight: '700' }}
              onPress={() => switchMode(mode === 'create' ? 'signin' : 'create')}
            >
              {mode === 'create' ? 'Sign in' : 'Create an account'}
            </AppText>
          </AppText>
        </ScrollView>
      </KeyboardScreen>
    </SafeAreaView>
  );
}
