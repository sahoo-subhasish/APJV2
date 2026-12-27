import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConcernCard } from '../../components/cards/ConcernCard';
import { NoticeCard } from '../../components/cards/NoticeCard';
import { StudentListCard } from '../../components/cards/StudentListCard';
import { AppButton } from '../../components/common/AppButton';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import {
  BellIcon,
  ConcernIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
} from '../../components/common/Icons';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { CardListSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { useDeleteNotice } from '../../hooks/mutations/useNoticeMutations';
import { useAdminStudents } from '../../hooks/queries/useAdminStudentQueries';
import { useAdminMe } from '../../hooks/queries/useAuthQueries';
import { useAdminConcerns } from '../../hooks/queries/useConcernQueries';
import { useAdminNotices } from '../../hooks/queries/useNoticeQueries';
import { AdminNavigator } from '../../navigation/AdminNavigator';
import { authStore } from '../../store/authStore';
import { useTheme } from '../../theme/ThemeContext';
import { MessAdminDashboardScreen } from './MessAdminDashboardScreen';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { ConcernStatus } from '../../types/models';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { getInitials } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface Props {
  componentId: string;
}

type AdminTab = 'concerns' | 'notices' | 'students';
type AdminStatusFilter = 'all' | Extract<ConcernStatus, 'forwarded' | 'resolved' | 'rejected'>;
type StudentFilter = 'all' | 'present' | 'absent' | 'committee';

const STATUS_FILTERS: ReadonlyArray<{ label: string; value: AdminStatusFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'Forwarded', value: 'forwarded' },
  { label: 'Resolved', value: 'resolved' },
  { label: 'Rejected', value: 'rejected' },
];

const STUDENT_FILTERS: ReadonlyArray<{ label: string; value: StudentFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'Present', value: 'present' },
  { label: 'Absent', value: 'absent' },
  { label: 'Committee', value: 'committee' },
];

export function AdminDashboardScreen({ componentId }: Props) {
  const { palette } = useTheme();
  const adminMe = useAdminMe(true);
  const admin = adminMe.data ?? authStore.getAdmin();

  if (adminMe.isLoading && !admin) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <CardListSkeleton count={4} />
      </SafeAreaView>
    );
  }

  if (admin?.role === 'mess') {
    return <MessAdminDashboardScreen componentId={componentId} />;
  }

  return <WardenDashboardContent componentId={componentId} />;
}

