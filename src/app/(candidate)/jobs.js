import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Card, Chip, Logo, StatusBadge, Tag } from '../../components/ui';
import { hasApplied, useApp } from '../../store';
import { colors, font, radius } from '../../theme';
import { timeAgo } from '../../utils';

export default function Jobs() {
  const { jobs, applications, profile, savedJobs, toggleSaveJob, backendError, refresh } = useApp();
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }
  const [filter, setFilter] = useState('All');

  const openJobs = useMemo(() => jobs.filter((j) => j.open), [jobs]);

  // Filter chips come from the jobs themselves, like the website's filters.
  const filters = useMemo(() => {
    const set = new Set();
    openJobs.forEach((j) => {
      set.add(j.type);
      set.add(j.location);
    });
    return ['All', 'Saved', ...set];
  }, [openJobs]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return openJobs.filter((j) => {
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Saved' ? savedJobs.includes(j.id) : j.type === filter || j.location === filter);
      const haystack = [j.title, j.category, j.location, ...j.skills].join(' ').toLowerCase();
      return matchesFilter && (!q || haystack.includes(q));
    });
  }, [openJobs, query, filter, savedJobs]);

  const firstName = profile.name.trim().split(' ')[0];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <FlatList
        data={visible}
        keyExtractor={(j) => j.id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Logo size={24} />
            </View>
            <View>
              <AppText style={{ fontSize: 15, color: colors.muted }}>{firstName ? `Hi ${firstName},` : 'Welcome,'}</AppText>
              <AppText style={s.h1}>Find your next job</AppText>
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search role, skill or city"
              placeholderTextColor={colors.placeholder}
              accessibilityLabel="Search jobs"
              returnKeyType="search"
              style={[s.search, { fontFamily: font }]}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {filters.map((f) => (
                <Chip key={f} label={f} active={f === filter} onPress={() => setFilter(f)} />
              ))}
            </ScrollView>
            <AppText style={{ fontSize: 16, fontWeight: '700', marginTop: 4 }}>
              {visible.length} open {visible.length === 1 ? 'role' : 'roles'}
            </AppText>
          </View>
        }
        ListEmptyComponent={
          <Card style={{ alignItems: 'center', padding: 24 }}>
            <AppText style={{ fontWeight: '700', fontSize: 16 }}>
              {backendError
                ? 'Jobs could not be loaded'
                : filter === 'Saved' && !query
                  ? 'No saved jobs yet'
                  : 'No jobs match your search'}
            </AppText>
            <AppText style={{ color: colors.muted, marginTop: 4, textAlign: 'center' }}>
              {backendError ||
                (filter === 'Saved' && !query ? 'Tap “Save” on a job to keep it here.' : 'Try another keyword or choose “All”.')}
            </AppText>
          </Card>
        }
        renderItem={({ item }) => {
          const applied = hasApplied(applications, item.id);
          const saved = savedJobs.includes(item.id);
          return (
            // The card's tappable area and the Save button are siblings (a button inside a button is not allowed).
            <View>
              <Card
                onPress={() => router.push(`/job/${item.id}`)}
                accessibilityLabel={`${item.title}, ${item.type}, ${item.location}`}
                style={{ gap: 10 }}
              >
                <View style={{ paddingRight: 84 }}>
                  <AppText style={{ fontSize: 16, fontWeight: '700' }}>{item.title}</AppText>
                  <AppText style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>
                    {item.category} · {timeAgo(item.postedAt)}
                  </AppText>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <Tag label={item.type} />
                  <Tag label={item.location} />
                  <Tag label={item.experience} />
                </View>
              </Card>
              <View style={s.corner}>
                {applied ? (
                  <StatusBadge status="Applied" />
                ) : (
                  <Pressable
                    onPress={() => toggleSaveJob(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={saved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                    hitSlop={8}
                    style={[s.save, saved && s.saveActive]}
                  >
                    <AppText style={{ fontSize: 12, fontWeight: '700', color: saved ? '#FFFFFF' : colors.text }}>
                      {saved ? 'Saved' : 'Save'}
                    </AppText>
                  </Pressable>
                )}
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  corner: { position: 'absolute', top: 16, right: 16 },
  save: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  saveActive: { backgroundColor: colors.dark, borderColor: colors.dark },
  h1: { fontSize: 28, fontWeight: '800', letterSpacing: -0.3 },
  search: {
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 18,
    fontSize: 15,
    color: colors.text,
  },
});
