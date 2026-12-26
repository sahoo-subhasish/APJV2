import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NoticeCard } from '../../components/cards/NoticeCard';
import { AppHeader } from '../../components/common/AppHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { BellIcon } from '../../components/common/Icons';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { CardListSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { useStudentNotices } from '../../hooks/queries/useNoticeQueries';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { SPACING } from '../../theme/tokens';
import { getUserFriendlyError } from '../../utils/errorMessage';

interface NoticesScreenProps {
  componentId: string;
}

export function NoticesScreen({ componentId }: NoticesScreenProps) {
  const { palette } = useTheme();
  const noticesQuery = useStudentNotices();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Notices"
        subtitle="Tap a notice to read"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      {noticesQuery.isLoading ? (
        <CardListSkeleton count={4} />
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
              data={noticesQuery.data?.notices ?? []}
              keyExtractor={(item) => item._id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              {...scrollProps}
              renderItem={({ item }) => (
                <NoticeCard
                  notice={item}
                  numberOfLines={2}
                  onPress={() =>
                    StudentNavigator.openNoticeDetail(componentId, {
                      noticeId: item._id,
                      initialNotice: item,
                    })
                  }
                />
              )}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <EmptyState
                    icon={<BellIcon size={32} color={palette.textMuted} />}
                    title="No notices available"
                    description="You're all caught up. Check back later for hostel updates."
                  />
                </View>
              }
            />
          )}
        </PullToRefresh>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  emptyWrap: {
    paddingTop: SPACING.xl,
  },
});
