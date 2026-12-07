import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { confirm } from '../confirm';
import { useApp } from '../store';
import { colors } from '../theme';
import { AppText, Card } from './ui';

// Candidate accounts (email + password), asked for when applying.
// Needs Supabase -> Authentication -> Sign In / Providers -> Email -> "Confirm email" switched off,
// because the app does not send confirmation emails. Set to false to let guests apply without an account.
export const CANDIDATE_SIGN_IN = true;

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
      accessibilityLabel="Sign in or create an account to apply and keep your applications on every device"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.tint, borderColor: colors.tint }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={{ fontSize: 15, fontWeight: '700', color: colors.tintText }}>Sign in or create an account</AppText>
        <AppText style={{ fontSize: 13, color: colors.text2 }}>
          Needed to apply. Your applications stay with you on any phone or browser.
        </AppText>
      </View>
      <AppText style={{ color: colors.primary, fontWeight: '800', fontSize: 14 }}>Sign in ›</AppText>
    </Card>
  );
}
