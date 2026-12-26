import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConcernCard } from '../../components/cards/ConcernCard';
import { NoticeCard } from '../../components/cards/NoticeCard';
import { AppButton } from '../../components/common/AppButton';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { BellIcon, ConcernIcon, PlusIcon } from '../../components/common/Icons';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { CardListSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { useDeleteNotice } from '../../hooks/mutations/useNoticeMutations';
import { useAdminMe } from '../../hooks/queries/useAuthQueries';
import { useAdminConcerns } from '../../hooks/queries/useConcernQueries';
import { useAdminNotices } from '../../hooks/queries/useNoticeQueries';
import { AdminNavigator } from '../../navigation/AdminNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { ConcernStatus } from '../../types/models';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { getInitials } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface Props {
  componentId: string;
}

type AdminTab = 'concerns' | 'notices';
type AdminStatusFilter = 'all' | Extract<ConcernStatus, 'forwarded' | 'resolved' | 'rejected'>;

const STATUS_FILTERS: ReadonlyArray<{ label: string; value: AdminStatusFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'Forwarded', value: 'forwarded' },
  { label: 'Resolved', value: 'resolved' },
  { label: 'Rejected', value: 'rejected' },
];

export function AdminDashboardScreen({ componentId }: Props) {
  const { palette } = useTheme();
  const [tab, setTab] = useState<AdminTab>('concerns');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('all');

  const adminMe = useAdminMe(true);
  const concernsQuery = useAdminConcerns();
  const noticesQuery = useAdminNotices();
  const deleteNotice = useDeleteNotice();

  const admin = adminMe.data;
  const allConcerns = concernsQuery.data ?? [];
  const notices = noticesQuery.data ?? [];

  const stats = useMemo(() => {
    let forwarded = 0;
    let resolved = 0;
    for (const c of allConcerns) {
      if (c.status === 'forwarded') forwarded += 1;
      else if (c.status === 'resolved') resolved += 1;
    }
    return { forwarded, resolved, notices: notices.length };
  }, [allConcerns, notices.length]);

  const filteredConcerns = useMemo(
    () =>
      statusFilter === 'all'
        ? allConcerns
        : allConcerns.filter((c) => c.status === statusFilter),
    [allConcerns, statusFilter]
  );

  const handleDeleteNotice = (noticeId: string) => {
    Alert.alert('Delete Notice', 'Remove this notice permanently?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteNotice.mutateAsync(noticeId);
            haptics.success();
          } catch (err) {
            haptics.error();
            Alert.alert('Delete Failed', getUserFriendlyError(err));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      {/* Executive Admin Header */}
      <View style={styles.header}>
        <View style={styles.welcome}>
          <AppText variant="overline" style={{ color: palette.primary }}>
            {admin?.role ? `${admin.role.toUpperCase()} PANEL` : 'ADMIN PANEL'}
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
      </View>

      {/* Segmented Toggle: CONCERN | NOTICE */}
      <View style={styles.toggleWrap}>
        <SegmentedControl<AdminTab>
          options={[
            { label: 'CONCERNS', value: 'concerns', badgeCount: stats.forwarded },
            { label: 'NOTICES', value: 'notices' },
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
      ) : (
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
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xxxl,
  },
});
