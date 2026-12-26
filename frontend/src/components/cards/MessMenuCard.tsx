import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { ActiveMealInfo, MealType, MessMenuDay } from '../../types/models';
import { formatMealTypeLabel, formatTime24To12 } from '../../utils/formatters';
import { AppCard } from '../common/AppCard';
import { AppText } from '../common/AppText';
import { Badge } from '../common/Badge';

interface MessMenuCardProps {
  menu: MessMenuDay | null;
  activeMeal?: ActiveMealInfo | null;
  onPress?: () => void;
  title?: string;
  badgeLabel?: string;
}

const MEAL_ORDER: ReadonlyArray<MealType> = ['breakfast', 'lunch', 'dinner'];

function getDietTag(item: string): { label: string; kind: 'veg' | 'nonveg' | 'none' } {
  if (/\(non-veg\)/i.test(item)) {
    return { label: item.replace(/\s*\(non-veg\)/i, '').trim(), kind: 'nonveg' };
  }
  if (/\(veg\)/i.test(item)) {
    return { label: item.replace(/\s*\(veg\)/i, '').trim(), kind: 'veg' };
  }
  return { label: item, kind: 'none' };
}

export function MessMenuCard({
  menu,
  activeMeal,
  onPress,
  title = "Today's Menu",
  badgeLabel,
}: MessMenuCardProps) {
  const { palette } = useTheme();

  return (
    <AppCard padded={false} style={styles.card}>
      {/* Card Header */}
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <View style={styles.titleRow}>
          <AppText variant="subtitle">{title}</AppText>
          {badgeLabel ? (
            <View
              style={[
                styles.todayPill,
                { backgroundColor: palette.accentBg, borderColor: palette.accent },
              ]}
            >
              <AppText variant="small" style={[styles.todayPillText, { color: palette.accent }]}>
                {badgeLabel}
              </AppText>
            </View>
          ) : null}
        </View>

        {onPress ? (
          <Pressable onPress={onPress} hitSlop={8}>
            <AppText variant="captionMedium" style={{ color: palette.primary }}>
              Full Menu →
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {menu ? (
        <View>
          {MEAL_ORDER.map((type, idx) => {
            const slot = menu[type];
            const isLive = activeMeal?.type === type;
            const isLast = idx === MEAL_ORDER.length - 1;
            const accentColor = isLive
              ? palette.success
              : type === 'breakfast'
              ? palette.accent
              : type === 'lunch'
              ? palette.primary
              : palette.textMuted;

            return (
              <View
                key={type}
                style={[
                  styles.mealRow,
                  isLive && { backgroundColor: palette.successBg },
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: palette.border,
                  },
                ]}
              >
                {/* Thin vertical accent bar */}
                <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

                <View style={styles.mealContent}>
                  {/* Meal title + timing */}
                  <View style={styles.mealHeader}>
                    <View style={styles.mealTitleGroup}>
                      <AppText variant="bodySemiBold">
                        {formatMealTypeLabel(type)}
                      </AppText>
                      {isLive ? <Badge label="LIVE" tone="success" /> : null}
                    </View>
                    {slot?.startTime && slot?.endTime ? (
                      <AppText variant="small" tone="muted">
                        {formatTime24To12(slot.startTime)} – {formatTime24To12(slot.endTime)}
                      </AppText>
                    ) : null}
                  </View>

                  {/* Dish chips */}
                  <View style={styles.chipWrap}>
                    {slot?.items && slot.items.length > 0 ? (
                      slot.items.map((item, itemIdx) => {
                        const parsed = getDietTag(item);
                        const dotColor =
                          parsed.kind === 'nonveg'
                            ? palette.error
                            : parsed.kind === 'veg'
                            ? palette.success
                            : null;
                        return (
                          <View
                            key={`${type}-${itemIdx}`}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: isLive ? palette.card : palette.surface,
                                borderColor: palette.border,
                              },
                            ]}
                          >
                            {dotColor ? (
                              <View style={[styles.dietBox, { borderColor: dotColor }]}>
                                <View style={[styles.dietDot, { backgroundColor: dotColor }]} />
                              </View>
                            ) : null}
                            <AppText variant="small" style={styles.chipText}>
                              {parsed.label}
                            </AppText>
                          </View>
                        );
                      })
                    ) : (
                      <AppText variant="caption" tone="muted">
                        Not listed
                      </AppText>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.empty}>
          <AppText variant="caption" tone="muted">
            Today&apos;s mess menu is not available yet.
          </AppText>
        </View>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  todayPill: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  todayPillText: {
    fontWeight: '700',
  },
  mealRow: {
    flexDirection: 'row',
    paddingVertical: SPACING.md,
    paddingRight: SPACING.lg,
  },
  accentBar: {
    width: 3.5,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    marginRight: SPACING.md,
  },
  mealContent: {
    flex: 1,
    gap: SPACING.sm,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mealTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    gap: 5,
  },
  chipText: {
    fontWeight: '500',
  },
  dietBox: {
    width: 11,
    height: 11,
    borderRadius: 2,
    borderWidth: 1.1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  empty: {
    padding: SPACING.lg,
  },
});
