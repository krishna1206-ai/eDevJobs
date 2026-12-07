import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { confirm } from '../confirm';
import { useApp } from '../store';
import { colors } from '../theme';
import { AppText, Card } from './ui';

// Candidate sign-in with an email code. Off until Supabase can send the code emails:
// custom SMTP (Authentication -> Emails) and {{ .Token }} in the "Magic link or OTP" and
// "Confirm sign up" templates, plus supabase/schema.sql run once. Then set this to true.
export const CANDIDATE_SIGN_IN = false;

// Shows who is signed in, or invites a guest to sign in so applications follow them to any device.
export function AccountCard({ guestOnly = false }) {
  const { accountEmail, adminAuthed, candidateSignOut } = useApp();
  if (!CANDIDATE_SIGN_IN) return null;

  async function onSignOut() {
    const ok = await confirm(
      'Sign out?',
      'Your applications stay safe in your account. Sign in again with the same email to see them.',
      'Sign out',
      'Stay signed in'
    );
    if (ok) candidateSignOut();
  }

  // Recruiters manage their session from the admin dashboard.
  if (adminAuthed) return null;

  if (accountEmail) {
    if (guestOnly) return null;
    return (
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <AppText style={{ fontSize: 13, color: colors.muted }}>Signed in as</AppText>
          <AppText style={{ fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
            {accountEmail}
          </AppText>
        </View>
        <Pressable onPress={onSignOut} accessibilityRole="button" hitSlop={8}>
          <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>Sign out</AppText>
        </Pressable>
      </Card>
    );
  }

  return (
    <Card
      onPress={() => router.push('/sign-in')}
      accessibilityLabel="Sign in with your email to keep your applications on every device"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.tint, borderColor: colors.tint }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={{ fontSize: 15, fontWeight: '700', color: colors.tintText }}>Sign in to keep your applications</AppText>
        <AppText style={{ fontSize: 13, color: colors.text2 }}>
          Use your email to see them on any phone or browser.
        </AppText>
      </View>
      <AppText style={{ color: colors.primary, fontWeight: '800', fontSize: 14 }}>Sign in ›</AppText>
    </Card>
  );
}
