import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountCard } from '../../components/AccountCard';
import { AppText, Button, Card, StatusBadge } from '../../components/ui';
import { confirm } from '../../confirm';
import { useApp } from '../../store';
import { colors } from '../../theme';
import { formatDate } from '../../utils';

const STEPS = ['Applied', 'Shortlisted', 'Interview', 'Hired'];

function Progress({ status }) {
  if (status === 'Rejected') {
    return (
      <AppText style={{ fontSize: 13, color: colors.muted }}>
        Thank you for applying. The team has decided not to move forward this time.
      </AppText>
    );
  }
  const reached = STEPS.indexOf(status);
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {STEPS.map((step, i) => (
        <View key={step} style={{ flex: 1, gap: 4 }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: i <= reached ? colors.primary : colors.borderLight }} />
          <AppText style={{ fontSize: 11, color: i <= reached ? colors.text : colors.muted, fontWeight: i === reached ? '700' : '400' }}>
            {step}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export default function Applications() {
  const { applications, jobs, withdrawApplication, refresh } = useApp();
  const mine = applications.filter((a) => a.mine);
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  async function onWithdraw(app, jobTitle) {
    const ok = await confirm('Cancel application?', `Your application for ${jobTitle} will be removed and recruiters will no longer see it.`, 'Cancel application', 'Keep it');
    if (ok) withdrawApplication(app.id);
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <FlatList
        data={mine}
        keyExtractor={(a) => a.id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 32, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 4 }}>
            <AppText style={{ fontSize: 28, fontWeight: '800', letterSpacing: -0.3 }}>My applications</AppText>
            <AppText style={{ fontSize: 15, color: colors.muted, marginTop: 4 }}>
              Track where each application stands.
            </AppText>
            <View style={{ marginTop: 14 }}>
              <AccountCard guestOnly />
            </View>
          </View>
        }
        ListEmptyComponent={
          <Card style={{ alignItems: 'center', padding: 24, gap: 12 }}>
            <AppText style={{ fontWeight: '700', fontSize: 16 }}>No applications yet</AppText>
            <AppText style={{ color: colors.muted, textAlign: 'center' }}>
              When you apply for a job it will show up here with its status.
            </AppText>
            <Button title="Browse jobs" onPress={() => router.navigate('/jobs')} style={{ alignSelf: 'stretch' }} />
          </Card>
        }
        renderItem={({ item }) => {
          const job = jobs.find((j) => j.id === item.jobId);
          return (
            // Only the top part opens the job, so the Cancel button is not nested inside another button.
            <Card style={{ gap: 12 }}>
              <Pressable
                onPress={job ? () => router.push(`/job/${job.id}`) : undefined}
                disabled={!job}
                accessibilityRole="button"
                accessibilityLabel={`${job ? job.title : 'Job'}, status ${item.status}. Open job details`}
                style={{ gap: 12 }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <AppText style={{ fontSize: 16, fontWeight: '700' }}>{job ? job.title : 'Job no longer listed'}</AppText>
                    <AppText style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>
                      Applied {formatDate(item.appliedAt)}
                    </AppText>
                  </View>
                  <StatusBadge status={item.status} />
                </View>
                <Progress status={item.status} />
              </Pressable>
              {item.status === 'Applied' || item.status === 'Shortlisted' ? (
                <Button
                  title="Cancel application"
                  variant="ghost"
                  onPress={() => onWithdraw(item, job ? job.title : 'this job')}
                  style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
                />
              ) : null}
            </Card>
          );
        }}
      />
    </SafeAreaView>
  );
}
