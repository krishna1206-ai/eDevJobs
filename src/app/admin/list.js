import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Avatar, Card, Chip, StatusBadge, Tag } from '../../components/ui';
import { useApp } from '../../store';
import { colors, font, radius } from '../../theme';
import { formatDate, initials, timeAgo } from '../../utils';

// Lists opened from the dashboard cards:
//   ?type=open        open job posts
//   ?type=applicants  every applicant (optionally ?user=<id> for one candidate's applications)
//   ?type=hired       hired applicants
//   ?type=users       registered candidates
const TITLES = { open: 'Open jobs', applicants: 'Applicants', hired: 'Hired', users: 'Users' };
// Status chips on the Applicants list (Hired has its own card).
const STATUS_FILTERS = ['All', 'Applied', 'Shortlisted', 'Interview'];

export default function AdminList() {
  const { type = 'applicants', user } = useLocalSearchParams();
  const { jobs, applications, users, adminAuthed, refresh } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  const jobTitle = useMemo(() => Object.fromEntries(jobs.map((j) => [j.id, j.title])), [jobs]);
  const owner = type === 'applicants' && user && users ? users.find((u) => u.id === user) : null;

  // Everything matching the search, before the status filter (so each chip can show its count).
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const has = (...fields) => !q || fields.join(' ').toLowerCase().includes(q);
    if (type === 'open') {
      return jobs.filter((j) => j.open && has(j.title, j.location, j.type, j.category));
    }
    if (type === 'users') {
      return (users || []).filter((u) => has(u.email));
    }
    return applications.filter(
      (a) =>
        (type !== 'hired' || a.status === 'Hired') &&
        (!user || a.userId === user) &&
        has(a.name, a.email, a.phone, jobTitle[a.jobId] || '', a.skills.join(' '))
    );
  }, [type, user, query, jobs, applications, users, jobTitle]);

  const showStatusFilter = type === 'applicants';
  const items = showStatusFilter && status !== 'All' ? matches.filter((a) => a.status === status) : matches;

  if (!adminAuthed) return <Redirect href="/admin/login" />;

  async function onRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  const title = owner ? owner.email : TITLES[type] || 'List';

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <Stack.Screen options={{ title }} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.content}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 4 }}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={type === 'users' ? 'Search by email' : type === 'open' ? 'Search jobs' : 'Search name, email, job or skill'}
              placeholderTextColor={colors.placeholder}
              accessibilityLabel="Search"
              autoCapitalize="none"
              style={[s.search, { fontFamily: font }]}
            />
            {showStatusFilter ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {STATUS_FILTERS.map((st) => {
                  const n = st === 'All' ? matches.length : matches.filter((a) => a.status === st).length;
                  return <Chip key={st} label={`${st} ${n}`} active={status === st} onPress={() => setStatus(st)} />;
                })}
              </ScrollView>
            ) : null}
            <AppText style={{ fontSize: 14, fontWeight: '700', color: colors.muted }}>
              {items.length} {items.length === 1 ? 'result' : 'results'}
            </AppText>
          </View>
        }
        ListEmptyComponent={<Empty type={type} query={query} usersMissing={type === 'users' && users === null} />}
        renderItem={({ item }) => {
          if (type === 'open') return <JobRow job={item} applicants={applications.filter((a) => a.jobId === item.id).length} />;
          if (type === 'users') return <UserRow user={item} />;
          return <ApplicantRow app={item} jobTitle={jobTitle[item.jobId]} />;
        }}
      />
    </SafeAreaView>
  );
}

function ApplicantRow({ app, jobTitle }) {
  return (
    <Card
      onPress={() => router.push({ pathname: `/admin/job/${app.jobId}`, params: { applicant: app.id } })}
      accessibilityLabel={`${app.name}, ${jobTitle || 'job'}, ${app.status}`}
      style={s.row}
    >
      <Avatar text={initials(app.name)} size={42} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText style={{ fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
          {app.name}
        </AppText>
        <AppText style={{ fontSize: 13, color: colors.text2 }} numberOfLines={1}>
          {jobTitle || 'Deleted job'}
        </AppText>
        <AppText style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>
          {app.email} · {formatDate(app.appliedAt)}
        </AppText>
      </View>
      <StatusBadge status={app.status} />
    </Card>
  );
}

function JobRow({ job, applicants }) {
  return (
    <Card onPress={() => router.push(`/admin/job/${job.id}`)} accessibilityLabel={`${job.title}, ${applicants} applicants`} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <AppText style={{ fontSize: 15, fontWeight: '700' }}>{job.title}</AppText>
          <AppText style={{ fontSize: 12, color: colors.muted }}>Posted {timeAgo(job.postedAt)}</AppText>
        </View>
        <AppText style={{ fontSize: 13, fontWeight: '700' }}>
          {applicants} {applicants === 1 ? 'applicant' : 'applicants'}
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Tag label={job.type} />
        <Tag label={job.location} />
        <Tag label={job.experience} />
      </View>
    </Card>
  );
}

function UserRow({ user }) {
  const n = user.applications;
  return (
    <Card
      onPress={n ? () => router.push({ pathname: '/admin/list', params: { type: 'applicants', user: user.id } }) : undefined}
      accessibilityLabel={`${user.email}, ${n} applications`}
      style={s.row}
    >
      <Avatar text={user.email.slice(0, 2).toUpperCase()} size={42} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText style={{ fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
          {user.email}
        </AppText>
        <AppText style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>
          Joined {formatDate(user.joinedAt)}
          {user.lastSignInAt ? ` · Last active ${timeAgo(user.lastSignInAt)}` : ''}
        </AppText>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <AppText style={{ fontSize: 16, fontWeight: '800', color: n ? colors.primary : colors.placeholder }}>{n}</AppText>
        <AppText style={{ fontSize: 11, color: colors.muted }}>{n === 1 ? 'application' : 'applications'}</AppText>
      </View>
    </Card>
  );
}

function Empty({ type, query, usersMissing }) {
  let text = query ? 'Nothing matches your search.' : 'Nothing here yet.';
  if (usersMissing) text = 'The users list is not set up yet. Run supabase/schema.sql again in the Supabase SQL Editor.';
  else if (!query && type === 'hired') text = 'No one has been hired yet.';
  else if (!query && type === 'users') text = 'No candidate has created an account yet.';
  return (
    <Card style={{ alignItems: 'center', padding: 24 }}>
      <AppText style={{ color: colors.muted, textAlign: 'center', lineHeight: 20 }}>{text}</AppText>
    </Card>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 10, paddingBottom: 32, width: '100%', maxWidth: 900, alignSelf: 'center' },
  search: {
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
