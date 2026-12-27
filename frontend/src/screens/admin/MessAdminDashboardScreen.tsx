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
import { SafeAreaView } from 'react-native-safe-area-context';
import { MealReviewPost } from '../../components/cards/MealReviewPost';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import {
  BackIcon,
  ChevronRightIcon,
  MessIcon,
  QrScanIcon,
  StarIcon,
} from '../../components/common/Icons';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { CardListSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { useAdminMe } from '../../hooks/queries/useAuthQueries';
import { useMessOverview } from '../../hooks/queries/useMessAdminQueries';
import { AdminNavigator } from '../../navigation/AdminNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { MealReviewPostItem, MealType, MessMealRatingItem } from '../../types/models';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { formatMealTypeLabel, getInitials } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface Props {
  componentId: string;
}

type MealFilter = 'all' | MealType;

const MEAL_FILTERS: ReadonlyArray<{ label: string; value: MealFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'Breakfast', value: 'breakfast' },
  { label: 'Lunch', value: 'lunch' },
  { label: 'Dinner', value: 'dinner' },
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

export function MessAdminDashboardScreen({ componentId }: Props) {
  const { palette } = useTheme();
  const [dayOffset, setDayOffset] = useState(0);
  const [mealFilter, setMealFilter] = useState<MealFilter>('all');
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const handleManualRefresh = async () => {
    setManualRefreshing(true);
    try {
      await overviewQuery.refetch();
    } finally {
      setManualRefreshing(false);
    }
  };

  const selectedDateKey = useMemo(() => getIstDateKey(dayOffset), [dayOffset]);
  const isToday = dayOffset === 0;

  const adminMe = useAdminMe(true);
  const overviewQuery = useMessOverview(selectedDateKey);
  const admin = adminMe.data;
  const overview = overviewQuery.data;

  const counts = overview?.counts ?? {
    breakfast: 0,
    lunch: 0,
    dinner: 0,
    totalUniqueStudents: 0,
  };
  const allRatings = overview?.ratings ?? [];
  const filteredRatings = useMemo(
    () =>
      mealFilter === 'all'
        ? allRatings
        : allRatings.filter((r) => r.type === mealFilter),
    [allRatings, mealFilter]
  );

  const activeAvg = useMemo(() => {
    if (!filteredRatings.length) return null;
    const sum = filteredRatings.reduce((acc, item) => acc + item.rating, 0);
    return (sum / filteredRatings.length).toFixed(1);
  }, [filteredRatings]);

  const activeMeal = overview?.activeMeal ?? null;

  const renderRatingItem = ({ item }: { item: MessMealRatingItem }) => {
    const asPost: MealReviewPostItem = {
      id: item.id,
      mealId: item.mealId,
      mealEntryId: item.mealEntryId,
      type: item.type,
      date: item.date,
      dateKey: item.dateKey,
      rating: item.rating,
      comment: item.comment,
      image: item.image,
      replyCount: item.replyCount ?? 0,
      canDelete: false,
      author: {
        _id: item.student?._id ?? null,
        fullName: item.student?.fullName || 'Student',
        handle: item.student?.regNumber || '',
        roomNumber: item.student?.roomNumber || '',
        branch: item.student?.branch || '',
        roleTag: null,
      },
    };

    const handleOpen = () => {
      if (!item.mealId) return;
      AdminNavigator.openMealThread(componentId, {
        mealId: item.mealId,
        mealEntryId: item.mealEntryId,
        type: item.type,
        initialReview: asPost,
      });
    };

    return (
      <MealReviewPost
        review={asPost}
        showMealChip={mealFilter === 'all'}
        onPress={handleOpen}
        onReplyPress={handleOpen}
        onPreviewImage={setPreviewUri}
      />
    );
  };

  const renderHeader = () => (
    <View style={styles.headerPad}>
      {/* Dedicated QR Code Launcher Banner */}
      <Pressable
        onPress={() => AdminNavigator.openMessQR(componentId)}
        accessibilityRole="button"
        accessibilityLabel="Open Meal QR Code screen"
        style={({ pressed }) => [
          styles.qrBanner,
          { backgroundColor: palette.primary, borderColor: palette.primary },
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.qrIconWrap}>
          <QrScanIcon size={24} color={palette.primaryText} />
        </View>
        <View style={styles.qrBannerText}>
          <AppText variant="bodySemiBold" style={{ color: palette.primaryText }}>
            Meal QR Code
          </AppText>
          <AppText variant="small" style={{ color: palette.primaryText, opacity: 0.85 }}>
            {activeMeal
              ? `${formatMealTypeLabel(activeMeal.type)} is live · Tap to display & refresh`
              : 'Tap to check active meal window'}
          </AppText>
        </View>
        <ChevronRightIcon size={20} color={palette.primaryText} />
      </Pressable>

      {/* Date Switcher */}
      <View style={styles.dateRow}>
        <Pressable
          onPress={() => {
            haptics.selection();
            setDayOffset((d) => d - 1);
          }}
          hitSlop={10}
          style={[styles.dateArrow, { borderColor: palette.border, backgroundColor: palette.surface }]}
          accessibilityLabel="Previous day"
        >
          <BackIcon size={16} color={palette.text} />
        </Pressable>

        <View style={styles.dateCenter}>
          <AppText variant="bodySemiBold">
            {formatDateKeyLabel(selectedDateKey, isToday)}
          </AppText>
          <AppText variant="small" tone="muted">
            {counts.totalUniqueStudents} unique student{counts.totalUniqueStudents === 1 ? '' : 's'} ate
          </AppText>
        </View>

        <Pressable
          onPress={() => {
            if (dayOffset >= 0) return;
            haptics.selection();
            setDayOffset((d) => Math.min(0, d + 1));
          }}
          disabled={isToday}
          hitSlop={10}
          style={[
            styles.dateArrow,
            styles.arrowRight,
            { borderColor: palette.border, backgroundColor: palette.surface },
            isToday && styles.disabledArrow,
          ]}
          accessibilityLabel="Next day"
        >
          <ChevronRightIcon size={16} color={palette.text} />
        </Pressable>
      </View>

      {/* Breakfast | Lunch | Dinner Count Strip */}
      <View
        style={[
          styles.statsStrip,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Pressable
          style={styles.statItem}
          onPress={() => setMealFilter(mealFilter === 'breakfast' ? 'all' : 'breakfast')}
        >
          <AppText
            variant="title"
            style={{ color: mealFilter === 'breakfast' ? palette.primary : palette.text }}
          >
            {counts.breakfast}
          </AppText>
          <AppText variant="small" tone="muted">
            Breakfast
          </AppText>
        </Pressable>

        <View style={[styles.statDivider, { backgroundColor: palette.border }]} />

        <Pressable
          style={styles.statItem}
          onPress={() => setMealFilter(mealFilter === 'lunch' ? 'all' : 'lunch')}
        >
          <AppText
            variant="title"
            style={{ color: mealFilter === 'lunch' ? palette.primary : palette.text }}
          >
            {counts.lunch}
          </AppText>
          <AppText variant="small" tone="muted">
            Lunch
          </AppText>
        </Pressable>

        <View style={[styles.statDivider, { backgroundColor: palette.border }]} />

        <Pressable
          style={styles.statItem}
          onPress={() => setMealFilter(mealFilter === 'dinner' ? 'all' : 'dinner')}
        >
          <AppText
            variant="title"
            style={{ color: mealFilter === 'dinner' ? palette.primary : palette.text }}
          >
            {counts.dinner}
          </AppText>
          <AppText variant="small" tone="muted">
            Dinner
          </AppText>
        </Pressable>
      </View>

      {/* Ratings Heading + Average */}
      <View style={styles.sectionHeader}>
        <AppText variant="subtitle">Ratings & Comments</AppText>
        {activeAvg ? (
          <View
            style={[
              styles.avgPill,
              { backgroundColor: palette.warningBg, borderColor: palette.warning },
            ]}
          >
            <StarIcon size={12} color={palette.warning} filled />
            <AppText variant="small" style={{ color: palette.warning, fontWeight: '700' }}>
              {activeAvg} ({filteredRatings.length})
            </AppText>
          </View>
        ) : null}
      </View>

      {/* Meal Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {MEAL_FILTERS.map((chip) => {
          const active = mealFilter === chip.value;
          return (
            <Pressable
              key={chip.value}
              onPress={() => {
                if (!active) {
                  haptics.selection();
                  setMealFilter(chip.value);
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
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      {/* Header matching Warden Dashboard */}
      <View style={styles.header}>
        <View style={styles.welcome}>
          <AppText variant="overline" style={{ color: palette.primary }}>
            Welcome
          </AppText>
          <AppText variant="display" numberOfLines={1} style={styles.adminName}>
            {admin?.fullName ?? 'Mess Admin'}
          </AppText>
        </View>

        <Pressable
          onPress={() => AdminNavigator.openProfile(componentId)}
          accessibilityRole="button"
          accessibilityLabel="Open mess admin profile"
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

      {overviewQuery.isLoading ? (
        <View style={styles.loadingWrap}>
          {renderHeader()}
          <CardListSkeleton count={3} />
        </View>
      ) : overviewQuery.isError ? (
        <View style={styles.flex}>
          <View style={styles.errorHeaderPad}>{renderHeader()}</View>
          <EmptyState
            title="Could not load mess data"
            description={getUserFriendlyError(overviewQuery.error)}
            actionLabel="Retry"
            onAction={() => overviewQuery.refetch()}
          />
        </View>
      ) : (
        <PullToRefresh
          refreshing={manualRefreshing}
          onRefresh={() => {
            handleManualRefresh();
          }}
        >
          {(scrollProps) => (
            <FlatList
              data={filteredRatings}
              keyExtractor={(item) => item.id}
              ListHeaderComponent={renderHeader}
              renderItem={renderRatingItem}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              {...scrollProps}
              ListEmptyComponent={
                <EmptyState
                  icon={<MessIcon size={32} color={palette.textMuted} />}
                  title={
                    mealFilter === 'all'
                      ? 'No ratings yet for this day'
                      : `No ${mealFilter} ratings yet`
                  }
                  description="Student ratings, comments, and meal photos will appear here as soon as they are posted."
                />
              }
            />
          )}
        </PullToRefresh>
      )}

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  loadingWrap: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  errorHeaderPad: {
    paddingHorizontal: SPACING.lg,
  },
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
    opacity: 0.85,
  },
  qrBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  qrIconWrap: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrBannerText: {
    flex: 1,
    gap: 2,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  dateArrow: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowRight: {
    paddingLeft: 1,
  },
  disabledArrow: {
    opacity: 0.35,
  },
  dateCenter: {
    alignItems: 'center',
    gap: 1,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.xl,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 2,
  },
  avgPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 3,
  },
  filterScroll: {
    flexGrow: 0,
    marginBottom: SPACING.md,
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
  listContent: {
    paddingBottom: SPACING.xxxl,
  },
  headerPad: {
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128, 128, 128, 0.25)',
  },
  ratingCard: {
    marginBottom: SPACING.md,
  },
  ratingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  studentAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentMeta: {
    flex: 1,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: SPACING.sm + 2,
  },
  ratingNum: {
    marginLeft: SPACING.xs + 2,
  },
  comment: {
    marginTop: SPACING.sm,
  },
  noComment: {
    marginTop: SPACING.xs + 2,
    fontStyle: 'italic',
  },
  ratingImage: {
    width: '100%',
    height: 190,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginTop: SPACING.sm + 2,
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
});
