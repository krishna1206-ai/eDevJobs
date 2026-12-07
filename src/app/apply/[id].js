import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { CANDIDATE_SIGN_IN } from '../../components/AccountCard';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Avatar, Button, Card, Chip, Field, ResumeBox, Tag } from '../../components/ui';
import { notify } from '../../confirm';
import { pickResume } from '../../pickResume';
import { useApp } from '../../store';
import { colors } from '../../theme';
import { initials, splitList, validateCandidate } from '../../utils';

const MAX_ABOUT = 500;
const PROMPTS = [
  { label: 'My strengths', text: 'My strengths are ' },
  { label: 'Why this role', text: "I'm excited about this role because " },
  { label: 'Availability', text: 'I can start ' },
];

// Guests are sent to sign-in first (also when this page is opened from a link).
export default function Apply() {
  const { id } = useLocalSearchParams();
  const { accountEmail } = useApp();
  if (CANDIDATE_SIGN_IN && !accountEmail) {
    return <Redirect href={{ pathname: '/sign-in', params: { next: `/apply/${id}` } }} />;
  }
  return <ApplyForm />;
}

function ApplyForm() {
  const { id } = useLocalSearchParams();
  const { jobs, profile, apply, accountEmail } = useApp();
  const job = jobs.find((j) => j.id === id);

  const [form, setForm] = useState({
    name: profile.name,
    email: profile.email || accountEmail,
    phone: profile.phone,
    linkedin: profile.linkedin,
    about: profile.about,
    skillsText: profile.skills.join(', '),
    resume: profile.resume,
  });
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  // A complete profile gets a short summary to confirm; otherwise (or on "Edit details") the full form.
  const [editing, setEditing] = useState(() => Object.keys(validateCandidate(form)).length > 0);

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
    // Show the fields so any problem with the saved details can be fixed.
    if (Object.keys(e).some((k) => k !== 'consent')) setEditing(true);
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
        const reason = e && e.message ? `\n\n(${String(e.message).slice(0, 160)})` : '';
        notify(
          'Could not send your application',
          `Please check your connection and try again. If it still fails, pick your resume file again.${reason}`
        );
        setEditing(true);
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

          {editing ? (
          <>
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
          </>
          ) : (
            <Summary form={form} headline={profile.headline} onEdit={() => setEditing(true)} />
          )}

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

// The saved profile, shown for a quick check before a one-tap apply.
function Summary({ form, headline, onEdit }) {
  const skills = splitList(form.skillsText);
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar text={initials(form.name)} size={48} />
        <View style={{ flex: 1 }}>
          <AppText style={{ fontSize: 17, fontWeight: '800' }}>{form.name}</AppText>
          {headline ? <AppText style={{ fontSize: 13, color: colors.muted }}>{headline}</AppText> : null}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Row label="Email" value={form.email} />
        <Row label="Phone" value={form.phone} />
        {form.linkedin ? <Row label="LinkedIn" value={form.linkedin} /> : null}
        <Row label="Resume" value={form.resume ? form.resume.name : 'Not added'} />
      </View>

      {skills.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {skills.map((sk, i) => (
            <Tag key={`${i}-${sk}`} label={sk} variant="brand" />
          ))}
        </View>
      ) : null}

      <AppText style={{ fontSize: 14, lineHeight: 21, color: colors.text2 }} numberOfLines={3}>
        {form.about}
      </AppText>

      <Pressable onPress={onEdit} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start' }}>
        <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>Edit details for this job</AppText>
      </Pressable>
    </Card>
  );
}

function Row({ label, value }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <AppText style={{ width: 70, fontSize: 13, color: colors.muted }}>{label}</AppText>
      <AppText style={{ flex: 1, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}

const s = StyleSheet.create({
  consent: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
});
