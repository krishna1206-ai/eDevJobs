import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card, Chip, Field } from '../../components/ui';
import { useApp } from '../../store';
import { colors } from '../../theme';
import { splitList } from '../../utils';

const TYPES = ['Full Time', 'Part Time', 'Contract', 'Internship'];
const CATEGORIES = ['Engineering', 'Design', 'Administrator', 'Sales', 'Other'];

export default function NewJob() {
  // Opened with ?id=<jobId> to edit an existing job; without it to post a new one.
  const { id } = useLocalSearchParams();
  const { jobs, addJob, updateJob, adminAuthed } = useApp();
  const editing = id ? jobs.find((j) => j.id === id) : null;
  const [form, setForm] = useState(() =>
    editing
      ? {
          title: editing.title,
          category: editing.category,
          type: editing.type,
          location: editing.location,
          address: editing.address || '',
          experience: editing.experience,
          description: editing.description,
          requirementsText: editing.requirements.join('\n'),
          skillsText: editing.skills.join(', '),
        }
      : {
          title: '',
          category: 'Engineering',
          type: 'Full Time',
          location: '',
          address: '',
          experience: '',
          description: '',
          requirementsText: '',
          skillsText: '',
        }
  );
  const [errors, setErrors] = useState({});
  if (!adminAuthed) return <Redirect href="/admin/login" />;

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  function onPublish() {
    const e = {};
    if (!form.title.trim()) e.title = 'Job title is required.';
    if (!form.location.trim()) e.location = 'Location is required.';
    if (!form.experience.trim()) e.experience = 'Experience is required.';
    if (form.address.trim().length < 10) e.address = 'Please enter the full office address.';
    if (form.description.trim().length < 20) e.description = 'Please describe the role (20+ characters).';
    if (!form.requirementsText.trim()) e.requirements = 'Please add at least one requirement.';
    if (!splitList(form.skillsText).length) e.skills = 'Please add at least one skill.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const job = {
      title: form.title.trim(),
      category: form.category,
      type: form.type,
      location: form.location.trim(),
      address: form.address.trim(),
      experience: form.experience.trim(),
      description: form.description.trim(),
      requirements: form.requirementsText.split('\n').map((l) => l.trim()).filter(Boolean),
      skills: splitList(form.skillsText),
    };
    if (editing) updateJob(editing.id, job);
    else addJob(job);
    router.back();
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: editing ? 'Edit job' : 'Post a job' }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={100}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          <Card style={{ gap: 14 }}>
            <Field label="Job title" value={form.title} onChangeText={set('title')} placeholder="e.g. React Native Developer" error={errors.title} />

            <View style={{ gap: 8 }}>
              <AppText style={{ fontSize: 14, fontWeight: '600' }}>Category</AppText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {CATEGORIES.map((c) => <Chip key={c} label={c} active={form.category === c} onPress={() => set('category')(c)} />)}
              </View>
            </View>

            <View style={{ gap: 8 }}>
              <AppText style={{ fontSize: 14, fontWeight: '600' }}>Job type</AppText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {TYPES.map((t) => <Chip key={t} label={t} active={form.type === t} onPress={() => set('type')(t)} />)}
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field style={{ flex: 1 }} label="Location" value={form.location} onChangeText={set('location')} placeholder="Remote / Chennai" error={errors.location} />
              <Field style={{ flex: 1 }} label="Experience" value={form.experience} onChangeText={set('experience')} placeholder="2-4 yrs" error={errors.experience} />
            </View>

            <Field
              label="Office address"
              value={form.address}
              onChangeText={set('address')}
              placeholder={'Building, street, area\nCity, State, PIN code'}
              multiline
              inputStyle={{ minHeight: 84 }}
              autoComplete="street-address"
              error={errors.address}
            />
          </Card>

          <Card style={{ gap: 14 }}>
            <Field label="About the role" value={form.description} onChangeText={set('description')} placeholder="What will this person do?" multiline error={errors.description} />
            <Field label="Requirements" value={form.requirementsText} onChangeText={set('requirementsText')} placeholder={'One per line, e.g.\n2+ years with React Native'} multiline hint="Write each requirement on a new line" error={errors.requirements} />
            <Field label="Skills" value={form.skillsText} onChangeText={set('skillsText')} placeholder="React Native, JavaScript" hint="Separate with commas" error={errors.skills} />
          </Card>

          <AppText style={{ fontSize: 13, color: colors.muted }}>
            {editing ? 'Changes show in the candidate app straight away.' : 'The job appears in the candidate app as soon as you publish it.'}
          </AppText>
          <Button title={editing ? 'Save changes' : 'Publish job'} onPress={onPublish} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
