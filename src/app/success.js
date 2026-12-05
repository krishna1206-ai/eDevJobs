import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card } from '../components/ui';
import { useApp } from '../store';
import { colors } from '../theme';

const NEXT = [
  { title: 'Applied', note: 'Today', done: true },
  { title: 'Profile review', note: 'A recruiter reads your intro and resume' },
  { title: 'Interview', note: 'Video call with the team' },
  { title: 'Decision', note: "You'll see the update in My applications" },
];

export default function Success() {
  const { jobId } = useLocalSearchParams();
  const { jobs, profile } = useApp();
  const job = jobs.find((j) => j.id === jobId);
  const firstName = profile.name.trim().split(' ')[0];

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1 }}>
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <View style={s.ringOuter}>
            <View style={s.ringInner}>
              <AppText style={{ color: '#FFFFFF', fontSize: 30, fontWeight: '800' }}>✓</AppText>
            </View>
          </View>
          <AppText style={s.title}>Application sent!</AppText>
          <AppText style={s.sub}>
            Thanks{firstName ? `, ${firstName}` : ''}. Your application{job ? ` for ${job.title}` : ''} is with the hiring team.
            We usually reply within 7–14 days.
          </AppText>
        </View>

        <Card style={{ marginTop: 28, gap: 2 }}>
          <AppText style={{ fontSize: 16, fontWeight: '700', marginBottom: 12 }}>What happens next</AppText>
          {NEXT.map((step, i) => (
            <View key={step.title} style={{ flexDirection: 'row', gap: 14 }}>
              <View style={{ alignItems: 'center' }}>
                <View style={[s.dot, step.done ? s.dotDone : i === 1 ? s.dotNext : null]} />
                {i < NEXT.length - 1 ? <View style={s.line} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 14 }}>
                <AppText style={{ fontSize: 15, fontWeight: '700', color: step.done || i === 1 ? colors.text : colors.muted }}>{step.title}</AppText>
                <AppText style={{ fontSize: 13, color: colors.muted }}>{step.note}</AppText>
              </View>
            </View>
          ))}
        </Card>

        <View style={{ flex: 1, minHeight: 24 }} />
        <View style={{ gap: 12 }}>
          <Button title="View my applications" onPress={() => router.replace('/applications')} />
          <Button title="Browse more jobs" variant="secondary" onPress={() => router.replace('/jobs')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  ringOuter: { width: 92, height: 92, borderRadius: 46, backgroundColor: colors.successBg, alignItems: 'center', justifyContent: 'center' },
  ringInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginTop: 20, letterSpacing: -0.3 },
  sub: { fontSize: 15, lineHeight: 23, color: colors.muted, textAlign: 'center', marginTop: 10 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card },
  dotDone: { backgroundColor: colors.success, borderColor: colors.success },
  dotNext: { borderColor: colors.primary },
  line: { width: 2, flex: 1, minHeight: 18, backgroundColor: colors.border },
});