function WardenDashboardContent({ componentId }: Props) {
  const { palette } = useTheme();
  const [tab, setTab] = useState<AdminTab>('concerns');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('all');
  const [studentFilter, setStudentFilter] = useState<StudentFilter>('all');
  const [studentSearch, setStudentSearch] = useState('');

  const adminMe = useAdminMe(true);
  const concernsQuery = useAdminConcerns();
  const noticesQuery = useAdminNotices();
  const studentsQuery = useAdminStudents(true);
  const deleteNotice = useDeleteNotice();

  const admin = adminMe.data ?? authStore.getAdmin();

  const allConcerns = concernsQuery.data ?? [];
  const notices = noticesQuery.data ?? [];
  const allStudents = studentsQuery.data ?? [];

  const stats = useMemo(() => {
    let forwarded = 0;
    let resolved = 0;
    for (const c of allConcerns) {
      if (c.status === 'forwarded') forwarded += 1;
      else if (c.status === 'resolved') resolved += 1;
    }
    return {
      forwarded,
      resolved,
      notices: notices.length,
      students: allStudents.length,
    };
  }, [allConcerns, notices.length, allStudents.length]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return allStudents.filter((s) => {
      if (studentFilter === 'present' && !s.present) return false;
      if (studentFilter === 'absent' && s.present) return false;
      if (
        studentFilter === 'committee' &&
        s.role !== 'committee-member' &&
        s.role !== 'general-secretary'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.fullName?.toLowerCase().includes(q) ||
        s.regNumber?.toLowerCase().includes(q) ||
        s.roomNumber?.toLowerCase().includes(q) ||
        s.branch?.toLowerCase().includes(q) ||
        s.contactNumber?.toLowerCase().includes(q)
      );
    });
  }, [allStudents, studentFilter, studentSearch]);

  const filteredConcerns = useMemo(
    () =>
      statusFilter === 'all'
        ? allConcerns
        : allConcerns.filter((c) => c.status === statusFilter),
    [allConcerns, statusFilter]
  );

  const handleDeleteNotice = (noticeId: string) => {
    showConfirm({
      title: 'Delete Notice',
      message: 'Remove this notice permanently?',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteNotice.mutateAsync(noticeId);
          haptics.success();
        } catch (err) {
          haptics.error();
          showAlert('Delete Failed', getUserFriendlyError(err), 'danger');
        }
      },
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      {/* Executive Admin Header */}
      <View style={styles.header}>
        <View style={styles.welcome}>
          <AppText variant="overline" style={{ color: palette.primary }}>
            Welcome
          </AppText>
          <AppText variant="display" numberOfLines={1} style={styles.adminName}>
            {admin?.fullName ?? 'Admin'}
          </AppText>
        </View>

        <Pressable
          onPress={() => AdminNavigator.openProfile(componentId)}
          accessibilityRole="button"
          accessibilityLabel="Open admin profile"
          style={({ pressed }) => [
            styles.profileCircle,
            { backgroundColor: palette.primary, borderColor: palette.border },
            pressed && styles.pressed,
          ]}
        >
          <AppText variant="bodySemiBold" style={{ color: palette.primaryText }}>
            {getInitials(admin?.fullName)}
          </AppText>
        </Pressable>
      </View>

      {/* Compact 3-Stat Overview Strip */}
      <View
        style={[
          styles.statsStrip,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Pressable
          style={styles.statItem}
          onPress={() => {
            setTab('concerns');
            setStatusFilter('forwarded');
          }}
        >
          <AppText variant="title" style={{ color: stats.forwarded > 0 ? palette.primary : palette.text }}>
            {stats.forwarded}
          </AppText>
          <AppText variant="small" tone="muted">
            Action Needed
          </AppText>
        </Pressable>

        <View style={[styles.statDivider, { backgroundColor: palette.border }]} />

        <Pressable
          style={styles.statItem}
          onPress={() => {
            setTab('concerns');
            setStatusFilter('resolved');
          }}
        >
          <AppText variant="title" style={{ color: palette.success }}>
            {stats.resolved}
          </AppText>
          <AppText variant="small" tone="muted">
            Resolved
          </AppText>
        </Pressable>

        <View style={[styles.statDivider, { backgroundColor: palette.border }]} />

        <Pressable
          style={styles.statItem}
          onPress={() => setTab('notices')}
        >
          <AppText variant="title">{stats.notices}</AppText>
          <AppText variant="small" tone="muted">
            Notices
          </AppText>
        </Pressable>

        <View style={[styles.statDivider, { backgroundColor: palette.border }]} />

        <Pressable
          style={styles.statItem}
          onPress={() => setTab('students')}
        >
          <AppText variant="title">{stats.students}</AppText>
          <AppText variant="small" tone="muted">
            Students
          </AppText>
        </Pressable>
      </View>

      {/* Segmented Toggle: CONCERNS | NOTICES | STUDENTS */}
      <View style={styles.toggleWrap}>
        <SegmentedControl<AdminTab>
          options={[
            { label: 'CONCERNS', value: 'concerns', badgeCount: stats.forwarded },
            { label: 'NOTICES', value: 'notices' },
            { label: 'STUDENTS', value: 'students' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {tab === 'concerns' ? (
        <View style={styles.flex}>
          {/* Status Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterContent}
          >
            {STATUS_FILTERS.map((chip) => {
              const active = statusFilter === chip.value;
              return (
                <Pressable
                  key={chip.value}
                  onPress={() => {
                    if (!active) {
                      haptics.selection();
                      setStatusFilter(chip.value);
                    }
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? palette.primary : palette.card,
                      borderColor: active ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <AppText
                    variant="small"
                    style={{
                      color: active ? palette.primaryText : palette.textSecondary,
                      fontWeight: active ? '700' : '500',
                    }}
                  >
                    {chip.label}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          {concernsQuery.isLoading ? (
            <CardListSkeleton count={4} />
          ) : concernsQuery.isError ? (
            <EmptyState
              title="Could not load concerns"
              description={getUserFriendlyError(concernsQuery.error)}
              actionLabel="Retry"
              onAction={() => concernsQuery.refetch()}
            />
          ) : (
            <PullToRefresh
              refreshing={concernsQuery.isRefetching && !concernsQuery.isLoading}
              onRefresh={() => {
                concernsQuery.refetch();
              }}
            >
              {(scrollProps) => (
                <FlatList
                  data={filteredConcerns}
                  keyExtractor={(item) => item._id}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                  {...scrollProps}
                  renderItem={({ item }) => (
                    <ConcernCard
                      concern={item}
                      showStudentInfo
                      onPress={() =>
                        AdminNavigator.openConcernDetail(componentId, {
                          concernId: item._id,
                          initialConcern: item,
                        })
                      }
                    />
                  )}
                  ListEmptyComponent={
                    <EmptyState
                      icon={<ConcernIcon size={32} color={palette.textMuted} />}
                      title={
                        statusFilter === 'all'
                          ? 'No forwarded concerns'
                          : `No ${statusFilter} concerns`
                      }
                      description={
                        statusFilter === 'all'
                          ? 'Concerns forwarded by committee members will appear here.'
                          : 'Switch filters above to view other concerns.'
                      }
                    />
                  }
                />
              )}
            </PullToRefresh>
          )}
        </View>
      ) : tab === 'notices' ? (
        <View style={styles.flex}>
          {/* Prominent Create a Notice button */}
          <View style={styles.createBtnWrap}>
            <AppButton
              label="Create a Notice"
              icon={<PlusIcon size={18} color={palette.primaryText} />}
              onPress={() => AdminNavigator.openCreateNotice(componentId)}
            />
          </View>

          {noticesQuery.isLoading ? (
            <CardListSkeleton count={3} />
          ) : noticesQuery.isError ? (
            <EmptyState
              title="Could not load notices"
              description={getUserFriendlyError(noticesQuery.error)}
              actionLabel="Retry"
              onAction={() => noticesQuery.refetch()}
            />
          ) : (
            <PullToRefresh
              refreshing={noticesQuery.isRefetching && !noticesQuery.isLoading}
              onRefresh={() => {
                noticesQuery.refetch();
              }}
            >
              {(scrollProps) => (
                <FlatList
                  data={notices}
                  keyExtractor={(item) => item._id}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                  {...scrollProps}
                  renderItem={({ item }) => (
                    <NoticeCard
                      notice={item}
                      fallbackAuthor={admin?.fullName ?? 'You'}
                      onDelete={() => handleDeleteNotice(item._id)}
                    />
                  )}
                  ListEmptyComponent={
                    <EmptyState
                      icon={<BellIcon size={32} color={palette.textMuted} />}
                      title="No notices published yet"
                      description="Tap Create a Notice above to broadcast an update to all residents."
                    />
                  }
                />
              )}
            </PullToRefresh>
          )}
        </View>
      ) : (
        <View style={styles.flex}>
          {/* Search Bar */}
          <View style={styles.searchWrap}>
            <View
              style={[
                styles.searchBar,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <SearchIcon size={16} color={palette.textMuted} />
              <TextInput
                value={studentSearch}
                onChangeText={setStudentSearch}
                placeholder="Search name, reg no, room, branch..."
                placeholderTextColor={palette.textMuted}
                style={[styles.searchInput, { color: palette.text }]}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {studentSearch ? (
                <Pressable onPress={() => setStudentSearch('')} hitSlop={8}>
                  <AppText variant="small" tone="muted">
                    Clear
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterContent}
          >
            {STUDENT_FILTERS.map((chip) => {
              const active = studentFilter === chip.value;
              return (
                <Pressable
                  key={chip.value}
                  onPress={() => {
                    if (!active) {
                      haptics.selection();
                      setStudentFilter(chip.value);
                    }
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? palette.primary : palette.card,
                      borderColor: active ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <AppText
                    variant="small"
                    style={{
                      color: active ? palette.primaryText : palette.textSecondary,
                      fontWeight: active ? '700' : '500',
                    }}
                  >
                    {chip.label}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          {studentsQuery.isLoading ? (
            <CardListSkeleton count={5} />
          ) : studentsQuery.isError ? (
            <EmptyState
              title="Could not load students"
              description={getUserFriendlyError(studentsQuery.error)}
              actionLabel="Retry"
              onAction={() => studentsQuery.refetch()}
            />
          ) : (
            <PullToRefresh
              refreshing={studentsQuery.isRefetching && !studentsQuery.isLoading}
              onRefresh={() => {
                studentsQuery.refetch();
              }}
            >
              {(scrollProps) => (
                <FlatList
                  data={filteredStudents}
                  keyExtractor={(item) => item._id}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  {...scrollProps}
                  renderItem={({ item }) => (
                    <StudentListCard
                      student={item}
                      onPress={() =>
                        AdminNavigator.openStudentDetail(componentId, { student: item })
                      }
                    />
                  )}
                  ListEmptyComponent={
                    <EmptyState
                      icon={<UserIcon size={32} color={palette.textMuted} />}
                      title="No students found"
                      description={
                        studentSearch.trim()
                          ? 'Try a different name, registration number, or room.'
                          : 'No students match the selected filter.'
                      }
                    />
                  }
                />
              )}
            </PullToRefresh>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  welcome: {
    flex: 1,
    marginRight: SPACING.md,
  },
  adminName: {
    marginTop: 2,
  },
  profileCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  toggleWrap: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  filterScroll: {
    flexGrow: 0,
    marginBottom: SPACING.sm + 2,
  },
  filterContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  filterChip: {
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  createBtnWrap: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  searchWrap: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm + 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 42,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xxxl,
  },
});
