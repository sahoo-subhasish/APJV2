import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { ConcernCard } from '../../components/cards/ConcernCard';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ConcernIcon, PlusIcon, SearchIcon } from '../../components/common/Icons';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { CardListSkeleton } from '../../components/skeletons/ScreenSkeletons';
import {
  useCommitteeConcerns,
  useStudentConcerns,
} from '../../hooks/queries/useConcernQueries';
import { useAuthState } from '../../hooks/useAuthState';
import { useDebounce } from '../../hooks/useDebounce';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/tokens';
import type { Concern, ConcernStatus } from '../../types/models';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { formatSubjectLabel } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface MyConcernsScreenProps {
  componentId: string;
}

type ScopeMode = 'mine' | 'committee';
type StatusFilter = 'all' | ConcernStatus;

const STATUS_FILTERS: ReadonlyArray<{ label: string; value: StatusFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Forwarded', value: 'forwarded' },
  { label: 'Resolved', value: 'resolved' },
  { label: 'Rejected', value: 'rejected' },
];

export function MyConcernsScreen({ componentId }: MyConcernsScreenProps) {
  const { palette } = useTheme();
  const { student } = useAuthState();
  const isGeneralSecretary = student?.role === 'general-secretary';
  const isCommitteeMember =
    student?.role === 'committee-member' || isGeneralSecretary;
  const assignedSubjects = student?.committeeSubjects ?? [];

  const [scope, setScope] = useState<ScopeMode>(
    isCommitteeMember ? 'committee' : 'mine'
  );
  const didDefaultToCommitteeRef = useRef(isCommitteeMember);

  useEffect(() => {
    if (isCommitteeMember && !didDefaultToCommitteeRef.current) {
      didDefaultToCommitteeRef.current = true;
      setScope('committee');
    }
  }, [isCommitteeMember]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText.trim(), 300);

  const filters = useMemo(() => {
    const f: { search?: string; status?: ConcernStatus } = {};
    if (debouncedSearch) f.search = debouncedSearch;
    if (statusFilter !== 'all') f.status = statusFilter;
    return Object.keys(f).length > 0 ? f : undefined;
  }, [debouncedSearch, statusFilter]);

  const myQuery = useStudentConcerns(filters);
  const committeeQuery = useCommitteeConcerns(filters, isCommitteeMember && scope === 'committee');

  const activeQuery = scope === 'committee' && isCommitteeMember ? committeeQuery : myQuery;
  const concerns: Concern[] =
    scope === 'committee' && isCommitteeMember
      ? committeeQuery.data?.concerns ?? []
      : myQuery.data ?? [];

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {/* Header matching Image 3 wireframe */}
      <View style={styles.header}>
        <AppText variant="display">
          {scope === 'committee' && isCommitteeMember ? 'Concerns' : 'My Concerns'}
        </AppText>
        <Pressable
          onPress={() => StudentNavigator.openCreateConcern(componentId)}
          accessibilityRole="button"
          accessibilityLabel="Create new concern"
          style={({ pressed }) => [
            styles.plusButton,
            { backgroundColor: palette.primary, borderColor: palette.primary },
            pressed && styles.pressed,
          ]}
        >
          <PlusIcon size={22} color={palette.primaryText} />
        </Pressable>
      </View>

      {/* Committee Queue first for committee members & general secretary */}
      {isCommitteeMember ? (
        <View style={styles.toggleWrap}>
          <SegmentedControl
            options={[
              {
                label: 'Committee Queue',
                value: 'committee',
                badgeCount: committeeQuery.data?.counts?.pending,
              },
              { label: 'My Concerns', value: 'mine' },
            ]}
            value={scope}
            onChange={setScope}
          />
        </View>
      ) : null}

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <SearchIcon size={18} color={palette.textMuted} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search by subject or description..."
            placeholderTextColor={palette.textMuted}
            style={[styles.searchInput, TYPOGRAPHY.body, { color: palette.text }]}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {/* Horizontal Status Filter Chips */}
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

      {activeQuery.isLoading ? (
        <CardListSkeleton count={4} />
      ) : activeQuery.isError ? (
        <EmptyState
          title="Could not load concerns"
          description={getUserFriendlyError(activeQuery.error)}
          actionLabel="Retry"
          onAction={() => activeQuery.refetch()}
        />
      ) : (
        <PullToRefresh
          refreshing={activeQuery.isRefetching && !activeQuery.isLoading}
          onRefresh={() => {
            activeQuery.refetch();
          }}
        >
          {(scrollProps) => (
            <FlatList
              data={concerns}
              keyExtractor={(item) => item._id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              {...scrollProps}
              renderItem={({ item }) => (
                <ConcernCard
                  concern={item}
                  showStudentInfo={scope === 'committee'}
                  onPress={() =>
                    StudentNavigator.openConcernDetail(componentId, {
                      concernId: item._id,
                      initialConcern: item,
                      isCommitteeView: scope === 'committee',
                    })
                  }
                />
              )}
              ListEmptyComponent={
                <EmptyState
                  icon={<ConcernIcon size={32} color={palette.textMuted} />}
                  title={debouncedSearch ? 'No matching concerns' : 'No concerns raised yet'}
                  description={
                    debouncedSearch
                      ? 'Try searching with a different keyword.'
                      : scope === 'committee'
                      ? isGeneralSecretary
                        ? 'All student concerns across every category will appear here.'
                        : assignedSubjects.length === 0
                        ? 'No committee subjects are assigned to your account yet.'
                        : `Concerns for ${assignedSubjects.map(formatSubjectLabel).join(', ')} will appear here.`
                      : 'Tap the + button to raise an electricity, mess, or maintenance concern.'
                  }
                  actionLabel={
                    !debouncedSearch && scope === 'mine' ? 'Raise a Concern' : undefined
                  }
                  onAction={
                    !debouncedSearch && scope === 'mine'
                      ? () => StudentNavigator.openCreateConcern(componentId)
                      : undefined
                  }
                />
              }
            />
          )}
        </PullToRefresh>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  plusButton: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  toggleWrap: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  searchWrap: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm + 2,
  },
  filterScroll: {
    flexGrow: 0,
    marginBottom: SPACING.md,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 44,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SPACING.sm,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xxxl + 16,
  },
});
