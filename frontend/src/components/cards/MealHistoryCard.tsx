import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { MealEntry, MealType } from '../../types/models';
import { formatDate, formatMealTypeLabel } from '../../utils/formatters';
import { AppText } from '../common/AppText';
import { ExpandableText } from '../common/ExpandableText';
import { ReplyBubbleIcon, StarIcon, TrashIcon } from '../common/Icons';

interface MealHistoryCardProps {
  entry: MealEntry;
  onDeleteRating: (entry: MealEntry, type: MealType) => void;
  onOpenThread?: (entry: MealEntry, type: MealType) => void;
  onPreviewImage?: (uri: string) => void;
}

const MEAL_SLOTS: ReadonlyArray<MealType> = ['breakfast', 'lunch', 'dinner'];

/**
 * Clean, minimal meal history section — flat hairline rows with zero nested box clutter.
 */
export function MealHistoryCard({
  entry,
  onDeleteRating,
  onOpenThread,
  onPreviewImage,
}: MealHistoryCardProps) {
  const { palette } = useTheme();
  const takenCount = MEAL_SLOTS.filter((t) => entry[t]?.taken).length;

  return (
    <View style={[styles.section, { borderBottomColor: palette.border }]}>
      <View style={styles.dateRow}>
        <AppText variant="bodySemiBold" style={styles.dateTitle}>
          {formatDate(entry.date)}
        </AppText>
        <AppText variant="small" tone="muted">
          {takenCount}/3 taken
        </AppText>
      </View>

      {MEAL_SLOTS.map((type, idx) => {
        const slot = entry[type];
        const hasRating = Boolean(slot.rating);
        const isLast = idx === MEAL_SLOTS.length - 1;

        return (
          <View
            key={type}
            style={[
              styles.slotRow,
              !isLast && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: palette.border,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: slot.taken ? palette.success : palette.border,
                },
              ]}
            />

            <View style={styles.slotBody}>
              <View style={styles.slotTop}>
                <View style={styles.slotLabelWrap}>
                  <AppText
                    variant="bodyMedium"
                    tone={slot.taken ? 'primary' : 'muted'}
                  >
                    {formatMealTypeLabel(type)}
                  </AppText>
                  <AppText
                    variant="small"
                    style={{
                      color: slot.taken ? palette.success : palette.textMuted,
                    }}
                  >
                    {slot.taken ? 'Taken' : 'Missed'}
                  </AppText>
                </View>
              </View>

              {slot.taken && hasRating ? (
                <View style={styles.reviewContent}>
                  <View style={styles.starsLine}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <StarIcon
                        key={star}
                        size={13}
                        color={star <= (slot.rating ?? 0) ? palette.warning : palette.border}
                        filled={star <= (slot.rating ?? 0)}
                      />
                    ))}
                    <AppText variant="small" tone="muted" style={styles.scoreText}>
                      {slot.rating}.0
                    </AppText>
                  </View>

                  {slot.comment ? (
                    <View style={styles.commentWrap}>
                      <ExpandableText text={slot.comment} numberOfLines={3} />
                    </View>
                  ) : null}

                  {slot.image ? (
                    <Pressable
                      onPress={() => onPreviewImage?.(slot.image!)}
                      accessibilityRole="imagebutton"
                      accessibilityLabel={`View ${type} rating photo`}
                    >
                      <Image
                        source={{ uri: slot.image }}
                        style={[styles.photo, { borderColor: palette.border }]}
                        resizeMode="cover"
                      />
                    </Pressable>
                  ) : null}

                  <View style={styles.actionsRow}>
                    {onOpenThread ? (
                      <Pressable
                        onPress={() => onOpenThread(entry, type)}
                        hitSlop={10}
                        style={styles.actionLink}
                      >
                        <ReplyBubbleIcon size={14} color={palette.textMuted} />
                        <AppText variant="small" tone="muted">
                          Replies
                        </AppText>
                      </Pressable>
                    ) : null}

                    <Pressable
                      onPress={() => onDeleteRating(entry, type)}
                      hitSlop={10}
                      accessibilityLabel={`Delete ${type} rating`}
                      style={styles.actionLink}
                    >
                      <TrashIcon size={14} color={palette.error} />
                      <AppText variant="small" tone="error">
                        Delete
                      </AppText>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs + 2,
  },
  dateTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: SPACING.sm + 4,
    gap: SPACING.md,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 7,
  },
  slotBody: {
    flex: 1,
  },
  slotTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slotLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  reviewContent: {
    marginTop: 6,
  },
  starsLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  scoreText: {
    marginLeft: 5,
  },
  commentWrap: {
    marginTop: 4,
  },
  photo: {
    width: 148,
    height: 102,
    borderRadius: RADIUS.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: SPACING.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    marginTop: SPACING.sm,
  },
  actionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
