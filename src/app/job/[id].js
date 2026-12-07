import { router, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CANDIDATE_SIGN_IN } from '../../components/AccountCard';
import { AppText, Button, SectionTitle, StatusBadge, Tag } from '../../components/ui';
import { hasApplied, useApp } from '../../store';
import { colors, radius } from '../../theme';
import { timeAgo } from '../../utils';

export default function JobDetail() {
  const { id } = useLocalSearchParams();
  const { jobs, applications, applicantCounts, savedJobs, toggleSaveJob, accountEmail } = useApp();
  const job = jobs.find((j) => j.id === id);

  if (!job) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
        <AppText style={{ fontSize: 16, fontWeight: '700' }}>This job is no longer available.</AppText>
        <Button title="Back to jobs" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const myApp = applications.find((a) => a.mine && a.jobId === job.id);
  const applicants = applicantCounts[job.id] || 0;

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.card }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 22, paddingBottom: 32 }}>
        <View>
          <AppText style={s.eyebrow}>{job.category}</AppText>
          <AppText style={s.title}>{job.title}</AppText>
          <AppText style={{ fontSize: 14, color: colors.muted, marginTop: 6 }}>
            Posted {timeAgo(job.postedAt)} · {applicants} {applicants === 1 ? 'applicant' : 'applicants'}
          </AppText>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Fact label="Type" value={job.type} />
          <Fact label="Location" value={job.location} />
          <Fact label="Experience" value={job.experience} />
        </View>

        <View>
          <SectionTitle>About the role</SectionTitle>
          <AppText style={s.body}>{job.description}</AppText>
        </View>

        {job.address ? (
          <View>
            <SectionTitle>Office address</SectionTitle>
            <View style={s.addressBox}>
              <AppText style={[s.body, { color: colors.text }]}>{job.address}</AppText>
              <AppText
                style={{ fontSize: 14, fontWeight: '700', color: colors.primary, marginTop: 8 }}
                accessibilityRole="link"
                onPress={() =>
                  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.address)}`)
                }
              >
                Open in Maps ›
              </AppText>
            </View>
          </View>
        ) : null}

        {job.requirements.length ? (
          <View>
            <SectionTitle>What we're looking for</SectionTitle>
            <View style={{ gap: 10 }}>
              {job.requirements.map((r, i) => (
                <View key={`${i}-${r}`} style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={s.bullet} />
                  <AppText style={[s.body, { flex: 1 }]}>{r}</AppText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {job.skills.length ? (
          <View>
            <SectionTitle>Skills</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {job.skills.map((sk, i) => <Tag key={`${i}-${sk}`} label={sk} variant="brand" />)}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={s.footer}>
        {myApp ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <AppText style={{ fontSize: 15, fontWeight: '600' }}>You applied for this job</AppText>
            <StatusBadge status={myApp.status} />
          </View>
        ) : job.open ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              title={savedJobs.includes(job.id) ? 'Saved' : 'Save'}
              variant={savedJobs.includes(job.id) ? 'dark' : 'secondary'}
              onPress={() => toggleSaveJob(job.id)}
              accessibilityLabel={savedJobs.includes(job.id) ? 'Remove from saved jobs' : 'Save job for later'}
              style={{ width: 104 }}
            />
            <Button title="Apply for this job" onPress={() => router.push(applyHref(job.id, accountEmail))} style={{ flex: 1 }} />
          </View>
        ) : (
          <Button title="No longer accepting applications" disabled />
        )}
      </View>
    </SafeAreaView>
  );
}

function Fact({ label, value }) {
  return (
    <View style={s.fact}>
      <AppText style={{ fontSize: 12, color: colors.muted }}>{label}</AppText>
      <AppText style={{ fontSize: 14, fontWeight: '700', marginTop: 4 }}>{value}</AppText>
    </View>
  );
}

const s = StyleSheet.create({
  eyebrow: { fontSize: 13, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { fontSize: 28, fontWeight: '800', lineHeight: 34, marginTop: 6, letterSpacing: -0.3 },
  body: { fontSize: 15, lineHeight: 23, color: colors.text2 },
  bullet: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand, marginTop: 8 },
  addressBox: { backgroundColor: colors.bg, borderRadius: radius.md, padding: 14 },
  fact: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.md, padding: 12 },
  footer: { padding: 16, paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: colors.borderLight, backgroundColor: colors.card },
});

// Candidates need an account to apply: guests go to sign-in first, then straight on to the form.
function applyHref(jobId, accountEmail) {
  const apply = `/apply/${jobId}`;
  if (!CANDIDATE_SIGN_IN || accountEmail) return apply;
  return { pathname: '/sign-in', params: { next: apply } };
}
