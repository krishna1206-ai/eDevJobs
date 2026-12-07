import { Redirect, router, Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card, StatusBadge, Tag } from '../../components/ui';
import { useApp } from '../../store';
import { colors, radius } from '../../theme';
import { timeAgo } from '../../utils';

// A number on the dashboard; tapping it opens the matching list (src/app/admin/list.js).
function Stat({ label, value, type }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/admin/list', params: { type } })}
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}. Show list`}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: 140,
        backgroundColor: pressed ? colors.soft : colors.card,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.borderLight,
        padding: 14,
      })}
    >
      <AppText style={{ fontSize: 24, fontWeight: '800', color: colors.primary }}>{value}</AppText>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
        <AppText style={{ fontSize: 12, color: colors.muted }}>{label}</AppText>
        <AppText style={{ fontSize: 14, color: colors.placeholder, fontWeight: '700' }}>›</AppText>
      </View>
    </Pressable>
  );
}

export default function AdminDashboard() {
  const { jobs, applications, users, adminAuthed, adminLogout, refresh } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  if (!adminAuthed) return <Redirect href="/admin/login" />;

  async function onLogout() {
    router.replace('/');
    await adminLogout();
  }

  async function onRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  const openCount = jobs.filter((j) => j.open).length;
  const hired = applications.filter((a) => a.status === 'Hired').length;
  const countFor = (jobId) => applications.filter((a) => a.jobId === jobId).length;
  const newFor = (jobId) => applications.filter((a) => a.jobId === jobId && a.status === 'Applied').length;

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={onLogout} accessibilityRole="button" hitSlop={10} style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
              <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 15 }}>Log out</AppText>
            </Pressable>
          ),
        }}
      />
      <FlatList
        data={jobs}
        keyExtractor={(j) => j.id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 32 }}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Stat label="Open jobs" value={openCount} type="open" />
              <Stat label="Applicants" value={applications.length} type="applicants" />
              <Stat label="Hired" value={hired} type="hired" />
              <Stat label="Users" value={users ? users.length : '–'} type="users" />
            </View>
            <Button title="+ Post a new job" onPress={() => router.push('/admin/new-job')} />
            <AppText style={{ fontSize: 16, fontWeight: '700', marginTop: 4 }}>Job posts</AppText>
          </View>
        }
        renderItem={({ item }) => {
          const total = countFor(item.id);
          const fresh = newFor(item.id);
          return (
            <Card
              onPress={() => router.push(`/admin/job/${item.id}`)}
              accessibilityLabel={`${item.title}, ${total} applicants`}
              style={{ gap: 10 }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontSize: 16, fontWeight: '700' }}>{item.title}</AppText>
                  <AppText style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>Posted {timeAgo(item.postedAt)}</AppText>
                </View>
                <StatusBadge status={item.open ? 'Open' : 'Closed'} />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                <Tag label={item.type} />
                <Tag label={item.location} />
                <Tag label={item.experience} />
              </View>
              <AppText style={{ fontSize: 14, fontWeight: '600' }}>
                {total} {total === 1 ? 'applicant' : 'applicants'}
                {fresh ? <AppText style={{ color: colors.primary, fontWeight: '700' }}>{`  ·  ${fresh} new`}</AppText> : null}
              </AppText>
            </Card>
          );
        }}
      />
    </SafeAreaView>
  );
}
