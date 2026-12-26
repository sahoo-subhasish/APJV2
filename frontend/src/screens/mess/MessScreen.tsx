import { Formik } from 'formik';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { MealHistoryCard } from '../../components/cards/MealHistoryCard';
import { MessMenuCard } from '../../components/cards/MessMenuCard';
import { AppButton } from '../../components/common/AppButton';
import { AppModal } from '../../components/common/AppModal';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { MessIcon, StarIcon } from '../../components/common/Icons';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { FormInput } from '../../components/forms/FormInput';
import { MessSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { DAYS_OF_WEEK, MESS_DAILY_RATE } from '../../config/constants';
import {
  useDeleteMealRating,
  useRateMeal,
} from '../../hooks/mutations/useMealMutations';
import { useMessMenu, useStudentMeals } from '../../hooks/queries/useMealQueries';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { DayOfWeek, MealEntry, MealType } from '../../types/models';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import {
  formatCurrencyINR,
  formatDate,
  formatMealTypeLabel,
} from '../../utils/formatters';
import { haptics } from '../../utils/haptics';
import { mealRatingSchema } from '../../validation/schemas';

interface RatingTarget {
  entry: MealEntry;
  type: MealType;
}

export function MessScreen() {
  const { palette } = useTheme();
  const mealsQuery = useStudentMeals();
  const menuQuery = useMessMenu();
  const rateMutation = useRateMeal();
  const deleteRatingMutation = useDeleteMealRating();

  const [selectedDay, setSelectedDay] = useState<DayOfWeek | null>(null);
  const [ratingTarget, setRatingTarget] = useState<RatingTarget | null>(null);

  const effectiveDay: DayOfWeek =
    selectedDay ?? menuQuery.data?.today ?? 'Monday';

  const selectedDayMenu = useMemo(
    () => menuQuery.data?.menu?.find((m) => m.day === effectiveDay) ?? null,
    [menuQuery.data?.menu, effectiveDay]
  );

  const isLoading = mealsQuery.isLoading && menuQuery.isLoading;
  const isRefreshing =
    (mealsQuery.isRefetching && !mealsQuery.isLoading) ||
    (menuQuery.isRefetching && !menuQuery.isLoading);

  const mealData = mealsQuery.data;
  const entries = mealData?.meals ?? [];
  const activeMeal = menuQuery.data?.activeMeal;

  const handleDeleteRating = (entry: MealEntry, type: MealType) => {
    if (!mealData?.mealId) return;
    showConfirm({
      title: 'Delete Rating',
      message: `Remove your ${type} rating for ${formatDate(entry.date)}?`,
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteRatingMutation.mutateAsync({
            mealId: mealData.mealId!,
            mealEntryId: entry._id,
            type,
          });
          haptics.success();
        } catch (err) {
          haptics.error();
          showAlert('Error', getUserFriendlyError(err), 'danger');
        }
      },
    });
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <MessSkeleton />
      </View>
    );
  }

  const renderHeader = () => (
    <View>
      <View style={styles.titleBar}>
        <AppText variant="display">Mess</AppText>
        {activeMeal ? (
          <Badge label={`${activeMeal.type.toUpperCase()} LIVE`} tone="success" />
        ) : null}
      </View>

      {/* Mess Bill Summary Card (real backend ₹113/day calculation) */}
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

      {/* Day-of-Week Selector (Mon | Tue | Wed | Thu | Fri | Sat | Sun per Image 3 #5) */}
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

      {/* Selected Day Menu Card — matches Home screen stacked design */}
      <View style={styles.menuCard}>
        <MessMenuCard
          menu={selectedDayMenu}
          activeMeal={effectiveDay === menuQuery.data?.today ? activeMeal : null}
          title={`${effectiveDay}'s Menu`}
          badgeLabel={effectiveDay === menuQuery.data?.today ? 'Today' : undefined}
        />
      </View>

      <AppText variant="subtitle" style={styles.historyTitle}>
        Meal History & Ratings
      </AppText>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <PullToRefresh
        refreshing={isRefreshing}
        onRefresh={() => {
          mealsQuery.refetch();
          menuQuery.refetch();
        }}
      >
        {(scrollProps) => (
          <FlatList
            data={entries}
            keyExtractor={(item) => item._id}
            ListHeaderComponent={renderHeader}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            {...scrollProps}
            renderItem={({ item }) => (
              <MealHistoryCard
                entry={item}
                onRate={(entry, type) => setRatingTarget({ entry, type })}
                onDeleteRating={handleDeleteRating}
              />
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
                  description="Scan the active QR code in the dining hall during meal timings to log your meals and leave ratings."
                />
              )
            }
          />
        )}
      </PullToRefresh>

      {/* Meal Rating Modal */}
      {ratingTarget ? (
        <AppModal
          visible
          title={`Rate ${formatMealTypeLabel(ratingTarget.type)}`}
          onClose={() => setRatingTarget(null)}
        >
          <Formik
            initialValues={{
              rating: ratingTarget.entry[ratingTarget.type].rating ?? 0,
              comment: ratingTarget.entry[ratingTarget.type].comment ?? '',
            }}
            validationSchema={mealRatingSchema}
            onSubmit={async (values) => {
              if (!mealData?.mealId) return;
              try {
                await rateMutation.mutateAsync({
                  mealId: mealData.mealId,
                  mealEntryId: ratingTarget.entry._id,
                  type: ratingTarget.type,
                  rating: values.rating,
                  comment: values.comment,
                });
                setRatingTarget(null);
                haptics.success();
              } catch (err) {
                haptics.error();
                showAlert('Rating Failed', getUserFriendlyError(err), 'danger');
              }
            }}
          >
            {({
              values,
              errors,
              touched,
              setFieldValue,
              handleChange,
              handleBlur,
              handleSubmit,
            }) => (
              <View>
                <AppText variant="caption" tone="muted" style={styles.modalDate}>
                  {formatDate(ratingTarget.entry.date)}
                </AppText>

                <View style={styles.starPicker}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      onPress={() => {
                        haptics.selection();
                        setFieldValue('rating', star);
                      }}
                      hitSlop={6}
                    >
                      <StarIcon
                        size={32}
                        color={star <= values.rating ? palette.warning : palette.border}
                        filled={star <= values.rating}
                      />
                    </Pressable>
                  ))}
                </View>

                {touched.rating && errors.rating ? (
                  <AppText variant="small" tone="error" style={styles.ratingErr}>
                    {errors.rating}
                  </AppText>
                ) : null}

                <FormInput
                  label="Comment (Optional)"
                  placeholder="Share feedback on taste, quality, or hygiene..."
                  value={values.comment}
                  onChangeText={handleChange('comment')}
                  onBlur={handleBlur('comment')}
                  error={errors.comment}
                  touched={touched.comment}
                  multiline
                />

                <AppButton
                  label="Save Rating"
                  loading={rateMutation.isPending}
                  onPress={() => handleSubmit()}
                />
              </View>
            )}
          </Formik>
        </AppModal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xxxl + 16,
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
  dayStrip: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 3,
    marginBottom: SPACING.lg,
  },
  dayBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  menuCard: {
    marginBottom: SPACING.xl,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  menuRow: {
    paddingVertical: SPACING.sm + 2,
  },
  menuSlotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuItems: {
    marginTop: 4,
  },
  historyTitle: {
    marginBottom: SPACING.md,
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
});
