import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MealHistoryCard } from '../../components/cards/MealHistoryCard';
import { MealReviewPost } from '../../components/cards/MealReviewPost';
import { MessMenuCard } from '../../components/cards/MessMenuCard';
import { AppModal } from '../../components/common/AppModal';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import {
  BackIcon,
  ChevronRightIcon,
  MessIcon,
  PlusIcon,
  ReplyBubbleIcon,
} from '../../components/common/Icons';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { CardListSkeleton, MessSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { DAYS_OF_WEEK, MESS_DAILY_RATE } from '../../config/constants';
import { useDeleteMealRating } from '../../hooks/mutations/useMealMutations';
import { useMealFeed } from '../../hooks/queries/useMealFeedQueries';
import { useMessMenu, useStudentMeals } from '../../hooks/queries/useMealQueries';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type {
  DayOfWeek,
  MealEntry,
  MealReviewPostItem,
  MealType,
} from '../../types/models';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import {
  formatCurrencyINR,
  formatDate,
  formatMealTypeLabel,
} from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface MessScreenProps {
  componentId?: string;
}

type MessTab = 'menu' | 'reviews' | 'history';
type FeedFilter = 'all' | MealType;

interface RatingTarget {
  entry: MealEntry;
  type: MealType;
}

const TAB_OPTIONS: ReadonlyArray<{ label: string; value: MessTab }> = [
  { label: 'Menu', value: 'menu' },
  { label: 'Reviews', value: 'reviews' },
  { label: 'History', value: 'history' },
];

const FEED_FILTERS: ReadonlyArray<{ label: string; value: FeedFilter }> = [
  { label: 'Dinner', value: 'dinner' },
  { label: 'Lunch', value: 'lunch' },
  { label: 'Breakfast', value: 'breakfast' },
  { label: 'All', value: 'all' },
];

function getIstDateKey(offsetDays = 0): string {
  const target = new Date(Date.now() + offsetDays * 86400000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function formatDateKeyLabel(dateKey: string, isToday: boolean): string {
  const d = new Date(`${dateKey}T12:00:00+05:30`);
  const formatted = d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return isToday ? `Today · ${formatted}` : formatted;
}

export function MessScreen({ componentId }: MessScreenProps) {
  const { palette } = useTheme();
  const [activeTab, setActiveTab] = useState<MessTab>('menu');
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const handleManualRefresh = async (...tasks: Array<() => Promise<unknown>>) => {
    setManualRefreshing(true);
    try {
      await Promise.all(tasks.map((fn) => fn()));
    } finally {
      setManualRefreshing(false);
    }
  };
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | null>(null);
  const [feedOffset, setFeedOffset] = useState(0);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('dinner');
  const [ratingPickerOpen, setRatingPickerOpen] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const selectedDateKey = useMemo(() => getIstDateKey(feedOffset), [feedOffset]);
  const isTodayFeed = feedOffset === 0;

  const mealsQuery = useStudentMeals();
  const menuQuery = useMessMenu();
  const feedQuery = useMealFeed(
    selectedDateKey,
    feedFilter === 'all' ? undefined : feedFilter,
    activeTab === 'reviews'
  );
  const deleteRatingMutation = useDeleteMealRating();

  const effectiveDay: DayOfWeek = selectedDay ?? menuQuery.data?.today ?? 'Monday';
  const selectedDayMenu = useMemo(
    () => menuQuery.data?.menu?.find((m) => m.day === effectiveDay) ?? null,
    [menuQuery.data?.menu, effectiveDay]
  );

  const mealData = mealsQuery.data;
  const entries = mealData?.meals ?? [];
  const activeMeal = menuQuery.data?.activeMeal;

  const openCreateReview = (target: RatingTarget) => {
    if (!componentId || !mealData?.mealId) return;
    StudentNavigator.openCreateMealReview(componentId, {
      mealId: mealData.mealId,
      mealEntryId: target.entry._id,
      type: target.type,
      date: target.entry.date,
      onSubmitted: () => {
        feedQuery.refetch();
      },
    });
  };

  const unratedTakenMeals = useMemo<RatingTarget[]>(() => {
    const order: MealType[] = ['dinner', 'lunch', 'breakfast'];
    const list: RatingTarget[] = [];
    for (const entry of entries) {
      for (const slotType of order) {
        if (entry[slotType]?.taken && !entry[slotType]?.rating) {
          list.push({ entry, type: slotType });
        }
      }
    }
    return list;
  }, [entries]);

  const handleOpenRateFab = () => {
    haptics.selection();
    if (feedFilter !== 'all') {
      const exact = unratedTakenMeals.find(
        (m) => m.entry.dateKey === selectedDateKey && m.type === feedFilter
      );
      if (exact) {
        openCreateReview(exact);
        return;
      }
    }

    if (unratedTakenMeals.length === 0) {
      showAlert(
        'Nothing to Rate',
        'Scan a meal QR code to log a meal first, or delete an existing rating to post a new one.',
        'info'
      );
      return;
    }

    if (unratedTakenMeals.length === 1) {
      openCreateReview(unratedTakenMeals[0]);
      return;
    }

    setRatingPickerOpen(true);
  };

  const handleDeleteRating = (
    mealId: string,
    mealEntryId: string,
    type: MealType,
    dateLabel: string
  ) => {
    showConfirm({
      title: 'Delete Rating',
      message: `Remove your ${type} rating for ${dateLabel}? All replies on it will also be deleted.`,
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteRatingMutation.mutateAsync({
            mealId,
            mealEntryId,
            type,
          });
          haptics.success();
          feedQuery.refetch();
        } catch (err) {
          haptics.error();
          showAlert('Error', getUserFriendlyError(err), 'danger');
        }
      },
    });
  };

  const openThread = (review: MealReviewPostItem) => {
    if (!componentId) return;
    StudentNavigator.openMealThread(componentId, {
      mealId: review.mealId,
      mealEntryId: review.mealEntryId,
      type: review.type,
      initialReview: review,
    });
  };

  const openThreadFromHistory = (entry: MealEntry, type: MealType) => {
    if (!componentId || !mealData?.mealId) return;
    StudentNavigator.openMealThread(componentId, {
      mealId: mealData.mealId,
      mealEntryId: entry._id,
      type,
    });
  };

  if (mealsQuery.isLoading && menuQuery.isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <MessSkeleton />
      </View>
    );
  }

  const renderTopChrome = () => (
    <View style={styles.chromePad}>
      <View style={styles.titleBar}>
        <AppText variant="display">Mess</AppText>
        {activeMeal ? (
          <Badge label={`${activeMeal.type.toUpperCase()} LIVE`} tone="success" />
        ) : null}
      </View>

      {/* Classic Mess Bill Summary Card (₹113/day) */}
      <View
        style={[
          styles.billCard,
          { backgroundColor: palette.primary, borderColor: palette.primary },
        ]}
      >
        <View style={styles.billTop}>
          <View>
            <AppText
              variant="captionMedium"
              style={{ color: palette.primaryText, opacity: 0.78 }}
            >
              Current Mess Bill
            </AppText>
            <AppText
              variant="display"
              style={{ color: palette.primaryText, marginTop: 4, fontSize: 32, lineHeight: 38 }}
            >
              {formatCurrencyINR(mealData?.bill ?? 0)}
            </AppText>
          </View>
          <View
            style={[
              styles.ratePill,
              { borderColor: palette.primaryText },
            ]}
          >
            <AppText variant="small" style={{ color: palette.primaryText, fontWeight: '600' }}>
              ₹{mealData?.ratePerDay ?? MESS_DAILY_RATE}/day
            </AppText>
          </View>
        </View>

        <View style={[styles.billStats, { borderTopColor: palette.primaryText }]}>
          <View style={styles.statCol}>
            <AppText variant="bodySemiBold" style={{ color: palette.primaryText }}>
              {mealData?.totalDaysBilled ?? 0}
            </AppText>
            <AppText variant="small" style={{ color: palette.primaryText, opacity: 0.72 }}>
              Billed Days
            </AppText>
          </View>
          <View style={styles.statCol}>
            <AppText variant="bodySemiBold" style={{ color: palette.primaryText }}>
              {mealData?.totalMealsTaken ?? 0}
            </AppText>
            <AppText variant="small" style={{ color: palette.primaryText, opacity: 0.72 }}>
              Meals Scanned
            </AppText>
          </View>
        </View>
      </View>

      {/* Menu | Reviews | History Switcher */}
      <SegmentedControl<MessTab>
        options={TAB_OPTIONS}
        value={activeTab}
        onChange={setActiveTab}
        style={styles.tabControl}
      />
    </View>
  );

  const renderMenuBody = () => (
    <PullToRefresh
      refreshing={manualRefreshing}
      onRefresh={() => {
        handleManualRefresh(
          () => mealsQuery.refetch(),
          () => menuQuery.refetch()
        );
      }}
    >
      {(scrollProps) => (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          {...scrollProps}
        >
          {renderTopChrome()}

          <View style={styles.innerPad}>
            {/* Mon–Sun Selector */}
            <View
              style={[
                styles.dayStrip,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}
            >
              {DAYS_OF_WEEK.map((d) => {
                const active = d.full === effectiveDay;
                return (
                  <Pressable
                    key={d.full}
                    onPress={() => {
                      haptics.selection();
                      setSelectedDay(d.full);
                    }}
                    style={[
                      styles.dayBtn,
                      active && { backgroundColor: palette.primary },
                    ]}
                  >
                    <AppText
                      variant="small"
                      style={{
                        color: active ? palette.primaryText : palette.textSecondary,
                        fontWeight: active ? '700' : '500',
                      }}
                    >
                      {d.short}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <MessMenuCard
              menu={selectedDayMenu}
              activeMeal={effectiveDay === menuQuery.data?.today ? activeMeal : null}
              title={`${effectiveDay}'s Menu`}
              badgeLabel={effectiveDay === menuQuery.data?.today ? 'Today' : undefined}
            />
          </View>
        </ScrollView>
      )}
    </PullToRefresh>
  );

  const renderReviewsHeader = () => (
    <View>
      {renderTopChrome()}

      <View style={[styles.feedControls, { borderBottomColor: palette.border }]}>
        {/* Date Switcher */}
        <View style={styles.dateRow}>
          <Pressable
            onPress={() => {
              haptics.selection();
              setFeedOffset((d) => d - 1);
            }}
            hitSlop={10}
            style={[styles.dateArrow, { borderColor: palette.border, backgroundColor: palette.surface }]}
          >
            <BackIcon size={15} color={palette.text} />
          </Pressable>

          <View style={styles.dateCenter}>
            <AppText variant="bodySemiBold">
              {formatDateKeyLabel(selectedDateKey, isTodayFeed)}
            </AppText>
            <AppText variant="small" tone="muted">
              {feedQuery.data?.averageRating
                ? `Avg ${feedQuery.data.averageRating} ★ · ${feedQuery.data.totalReviews} review${feedQuery.data.totalReviews === 1 ? '' : 's'}`
                : `${feedQuery.data?.totalReviews ?? 0} review${(feedQuery.data?.totalReviews ?? 0) === 1 ? '' : 's'}`}
            </AppText>
          </View>

          <Pressable
            onPress={() => {
              if (feedOffset >= 0) return;
              haptics.selection();
              setFeedOffset((d) => Math.min(0, d + 1));
            }}
            disabled={isTodayFeed}
            hitSlop={10}
            style={[
              styles.dateArrow,
              { borderColor: palette.border, backgroundColor: palette.surface },
              isTodayFeed && styles.disabledArrow,
            ]}
          >
            <ChevronRightIcon size={15} color={palette.text} />
          </Pressable>
        </View>

        {/* Meal Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContent}
        >
          {FEED_FILTERS.map((chip) => {
            const active = feedFilter === chip.value;
            return (
              <Pressable
                key={chip.value}
                onPress={() => {
                  if (!active) {
                    haptics.selection();
                    setFeedFilter(chip.value);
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
      </View>
    </View>
  );

  const renderReviewsBody = () => (
    <PullToRefresh
      refreshing={manualRefreshing}
      onRefresh={() => {
        handleManualRefresh(() => feedQuery.refetch());
      }}
    >
      {(scrollProps) => (
        <FlatList
          data={feedQuery.data?.reviews ?? []}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderReviewsHeader}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.feedListContent}
          {...scrollProps}
          renderItem={({ item }) => (
            <MealReviewPost
              review={item}
              showMealChip={feedFilter === 'all'}
              onPress={() => openThread(item)}
              onReplyPress={() => openThread(item)}
              onPreviewImage={setPreviewUri}
              onDelete={
                item.canDelete
                  ? () =>
                      handleDeleteRating(
                        item.mealId,
                        item.mealEntryId,
                        item.type,
                        formatDate(item.date)
                      )
                  : undefined
              }
            />
          )}
          ListEmptyComponent={
            feedQuery.isLoading ? (
              <View style={styles.innerPad}>
                <CardListSkeleton count={3} />
              </View>
            ) : feedQuery.isError ? (
              <EmptyState
                title="Could not load meal reviews"
                description={getUserFriendlyError(feedQuery.error)}
                actionLabel="Retry"
                onAction={() => feedQuery.refetch()}
              />
            ) : (
              <EmptyState
                icon={<ReplyBubbleIcon size={30} color={palette.textMuted} />}
                title={
                  feedFilter === 'all'
                    ? 'No meal reviews yet'
                    : `No ${feedFilter} reviews yet`
                }
                description="Once students rate a meal, everyone can read comments, view photos, and reply here."
              />
            )
          }
        />
      )}
    </PullToRefresh>
  );

  const renderHistoryBody = () => (
    <PullToRefresh
      refreshing={manualRefreshing}
      onRefresh={() => {
        handleManualRefresh(() => mealsQuery.refetch());
      }}
    >
      {(scrollProps) => (
        <FlatList
          data={entries}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={renderTopChrome}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.historyListContent}
          {...scrollProps}
          renderItem={({ item }) => (
            <View style={styles.innerPad}>
              <MealHistoryCard
                entry={item}
                onDeleteRating={(entry, type) => {
                  if (!mealData?.mealId) return;
                  handleDeleteRating(mealData.mealId, entry._id, type, formatDate(entry.date));
                }}
                onOpenThread={openThreadFromHistory}
                onPreviewImage={setPreviewUri}
              />
            </View>
          )}
          ListEmptyComponent={
            mealsQuery.isError ? (
              <EmptyState
                title="Could not load meal history"
                description={getUserFriendlyError(mealsQuery.error)}
                actionLabel="Retry"
                onAction={() => mealsQuery.refetch()}
              />
            ) : (
              <EmptyState
                icon={<MessIcon size={32} color={palette.textMuted} />}
                title="No meals recorded yet"
                description="Scan the active QR code in the dining hall during meal timings to log your meals and share feedback."
              />
            )
          }
        />
      )}
    </PullToRefresh>
  );

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {activeTab === 'menu'
        ? renderMenuBody()
        : activeTab === 'reviews'
        ? renderReviewsBody()
        : renderHistoryBody()}

      {/* Circular + FAB in bottom-right of Reviews tab */}
      {activeTab === 'reviews' ? (
        <Pressable
          onPress={handleOpenRateFab}
          accessibilityRole="button"
          accessibilityLabel="Rate a meal"
          style={({ pressed }) => [
            styles.fab,
            { backgroundColor: palette.primary },
            pressed && styles.fabPressed,
          ]}
        >
          <PlusIcon size={26} color={palette.primaryText} strokeWidth={2.4} />
        </Pressable>
      ) : null}

      {/* Unrated Meal Picker Modal when multiple meals are eligible */}
      <AppModal
        visible={ratingPickerOpen}
        title="Select Meal to Rate"
        onClose={() => setRatingPickerOpen(false)}
      >
        <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
          {unratedTakenMeals.map((item) => (
            <Pressable
              key={`${item.entry._id}_${item.type}`}
              onPress={() => {
                setRatingPickerOpen(false);
                openCreateReview(item);
              }}
              style={({ pressed }) => [
                styles.pickerRow,
                { borderColor: palette.border, backgroundColor: palette.surface },
                pressed && styles.pressed,
              ]}
            >
              <View>
                <AppText variant="bodySemiBold">
                  {formatMealTypeLabel(item.type)}
                </AppText>
                <AppText variant="small" tone="muted">
                  {formatDate(item.entry.date)}
                </AppText>
              </View>
              <ChevronRightIcon size={18} color={palette.textMuted} />
            </Pressable>
          ))}
        </ScrollView>
      </AppModal>

      {/* Fullscreen Photo Preview */}
      {previewUri ? (
        <Modal
          visible
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setPreviewUri(null)}
        >
          <Pressable
            style={styles.lightboxBackdrop}
            onPress={() => setPreviewUri(null)}
          >
            <Image
              source={{ uri: previewUri }}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
            <AppText variant="caption" style={styles.lightboxHint}>
              Tap anywhere to close
            </AppText>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  chromePad: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  innerPad: {
    paddingHorizontal: SPACING.lg,
  },
  scrollContent: {
    paddingBottom: SPACING.xxxl + 20,
  },
  feedListContent: {
    paddingBottom: 108,
  },
  historyListContent: {
    paddingBottom: SPACING.xxxl + 20,
  },
  titleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  billCard: {
    borderWidth: 1,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  billTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  ratePill: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    opacity: 0.9,
  },
  billStats: {
    flexDirection: 'row',
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: SPACING.xxl,
  },
  statCol: {
    gap: 2,
  },
  tabControl: {
    marginBottom: SPACING.lg,
  },
  dayStrip: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 3,
    marginBottom: SPACING.md + 2,
  },
  dayBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  reviewsTeaser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    marginTop: SPACING.lg,
  },
  teaserText: {
    flex: 1,
    gap: 1,
  },
  pressed: {
    opacity: 0.85,
  },
  feedControls: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 2,
  },
  dateArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledArrow: {
    opacity: 0.35,
  },
  dateCenter: {
    alignItems: 'center',
    gap: 1,
  },
  filterContent: {
    gap: SPACING.sm,
  },
  filterChip: {
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  modalDate: {
    marginBottom: SPACING.md,
  },
  starPicker: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  ratingErr: {
    marginBottom: SPACING.sm,
  },
  attachLabel: {
    marginBottom: SPACING.xs + 2,
  },
  photoPicker: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm + 2,
  },
  photoPreviewBox: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    marginBottom: SPACING.sm + 2,
  },
  photoPreview: {
    width: '100%',
    height: 150,
  },
  photoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  fileName: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  removePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  noEditHint: {
    marginBottom: SPACING.md,
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  lightboxImage: {
    width: '100%',
    height: '76%',
  },
  lightboxHint: {
    color: 'rgba(255, 255, 255, 0.72)',
    marginTop: SPACING.md,
  },
  fab: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: SPACING.lg + 4,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
  },
  fabPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.95 }],
  },
  pickerScroll: {
    maxHeight: 280,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.sm,
  },
});
