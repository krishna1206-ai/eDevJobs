import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { confirm, notify } from '../../confirm';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountCard } from '../../components/AccountCard';
import { AppText, Avatar, Button, Card, Field, ResumeBox, Tag } from '../../components/ui';
import { pickResume } from '../../pickResume';
import { profileCompletion, useApp } from '../../store';
import { colors } from '../../theme';
import { initials, splitList, validateCandidate } from '../../utils';

export default function Profile() {
  const { profile, saveProfile, deleteMyData } = useApp();
  const [form, setForm] = useState(() => toForm(profile));
  const [errors, setErrors] = useState({});

  // Profile can change after applying for a job; refresh the form when it does.
  useEffect(() => setForm(toForm(profile)), [profile]);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  async function onPickResume() {
    const file = await pickResume();
    if (file) setForm((f) => ({ ...f, resume: file }));
  }

  function onSave() {
    const e = validateCandidate(form);
    setErrors(e);
    if (Object.keys(e).length) {
      notify('Please complete your profile', 'All fields are required. Check the fields marked in red.');
      return;
    }
    saveProfile({
      ...form,
      skills: splitList(form.skillsText),
      interests: splitList(form.interestsText),
    });
    notify('Profile saved', 'Your details will be filled in automatically when you apply.');
  }

  async function onDeleteData() {
    const ok = await confirm(
      'Delete my data?',
      'This removes your profile, resume, saved jobs and all your applications from this app. This cannot be undone.',
      'Delete'
    );
    if (!ok) return;
    deleteMyData();
    router.replace('/');
  }

  const preview = { ...form, skills: splitList(form.skillsText), interests: splitList(form.interestsText) };
  const completion = profileCompletion(preview);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <AppText style={{ fontSize: 28, fontWeight: '800', letterSpacing: -0.3 }}>My profile</AppText>
          <AccountCard />

          <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Avatar text={initials(form.name)} size={60} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText style={{ fontSize: 18, fontWeight: '700' }}>{form.name || 'Your name'}</AppText>
              <AppText style={{ fontSize: 14, color: colors.muted }}>{form.headline || 'Add a headline, e.g. React Native Developer'}</AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.borderLight, overflow: 'hidden' }}>
                  <View style={{ width: `${completion}%`, height: 6, backgroundColor: colors.brand }} />
                </View>
                <AppText style={{ fontSize: 12, fontWeight: '700', color: colors.text2 }}>{completion}%</AppText>
              </View>
            </View>
          </Card>

          <Card style={{ gap: 14 }}>
            <Field label="Full name" value={form.name} onChangeText={set('name')} placeholder="Your full name" autoComplete="name" error={errors.name} />
            <Field label="Headline" value={form.headline} onChangeText={set('headline')} placeholder="e.g. React Native Developer, 3 yrs" error={errors.headline} />
            <Field label="Email" value={form.email} onChangeText={set('email')} placeholder="you@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} />
            <Field label="Phone" value={form.phone} onChangeText={set('phone')} placeholder="+91" keyboardType="phone-pad" autoComplete="tel" error={errors.phone} />
            <Field label="City" value={form.location} onChangeText={set('location')} placeholder="e.g. Ahmedabad" error={errors.location} />
            <Field label="LinkedIn or portfolio" optional value={form.linkedin} onChangeText={set('linkedin')} placeholder="linkedin.com/in/your-name" autoCapitalize="none" error={errors.linkedin} />
          </Card>

          <Card style={{ gap: 14 }}>
            <Field
              label="About me"
              value={form.about}
              onChangeText={(t) => set('about')(t.slice(0, 500))}
              placeholder="Introduce yourself politely: who you are, what you are good at and what kind of work you enjoy."
              multiline
              hint={`${form.about.length} / 500`}
              error={errors.about}
            />
            <Field label="Skills" value={form.skillsText} onChangeText={set('skillsText')} placeholder="React Native, JavaScript, Firebase" hint="Separate with commas" error={errors.skills} />
            {preview.skills.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {preview.skills.map((sk, i) => <Tag key={`${i}-${sk}`} label={sk} variant="brand" />)}
              </View>
            ) : null}
            <Field label="Interests" value={form.interestsText} onChangeText={set('interestsText')} placeholder="Mobile apps, AI, Remote work" hint="Kinds of work you'd like to do, separated with commas" error={errors.interests} />
            <ResumeBox resume={form.resume} onPick={onPickResume} error={errors.resume} />
          </Card>

          <Button title="Save profile" onPress={onSave} />

          <Card style={{ padding: 4, gap: 0 }}>
            <MenuRow label="Switch to recruiter (Admin)" onPress={() => router.push('/admin')} />
            <MenuRow label="Privacy Policy & Terms" onPress={() => router.push('/privacy')} />
            <MenuRow label="Log out" onPress={() => router.replace('/')} />
            <MenuRow label="Delete my data" danger onPress={onDeleteData} last />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function MenuRow({ label, onPress, danger, last }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        minHeight: 50,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.borderLight,
        backgroundColor: pressed ? colors.soft : 'transparent',
      })}
    >
      <AppText style={{ fontSize: 15, fontWeight: '600', color: danger ? colors.danger : colors.text }}>{label}</AppText>
      <AppText style={{ fontSize: 18, color: colors.muted }}>›</AppText>
    </Pressable>
  );
}

function toForm(p) {
  return {
    name: p.name,
    headline: p.headline,
    email: p.email,
    phone: p.phone,
    location: p.location,
    linkedin: p.linkedin,
    about: p.about,
    resume: p.resume,
    skillsText: p.skills.join(', '),
    interestsText: p.interests.join(', '),
  };
}
