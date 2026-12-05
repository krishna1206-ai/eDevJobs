import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { confirm } from '../../../confirm';
import { useState } from 'react';
import { FlatList, Linking, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Avatar, Button, Card, StatusBadge, Tag } from '../../../components/ui';
import { STATUSES, useApp } from '../../../store';
import { colors, radius } from '../../../theme';
import { formatDate, formatSize, initials } from '../../../utils';

export default function JobApplicants() {
  const { id } = useLocalSearchParams();
  const { jobs, applications, toggleJobOpen, setApplicationStatus, deleteJob, adminAuthed } = useApp();
  const [expanded, setExpanded] = useState(null);
  if (!adminAuthed) return <Redirect href="/admin/login" />;
  const job = jobs.find((j) => j.id === id);

  async function onDelete() {
    const ok = await confirm(
      'Delete this job?',
      `"${job.title}" and its ${applicants.length} application(s) will be removed. This cannot be undone.`,
      'Delete'
    );
    if (!ok) return;
    deleteJob(job.id);
    router.back();
  }

  if (!job) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <AppText>Job not found.</AppText>
      </View>
    );
  }

  const applicants = applications.filter((a) => a.jobId === job.id);

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: job.title }} />
      <FlatList
        data={applicants}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 32 }}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 4 }}>
            <Card style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <AppText style={{ fontSize: 14, color: colors.muted }}>
                  {job.type} · {job.location} · {job.experience}
                </AppText>
                <StatusBadge status={job.open ? 'Open' : 'Closed'} />
              </View>
              {job.address ? (
                <AppText style={{ fontSize: 13, color: colors.text2, lineHeight: 19 }}>
                  <AppText style={{ fontSize: 13, fontWeight: '700' }}>Address: </AppText>
                  {job.address}
                </AppText>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button
                  style={{ flex: 1, height: 46 }}
                  title="Edit"
                  variant="secondary"
                  onPress={() => router.push({ pathname: '/admin/new-job', params: { id: job.id } })}
                />
                <Button
                  style={{ flex: 1, height: 46 }}
                  title={job.open ? 'Close job' : 'Re-open'}
                  variant="secondary"
                  onPress={() => toggleJobOpen(job.id)}
                />
              </View>
              <Button style={{ height: 44 }} title="Delete job" variant="ghost" onPress={onDelete} />
            </Card>
            <AppText style={{ fontSize: 16, fontWeight: '700' }}>
              {applicants.length} {applicants.length === 1 ? 'applicant' : 'applicants'}
            </AppText>
          </View>
        }
        ListEmptyComponent={
          <Card style={{ alignItems: 'center', padding: 24 }}>
            <AppText style={{ fontWeight: '700' }}>No applicants yet</AppText>
            <AppText style={{ color: colors.muted, marginTop: 4 }}>Applications will appear here.</AppText>
          </Card>
        }
        renderItem={({ item }) => {
          const open = expanded === item.id;
          return (
            <Card style={{ gap: 12 }}>
              <Pressable
                onPress={() => setExpanded(open ? null : item.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                accessibilityLabel={`${item.name}, ${item.status}. ${open ? 'Hide' : 'Show'} details`}
                style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}
              >
                <Avatar text={initials(item.name)} size={44} />
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontSize: 16, fontWeight: '700' }}>{item.name}</AppText>
                  <AppText style={{ fontSize: 13, color: colors.muted }}>Applied {formatDate(item.appliedAt)}</AppText>
                </View>
                <StatusBadge status={item.status} />
              </Pressable>

              <AppText style={{ fontSize: 14, lineHeight: 21, color: colors.text2 }} numberOfLines={open ? undefined : 2}>
                {item.about}
              </AppText>

              {open ? (
                <View style={{ gap: 12 }}>
                  {item.skills && item.skills.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {item.skills.map((sk) => <Tag key={sk} label={sk} variant="brand" />)}
                    </View>
                  ) : null}

                  <View style={{ gap: 6 }}>
                    <Contact label="Email" value={item.email} onPress={() => Linking.openURL(`mailto:${item.email}`)} />
                    <Contact label="Phone" value={item.phone} onPress={() => Linking.openURL(`tel:${item.phone.replace(/\s/g, '')}`)} />
                    {item.linkedin ? (
                      <Contact
                        label="LinkedIn"
                        value={item.linkedin}
                        onPress={() => Linking.openURL(item.linkedin.startsWith('http') ? item.linkedin : `https://${item.linkedin}`)}
                      />
                    ) : null}
                    {item.resume ? (
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <AppText style={{ fontSize: 13, color: colors.muted }}>Resume</AppText>
                        <AppText style={{ fontSize: 13, fontWeight: '600' }}>
                          {item.resume.name} {item.resume.size ? `(${formatSize(item.resume.size)})` : ''}
                        </AppText>
                      </View>
                    ) : null}
                  </View>

                  <View style={{ gap: 8 }}>
                    <AppText style={{ fontSize: 13, fontWeight: '700' }}>Update status</AppText>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {STATUSES.map((st) => {
                        const active = item.status === st;
                        return (
                          <Pressable
                            key={st}
                            onPress={() => setApplicationStatus(item.id, st)}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            style={{
                              minHeight: 38,
                              paddingHorizontal: 14,
                              justifyContent: 'center',
                              borderRadius: radius.pill,
                              borderWidth: 1,
                              borderColor: active ? colors.dark : colors.border,
                              backgroundColor: active ? colors.dark : colors.card,
                            }}
                          >
                            <AppText style={{ fontSize: 13, fontWeight: '700', color: active ? '#FFFFFF' : colors.text }}>
                              {st === 'Hired' ? 'Hire' : st}
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              ) : (
                <AppText style={{ fontSize: 13, color: colors.primary, fontWeight: '700' }} onPress={() => setExpanded(item.id)}>
                  View full profile
                </AppText>
              )}
            </Card>
          );
        }}
      />
    </SafeAreaView>
  );
}

function Contact({ label, value, onPress }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <AppText style={{ fontSize: 13, color: colors.muted }}>{label}</AppText>
      <AppText style={{ fontSize: 13, fontWeight: '600', color: colors.primary, flexShrink: 1 }} onPress={onPress} numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}
