import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { MealEntry, MealType } from '../../types/models';
import { formatDate, formatMealTypeLabel } from '../../utils/formatters';
import { AppCard } from '../common/AppCard';
import { AppText } from '../common/AppText';
import { Badge } from '../common/Badge';
import { StarIcon, TrashIcon } from '../common/Icons';

interface MealHistoryCardProps {
  entry: MealEntry;
  onRate: (entry: MealEntry, type: MealType) => void;
  onDeleteRating: (entry: MealEntry, type: MealType) => void;
}

const MEAL_SLOTS: MealType[] = ['breakfast', 'lunch', 'dinner'];

export function MealHistoryCard({ entry, onRate, onDeleteRating }: MealHistoryCardProps) {
  const { palette } = useTheme();

  return (
    <AppCard style={styles.card}>
      <AppText variant="bodySemiBold" style={styles.dateTitle}>
        {formatDate(entry.date)}
      </AppText>

      {MEAL_SLOTS.map((type, index) => {
        const slot = entry[type];
        const isLast = index === MEAL_SLOTS.length - 1;
        return (
          <View
            key={type}
            style={[
              styles.row,
              !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
            ]}
          >
            <View style={styles.left}>
              <View style={styles.titleRow}>
                <AppText variant="bodyMedium">{formatMealTypeLabel(type)}</AppText>
                <Badge
                  label={slot.taken ? 'Taken' : 'Absent'}
                  tone={slot.taken ? 'success' : 'neutral'}
                />
              </View>

              {slot.taken && slot.rating ? (
                <View style={styles.ratingBlock}>
                  <View style={styles.stars}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <StarIcon
                        key={star}
                        size={14}
                        color={star <= (slot.rating ?? 0) ? palette.warning : palette.border}
                        filled={star <= (slot.rating ?? 0)}
                      />
                    ))}
                  </View>
                  {slot.comment ? (
                    <AppText variant="caption" tone="muted" style={styles.comment}>
                      {slot.comment}
                    </AppText>
                  ) : null}
                </View>
              ) : null}
            </View>

            {slot.taken ? (
              <View style={styles.actions}>
                <Pressable
                  onPress={() => onRate(entry, type)}
                  style={[styles.actionBtn, { borderColor: palette.border }]}
                >
                  <AppText variant="small" style={{ fontWeight: '600' }}>
                    {slot.rating ? 'Edit' : 'Rate'}
                  </AppText>
                </Pressable>
                {slot.rating ? (
                  <Pressable
                    onPress={() => onDeleteRating(entry, type)}
                    hitSlop={8}
                    accessibilityLabel={`Delete ${type} rating`}
                    style={[styles.iconBtn, { borderColor: palette.border }]}
                  >
                    <TrashIcon size={15} color={palette.error} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: SPACING.md,
  },
  dateTitle: {
    marginBottom: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 2,
  },
  left: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  ratingBlock: {
    marginTop: 6,
  },
  stars: {
    flexDirection: 'row',
    gap: 2,
  },
  comment: {
    marginTop: 3,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
