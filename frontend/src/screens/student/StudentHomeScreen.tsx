import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { ConcernCard } from '../../components/cards/ConcernCard';
import { NoticeCard } from '../../components/cards/NoticeCard';
import { MessMenuCard } from '../../components/cards/MessMenuCard';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { HomeSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { useStudentMe } from '../../hooks/queries/useAuthQueries';
import { useCommitteeConcerns } from '../../hooks/queries/useConcernQueries';
import { useMessMenu } from '../../hooks/queries/useMealQueries';
import { useStudentNotices } from '../../hooks/queries/useNoticeQueries';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { SPACING } from '../../theme/tokens';
import type { StudentTabKey } from '../../types/models';
import { getUserFriendlyError } from '../../utils/errorMessage';

interface StudentHomeScreenProps {
  componentId: string;
  onSwitchTab: (tab: StudentTabKey) => void;
}

export function StudentHomeScreen({ componentId, onSwitchTab }: StudentHomeScreenProps) {
  const { palette } = useTheme();
  const meQuery = useStudentMe(true);
  const isCommitteeMember =
    meQuery.data?.role === 'committee-member' ||
    meQuery.data?.role === 'general-secretary';
  const menuQuery = useMessMenu();
  const noticesQuery = useStudentNotices();
  const committeePendingQuery = useCommitteeConcerns(
    { status: 'pending' },
    isCommitteeMember
  );

  const isInitialLoading =
    meQuery.isLoading && menuQuery.isLoading && noticesQuery.isLoading;

  const isRefreshing =
    (meQuery.isRefetching && !meQuery.isLoading) ||
    (menuQuery.isRefetching && !menuQuery.isLoading) ||
    (noticesQuery.isRefetching && !noticesQuery.isLoading) ||
    (isCommitteeMember && committeePendingQuery.isRefetching && !committeePendingQuery.isLoading);

  const handleRefresh = () => {
    meQuery.refetch();
    menuQuery.refetch();
    noticesQuery.refetch();
    if (isCommitteeMember) {
      committeePendingQuery.refetch();
    }
  };

  if (isInitialLoading) {
    return (
      <ScrollView
        style={[styles.container, { backgroundColor: palette.background }]}
        showsVerticalScrollIndicator={false}
      >
        <HomeSkeleton />
      </ScrollView>
    );
  }

  const student = meQuery.data;
  const allNotices = noticesQuery.data?.notices ?? [];
  const newNotices = allNotices.filter((n) => n.isNew);
  const unseenCount = newNotices.length;
  const pendingConcerns = (committeePendingQuery.data?.concerns ?? []).filter(
    (c) => c.status === 'pending'
  );

  return (
    <PullToRefresh
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
      style={{ backgroundColor: palette.background }}
    >
      {(scrollProps) => (
        <ScrollView
          style={[styles.container, { backgroundColor: palette.background }]}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          {...scrollProps}
        >
      {/* Welcome Header */}
      <View style={styles.welcomeRow}>
        <AppText variant="body" tone="muted">
          Welcome
        </AppText>
        <AppText variant="display" numberOfLines={1}>
          {student?.fullName ?? 'Resident'}
        </AppText>
      </View>

      {/* Today's Mess Menu (3-column card per Image 3) */}
      <View style={styles.section}>
        <MessMenuCard
          menu={menuQuery.data?.todayMenu ?? null}
          activeMeal={menuQuery.data?.activeMeal ?? null}
          badgeLabel={menuQuery.data?.todayMenu ? 'Today' : undefined}
          onPress={() => onSwitchTab('mess')}
        />
        {menuQuery.isError ? (
          <AppText variant="small" tone="error" style={styles.inlineErr}>
            {getUserFriendlyError(menuQuery.error, 'Could not load today’s menu.')}
          </AppText>
        ) : null}
      </View>

      {/* Committee Member Unresolved (Pending-only) Concerns Section */}
      {isCommitteeMember ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.noticesTitleRow}>
              <AppText variant="subtitle">Pending Concerns</AppText>
              {pendingConcerns.length > 0 ? (
                <Badge label={`${pendingConcerns.length}`} tone="warning" />
              ) : null}
            </View>
            <Pressable onPress={() => onSwitchTab('concerns')} hitSlop={8}>
              <AppText variant="captionMedium" tone="secondary">
                View Queue
              </AppText>
            </Pressable>
          </View>

          {committeePendingQuery.isError ? (
            <EmptyState
              title="Could not load concerns"
              description={getUserFriendlyError(committeePendingQuery.error)}
              actionLabel="Retry"
              onAction={() => committeePendingQuery.refetch()}
            />
          ) : pendingConcerns.length === 0 ? (
            <EmptyState
              title="No pending concerns"
              description="All concerns assigned to your committee are resolved or forwarded."
            />
          ) : (
            pendingConcerns.map((concern) => (
              <ConcernCard
                key={concern._id}
                concern={concern}
                showStudentInfo
                onPress={() =>
                  StudentNavigator.openConcernDetail(componentId, {
                    concernId: concern._id,
                    initialConcern: concern,
                    isCommitteeView: true,
                  })
                }
              />
            ))
          )}
        </View>
      ) : null}

      {/* Notices Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.noticesTitleRow}>
            <AppText variant="subtitle">New Notices</AppText>
            {unseenCount > 0 ? <Badge label={`${unseenCount} new`} tone="inverse" /> : null}
          </View>
          <Pressable
            onPress={() => StudentNavigator.openNotices(componentId)}
            hitSlop={8}
          >
            <AppText variant="captionMedium" tone="secondary">
              View All
            </AppText>
          </Pressable>
        </View>

        {noticesQuery.isError ? (
          <EmptyState
            title="Could not load notices"
            description={getUserFriendlyError(noticesQuery.error)}
            actionLabel="Retry"
            onAction={() => noticesQuery.refetch()}
          />
        ) : newNotices.length === 0 ? (
          <EmptyState
            title="No new notices"
            description="You're all caught up. Read notices remain available in View All."
            actionLabel={allNotices.length > 0 ? 'View All Notices' : undefined}
            onAction={
              allNotices.length > 0
                ? () => StudentNavigator.openNotices(componentId)
                : undefined
            }
          />
        ) : (
          newNotices.map((notice) => (
            <NoticeCard
              key={notice._id}
              notice={notice}
              numberOfLines={2}
              onPress={() =>
                StudentNavigator.openNoticeDetail(componentId, {
                  noticeId: notice._id,
                  initialNotice: notice,
                })
              }
            />
          ))
        )}
      </View>
        </ScrollView>
      )}
    </PullToRefresh>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xxxl + 12,
  },
  welcomeRow: {
    marginBottom: SPACING.xl,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  noticesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  inlineErr: {
    marginTop: SPACING.xs,
  },
});
