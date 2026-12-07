import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Avatar, Button, Card, Chip, StatusBadge, Tag } from '../../../components/ui';
import { confirm } from '../../../confirm';
import { STATUSES, useApp } from '../../../store';
import { colors, radius } from '../../../theme';
import { formatDate, formatSize, initials } from '../../../utils';

// Screens at least this wide show the list and the selected applicant side by side.
const WIDE = 860;
// The stages a recruiter moves someone through before the final decision.
const STAGES = ['Applied', 'Shortlisted', 'Interview'];

export default function JobApplicants() {
  const { id, applicant } = useLocalSearchParams();
  const { jobs, applications, toggleJobOpen, setApplicationStatus, deleteJob, openResume, adminAuthed } = useApp();
  const { width } = useWindowDimensions();
  // Opened from the Applicants or Hired list with ?applicant=<id>: show that person straight away.
  const [selectedId, setSelectedId] = useState(typeof applicant === 'string' ? applicant : null);
  const [filter, setFilter] = useState('All');
  if (!adminAuthed) return <Redirect href="/admin/login" />;

  const job = jobs.find((j) => j.id === id);
  if (!job) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <AppText>Job not found.</AppText>
      </View>
    );
  }

  const wide = width >= WIDE;
  const applicants = applications.filter((a) => a.jobId === job.id);
  const visible = filter === 'All' ? applicants : applicants.filter((a) => a.status === filter);
  // On wide screens someone is always selected so the right panel is never empty.
  const selected =
    applicants.find((a) => a.id === selectedId) || (wide ? visible[0] || applicants[0] : null);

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

  const header = (
    <JobHeader
      job={job}
      onEdit={() => router.push({ pathname: '/admin/new-job', params: { id: job.id } })}
      onToggle={() => toggleJobOpen(job.id)}
      onDelete={onDelete}
    />
  );

  const list = (
    <ApplicantList
      applicants={applicants}
      visible={visible}
      filter={filter}
      onFilter={setFilter}
      selectedId={selected ? selected.id : null}
      onSelect={setSelectedId}
    />
  );

  const detail = selected ? (
    <ApplicantDetail
      app={selected}
      onStatus={(st) => setApplicationStatus(selected.id, st)}
      onOpenResume={async () => {
        // Browsers block tabs opened after a wait, so on web open the tab first and fill it in.
        const tab = Platform.OS === 'web' ? window.open('', '_blank') : null;
        const url = await openResume(selected);
        if (!url) {
          if (tab) tab.close();
        } else if (tab) {
          tab.location.href = url;
        } else {
          Linking.openURL(url);
        }
      }}
      onBack={wide ? null : () => setSelectedId(null)}
    />
  ) : null;

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: job.title }} />
      {wide ? (
        <View style={[s.page, { flex: 1 }]}>
          {header}
          <View style={s.split}>
            <ScrollView style={s.listPane} contentContainerStyle={{ padding: 12, gap: 6 }}>
              {list}
            </ScrollView>
            <ScrollView style={s.detailPane} contentContainerStyle={{ padding: 24 }}>
              {detail || <EmptyDetail />}
            </ScrollView>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
          {detail ? (
            <Card style={{ padding: 18 }}>{detail}</Card>
          ) : (
            <>
              {header}
              <Card style={{ padding: 10, gap: 6 }}>{list}</Card>
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function JobHeader({ job, onEdit, onToggle, onDelete }) {
  return (
    <Card style={s.jobHeader}>
      <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <AppText style={{ fontSize: 20, fontWeight: '800' }}>{job.title}</AppText>
          <StatusBadge status={job.open ? 'Open' : 'Closed'} />
        </View>
        <AppText style={{ fontSize: 14, color: colors.muted }}>
          {job.type} · {job.location} · {job.experience}
        </AppText>
        {job.address ? <AppText style={{ fontSize: 13, color: colors.text2 }}>{job.address}</AppText> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <SmallButton title="Edit" onPress={onEdit} />
        <SmallButton title={job.open ? 'Close job' : 'Re-open'} onPress={onToggle} />
        <SmallButton title="Delete" onPress={onDelete} danger />
      </View>
    </Card>
  );
}

function ApplicantList({ applicants, visible, filter, onFilter, selectedId, onSelect }) {
  const count = (st) => applicants.filter((a) => a.status === st).length;
  return (
    <>
      <AppText style={{ fontSize: 15, fontWeight: '700', paddingHorizontal: 6, paddingTop: 4 }}>
        Applicants ({applicants.length})
      </AppText>
      {applicants.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, padding: 6 }}>
          {['All', ...STATUSES].map((st) => {
            const n = st === 'All' ? applicants.length : count(st);
            if (st !== 'All' && !n) return null;
            return <Chip key={st} label={`${st} ${n}`} active={filter === st} onPress={() => onFilter(st)} />;
          })}
        </ScrollView>
      ) : null}

      {!applicants.length ? (
        <View style={{ padding: 20, alignItems: 'center', gap: 4 }}>
          <AppText style={{ fontWeight: '700' }}>No applicants yet</AppText>
          <AppText style={{ color: colors.muted, fontSize: 13 }}>Applications will appear here.</AppText>
        </View>
      ) : !visible.length ? (
        <AppText style={{ padding: 16, color: colors.muted, fontSize: 13 }}>No one at this stage.</AppText>
      ) : (
        visible.map((a) => {
          const active = a.id === selectedId;
          return (
            <Pressable
              key={a.id}
              onPress={() => onSelect(a.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${a.name}, ${a.status}`}
              style={({ pressed }) => [s.row, active && s.rowActive, pressed && !active && { backgroundColor: colors.soft }]}
            >
              <Avatar text={initials(a.name)} size={38} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText style={{ fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
                  {a.name}
                </AppText>
                <AppText style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>
                  {formatDate(a.appliedAt)}
                  {a.resume ? ' · Resume' : ''}
                </AppText>
              </View>
              <StatusBadge status={a.status} />
            </Pressable>
          );
        })
      )}
    </>
  );
}

function ApplicantDetail({ app, onStatus, onOpenResume, onBack }) {
  const decided = app.status === 'Hired' || app.status === 'Rejected';
  return (
    <View style={{ gap: 22, maxWidth: 720 }}>
      {onBack ? (
        <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start' }}>
          <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>← All applicants</AppText>
        </Pressable>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar text={initials(app.name)} size={56} />
        <View style={{ flex: 1 }}>
          <AppText style={{ fontSize: 22, fontWeight: '800' }}>{app.name}</AppText>
          <AppText style={{ fontSize: 13, color: colors.muted }}>Applied {formatDate(app.appliedAt)}</AppText>
        </View>
        <StatusBadge status={app.status} />
      </View>

      <Section title="Contact">
        <InfoRow label="Email" value={app.email} onPress={() => Linking.openURL(`mailto:${app.email}`)} />
        <InfoRow label="Phone" value={app.phone} onPress={() => Linking.openURL(`tel:${app.phone.replace(/\s/g, '')}`)} />
        {app.linkedin ? (
          <InfoRow
            label="LinkedIn"
            value={app.linkedin}
            onPress={() => Linking.openURL(app.linkedin.startsWith('http') ? app.linkedin : `https://${app.linkedin}`)}
          />
        ) : null}
      </Section>

      {app.resume ? (
        <Section title="Resume">
          <View style={s.resume}>
            <View style={s.resumeIcon}>
              <AppText style={{ color: colors.primary, fontWeight: '800', fontSize: 11 }}>
                {/\.docx?$/i.test(app.resume.name) ? 'DOC' : 'PDF'}
              </AppText>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText style={{ fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
                {app.resume.name}
              </AppText>
              {app.resume.size ? (
                <AppText style={{ fontSize: 12, color: colors.muted }}>{formatSize(app.resume.size)}</AppText>
              ) : null}
            </View>
            <SmallButton title="Open" onPress={onOpenResume} />
          </View>
        </Section>
      ) : null}

      <Section title="About">
        <AppText style={{ fontSize: 15, lineHeight: 23, color: colors.text2 }}>{app.about}</AppText>
      </Section>

      {app.skills.length ? (
        <Section title="Skills">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {app.skills.map((sk, i) => (
              <Tag key={`${i}-${sk}`} label={sk} variant="brand" />
            ))}
          </View>
        </Section>
      ) : null}

      <Section title="Stage">
        {/* Progress through the stages; tap one to move the applicant there. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {STAGES.map((st, i) => {
            const active = app.status === st;
            return (
              <View key={st} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {i ? <AppText style={{ color: colors.placeholder }}>›</AppText> : null}
                <Pressable
                  onPress={() => onStatus(st)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[s.stage, active && s.stageActive]}
                >
                  <AppText style={{ fontSize: 13, fontWeight: '700', color: active ? '#FFFFFF' : colors.text }}>{st}</AppText>
                </Pressable>
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
          <Button
            title={app.status === 'Hired' ? 'Hired ✓' : 'Hire'}
            onPress={() => onStatus('Hired')}
            disabled={app.status === 'Hired'}
            style={{ flex: 1, height: 46 }}
          />
          <Button
            title={app.status === 'Rejected' ? 'Rejected' : 'Reject'}
            variant="secondary"
            onPress={() => onStatus('Rejected')}
            disabled={app.status === 'Rejected'}
            style={{ flex: 1, height: 46 }}
          />
        </View>
        {decided ? (
          <AppText style={{ fontSize: 12, color: colors.muted }}>
            Changed your mind? Tap a stage above to move them back.
          </AppText>
        ) : null}
      </Section>
    </View>
  );
}

function EmptyDetail() {
  return (
    <View style={{ alignItems: 'center', paddingTop: 60, gap: 6 }}>
      <AppText style={{ fontSize: 16, fontWeight: '700' }}>No applicants yet</AppText>
      <AppText style={{ color: colors.muted }}>When someone applies, their details will show here.</AppText>
    </View>
  );
}

function Section({ title, children }) {
  return (
    <View style={{ gap: 10 }}>
      <AppText style={s.sectionTitle}>{title}</AppText>
      {children}
    </View>
  );
}

function InfoRow({ label, value, onPress }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'baseline' }}>
      <AppText style={{ width: 72, fontSize: 13, color: colors.muted }}>{label}</AppText>
      <AppText
        style={{ flex: 1, fontSize: 14, fontWeight: '600', color: colors.primary }}
        onPress={onPress}
        numberOfLines={1}
      >
        {value}
      </AppText>
    </View>
  );
}

function SmallButton({ title, onPress, danger }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.small, danger && { borderColor: colors.dangerBg }, pressed && { backgroundColor: colors.soft }]}
    >
      <AppText style={{ fontSize: 13, fontWeight: '700', color: danger ? colors.danger : colors.text }}>{title}</AppText>
    </Pressable>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 1200, alignSelf: 'center', padding: 20, gap: 16 },
  split: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  listPane: { width: 340, flexGrow: 0, borderRightWidth: 1, borderRightColor: colors.borderLight },
  detailPane: { flex: 1 },
  jobHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.md },
  rowActive: { backgroundColor: colors.tint },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  resume: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.soft,
  },
  resumeIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stageActive: { backgroundColor: colors.dark, borderColor: colors.dark },
  small: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
});
