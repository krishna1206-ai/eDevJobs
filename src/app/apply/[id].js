import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card, Chip, Field, ResumeBox } from '../../components/ui';
import { notify } from '../../confirm';
import { pickResume } from '../../pickResume';
import { useApp } from '../../store';
import { colors } from '../../theme';
import { splitList, validateCandidate } from '../../utils';

const MAX_ABOUT = 500;
const PROMPTS = [
  { label: 'My strengths', text: 'My strengths are ' },
  { label: 'Why this role', text: "I'm excited about this role because " },
  { label: 'Availability', text: 'I can start ' },
];

export default function Apply() {
  const { id } = useLocalSearchParams();
  const { jobs, profile, apply } = useApp();
  const job = jobs.find((j) => j.id === id);

  const [form, setForm] = useState({
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    linkedin: profile.linkedin,
    about: profile.about,
    skillsText: profile.skills.join(', '),
    resume: profile.resume,
  });
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  if (!job) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <AppText>This job is no longer available.</AppText>
      </View>
    );
  }

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  function addPrompt(text) {
    setForm((f) => ({ ...f, about: `${f.about.trim()}${f.about.trim() ? ' ' : ''}${text}`.slice(0, MAX_ABOUT) }));
  }

  async function onPickResume() {
    const file = await pickResume();
    if (file) setForm((f) => ({ ...f, resume: file }));
  }

  function validate() {
    const e = validateCandidate(form);
    if (!consent) e.consent = 'Please agree to continue.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit() {
    if (submitting || !validate()) return;
    setSubmitting(true);
    try {
      await apply(job.id, {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        linkedin: form.linkedin.trim(),
        about: form.about.trim(),
        skills: splitList(form.skillsText),
        resume: form.resume,
      });
      router.replace({ pathname: '/success', params: { jobId: job.id } });
    } catch (e) {
      console.warn('Apply failed', e);
      if (e && e.code === '23505') {
        notify('Already applied', 'You have already applied for this job. You can track it in My applications.');
      } else {
        notify('Could not send your application', 'Please check your connection and try again. If you changed your resume, pick the file again.');
      }
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={100}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          <View>
            <AppText style={{ fontSize: 13, color: colors.muted }}>Applying for</AppText>
            <AppText style={{ fontSize: 20, fontWeight: '800' }}>{job.title}</AppText>
            <AppText style={{ fontSize: 13, color: colors.muted }}>{job.type} · {job.location}</AppText>
          </View>

          <Card style={{ gap: 14 }}>
            <Field label="Full name" value={form.name} onChangeText={set('name')} placeholder="Your full name" autoComplete="name" error={errors.name} />
            <Field label="Email" value={form.email} onChangeText={set('email')} placeholder="you@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} />
            <Field label="Phone" value={form.phone} onChangeText={set('phone')} placeholder="+91" keyboardType="phone-pad" autoComplete="tel" error={errors.phone} />
            <Field label="LinkedIn or portfolio" optional value={form.linkedin} onChangeText={set('linkedin')} placeholder="linkedin.com/in/your-name" autoCapitalize="none" error={errors.linkedin} />
            <ResumeBox resume={form.resume} onPick={onPickResume} error={errors.resume} />
          </Card>

          <Card style={{ gap: 10 }}>
            <AppText style={{ fontSize: 16, fontWeight: '700' }}>Tell us about yourself</AppText>
            <AppText style={{ fontSize: 13, color: colors.muted, lineHeight: 19 }}>
              A short, polite introduction: who you are, what you're good at and why this role interests you.
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {PROMPTS.map((p) => (
                <Chip key={p.label} label={`+ ${p.label}`} onPress={() => addPrompt(p.text)} />
              ))}
            </ScrollView>
            <Field
              value={form.about}
              onChangeText={(t) => set('about')(t.slice(0, MAX_ABOUT))}
              placeholder="Hello! I'm…"
              multiline
              accessibilityLabel="Tell us about yourself"
              error={errors.about}
              hint={`${form.about.length} / ${MAX_ABOUT}`}
            />
            <Field label="Key skills" value={form.skillsText} onChangeText={set('skillsText')} placeholder="React Native, JavaScript, Firebase" hint="Separate with commas" error={errors.skills} />
          </Card>

          <Pressable onPress={() => setConsent((c) => !c)} style={s.consent} accessibilityRole="switch" accessibilityState={{ checked: consent }}>
            <Switch value={consent} onValueChange={setConsent} trackColor={{ true: colors.primary }} accessibilityLabel="Consent to data storage" />
            <AppText style={{ flex: 1, fontSize: 13, color: colors.text2, lineHeight: 19 }}>
              I agree to the storage and handling of my data for this application.
            </AppText>
          </Pressable>
          {errors.consent ? <AppText style={{ color: colors.danger, fontSize: 12 }}>{errors.consent}</AppText> : null}

          <Button title={submitting ? 'Sending…' : 'Submit application'} onPress={onSubmit} disabled={submitting} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  consent: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
});
