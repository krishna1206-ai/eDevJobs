import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card, Field, ResumeBox, Tag } from '../components/ui';
import { pickResume } from '../pickResume';
import { useApp } from '../store';
import { colors } from '../theme';
import { splitList, validateCandidate } from '../utils';

// First-time "Add your details" screen for candidates. Everything entered here
// is saved to the profile and pre-fills every job application.
export default function Onboarding() {
  const { profile, saveProfile } = useApp();
  const [form, setForm] = useState({
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    linkedin: profile.linkedin,
    headline: profile.headline,
    location: profile.location,
    about: profile.about,
    skillsText: profile.skills.join(', '),
    interestsText: profile.interests.join(', '),
    resume: profile.resume,
  });
  const [errors, setErrors] = useState({});
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const skills = splitList(form.skillsText);

  async function onPickResume() {
    const file = await pickResume();
    if (file) setForm((f) => ({ ...f, resume: file }));
  }

  function onContinue() {
    const e = validateCandidate(form);
    setErrors(e);
    if (Object.keys(e).length) return;

    saveProfile({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      linkedin: form.linkedin.trim(),
      headline: form.headline.trim(),
      location: form.location.trim(),
      about: form.about.trim(),
      skills,
      interests: splitList(form.interestsText),
      resume: form.resume,
    });
    router.replace('/jobs');
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={100}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 6 }}>
            <AppText style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.3 }}>Add your details</AppText>
            <AppText style={{ fontSize: 15, lineHeight: 22, color: colors.muted }}>
              Tell us a little about yourself. We'll use this to fill in your job applications, so you only type it once.
            </AppText>
          </View>

          <Card style={{ gap: 14 }}>
            <AppText style={{ fontSize: 16, fontWeight: '700' }}>Basic details</AppText>
            <Field label="Full name" value={form.name} onChangeText={set('name')} placeholder="Your full name" autoComplete="name" error={errors.name} />
            <Field label="Email" value={form.email} onChangeText={set('email')} placeholder="you@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} />
            <Field label="Phone" value={form.phone} onChangeText={set('phone')} placeholder="+91" keyboardType="phone-pad" autoComplete="tel" error={errors.phone} />
            <Field label="City" value={form.location} onChangeText={set('location')} placeholder="e.g. Ahmedabad" error={errors.location} />
            <Field label="LinkedIn or portfolio" optional value={form.linkedin} onChangeText={set('linkedin')} placeholder="linkedin.com/in/your-name" autoCapitalize="none" error={errors.linkedin} />
          </Card>

          <Card style={{ gap: 14 }}>
            <AppText style={{ fontSize: 16, fontWeight: '700' }}>Your work</AppText>
            <Field label="Headline" value={form.headline} onChangeText={set('headline')} placeholder="e.g. React Native Developer, 3 yrs" error={errors.headline} />
            <Field label="Skills" value={form.skillsText} onChangeText={set('skillsText')} placeholder="React Native, JavaScript, Firebase" hint="Separate with commas" error={errors.skills} />
            {skills.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {skills.map((sk, i) => <Tag key={`${i}-${sk}`} label={sk} variant="brand" />)}
              </View>
            ) : null}
            <Field label="Interests" value={form.interestsText} onChangeText={set('interestsText')} placeholder="Mobile apps, AI, Remote work" hint="Kinds of work you'd like to do" error={errors.interests} />
            <Field
              label="About me"
              value={form.about}
              onChangeText={(t) => set('about')(t.slice(0, 500))}
              placeholder="Introduce yourself politely: who you are, what you're good at and what work you enjoy."
              multiline
              hint={`${form.about.length} / 500`}
              error={errors.about}
            />
            <ResumeBox resume={form.resume} onPick={onPickResume} error={errors.resume} />
          </Card>

          {Object.keys(errors).length ? (
            <AppText style={{ fontSize: 13, color: colors.danger, textAlign: 'center' }}>
              All fields are required. Please fill in the fields marked in red.
            </AppText>
          ) : null}
          <Button title="Save & continue" onPress={onContinue} />
          {/* Lets candidates browse jobs first; the apply form still asks for their details. */}
          <Button title="Skip for now" variant="ghost" onPress={() => router.replace('/jobs')} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
