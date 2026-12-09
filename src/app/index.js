import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Logo, Tag } from '../components/ui';
import { isProfileComplete, useApp } from '../store';
import { colors, radius } from '../theme';
import { initials } from '../utils';

export default function Welcome() {
  const { profile, adminAuthed } = useApp();
  const name = profile.name.trim();
  const headline = profile.headline.trim();
  const skills = profile.skills;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.dark }}>
        <View style={s.topBar}>
          <Logo light />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.content}>
        {/* The visitor's own profile card, in the style of the eDev website. Placeholders until they fill it in. */}
        <View style={s.cardStack}>
          <View style={[s.cardBehind, { top: 0, left: 24, right: 24, backgroundColor: colors.tint }]} />
          <View style={[s.cardBehind, { top: 12, left: 12, right: 12, backgroundColor: colors.tintStrong }]} />
          <Pressable
            onPress={() => router.push('/onboarding')}
            accessibilityRole="button"
            accessibilityLabel={name ? `Your profile, ${name}. Tap to edit` : 'Add your details'}
            style={s.profileCard}
          >
            <View style={s.profileHead}>
              <View style={s.avatar}>
                <AppText style={{ color: colors.tintText, fontWeight: '800', fontSize: 20 }}>
                  {name ? initials(name) : '+'}
                </AppText>
              </View>
            </View>
            {/* paddingTop leaves room for the half of the photo that hangs below the dark band */}
            <View style={{ paddingTop: 42, paddingHorizontal: 16, paddingBottom: 16, alignItems: 'center', gap: 8 }}>
              <AppText
                numberOfLines={1}
                style={{ fontSize: 18, fontWeight: '800', color: name ? colors.brand : colors.placeholder, letterSpacing: 0.5 }}
              >
                {(name || 'Your name').toUpperCase()}
              </AppText>
              <AppText numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: headline ? colors.text : colors.placeholder }}>
                {headline || 'Your headline, e.g. React Native Developer'}
              </AppText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                {skills.length ? (
                  <>
                    {skills.slice(0, 3).map((sk, i) => (
                      <Tag key={`${i}-${sk}`} label={sk} />
                    ))}
                    {skills.length > 3 ? <Tag label={`+${skills.length - 3}`} /> : null}
                  </>
                ) : (
                  <AppText style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>+ Add your skills</AppText>
                )}
              </View>
            </View>
          </Pressable>
        </View>

        <AppText style={s.title}>Your next tech career starts here</AppText>
        <AppText style={s.subtitle}>
          Browse open roles, apply in minutes and introduce yourself to recruiters in your own words.
        </AppText>
      </ScrollView>

      {/* Buttons stay visible at the bottom on every screen size */}
      <SafeAreaView edges={['bottom']} style={s.footer}>
        {/* Profile not complete yet: ask for details first. Otherwise go straight to jobs. */}
        <Button
          title="Find a job"
          onPress={() => (isProfileComplete(profile) ? router.replace('/jobs') : router.push('/onboarding'))}
        />
        <Button title="I'm a recruiter (Admin)" variant="secondary" onPress={() => router.push(adminAuthed ? '/admin' : '/admin/login')} />
        <AppText style={{ fontSize: 12, color: colors.muted, textAlign: 'center' }}>
          By continuing you agree to our{' '}
          <AppText style={{ fontSize: 12, color: colors.primary, fontWeight: '700' }} onPress={() => router.push('/privacy')}>
            Privacy Policy & Terms
          </AppText>
        </AppText>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  topBar: { height: 64, paddingHorizontal: 20, justifyContent: 'center' },
  content: { padding: 24, paddingTop: 28, paddingBottom: 24 },
  cardStack: { height: 290, marginBottom: 20 },
  cardBehind: { position: 'absolute', height: 120, borderRadius: radius.xl },
  profileCard: {
    position: 'absolute',
    top: 24,
    left: 0,
    right: 0,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: colors.dark,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  profileHead: { height: 64, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'flex-end' },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.tint,
    borderWidth: 3,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -32,
    zIndex: 1,
  },
  title: { fontSize: 32, fontWeight: '800', lineHeight: 38, letterSpacing: -0.5 },
  subtitle: { fontSize: 16, lineHeight: 24, color: colors.muted, marginTop: 12 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 10,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});
