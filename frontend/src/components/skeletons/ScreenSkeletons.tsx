import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { SkeletonBlock } from './SkeletonBlock';

export function HomeSkeleton() {
  const { palette } = useTheme();
  return (
    <View style={styles.wrap}>
      <SkeletonBlock width="42%" height={18} style={styles.mbSm} />
      <SkeletonBlock width="68%" height={28} style={styles.mbXl} />

      <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <SkeletonBlock width="40%" height={18} style={styles.mbMd} />
        <View style={styles.row}>
          <SkeletonBlock width="30%" height={78} />
          <SkeletonBlock width="30%" height={78} />
          <SkeletonBlock width="30%" height={78} />
        </View>
      </View>

      <SkeletonBlock width="32%" height={18} style={styles.mbMd} />
      {[0, 1].map((idx) => (
        <View key={idx} style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <SkeletonBlock width="52%" height={16} style={styles.mbSm} />
          <SkeletonBlock width="34%" height={12} style={styles.mbMd} />
          <SkeletonBlock width="100%" height={14} style={styles.mbSm} />
          <SkeletonBlock width="84%" height={14} />
        </View>
      ))}
    </View>
  );
}

export function CardListSkeleton({ count = 4 }: { count?: number }) {
  const { palette } = useTheme();
  return (
    <View style={styles.listWrap}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <View style={styles.rowBetween}>
            <SkeletonBlock width="46%" height={18} />
            <SkeletonBlock width={68} height={22} borderRadius={RADIUS.pill} />
          </View>
          <SkeletonBlock width="100%" height={14} style={styles.mtMd} />
          <SkeletonBlock width="78%" height={14} style={styles.mtSm} />
          <SkeletonBlock width="35%" height={12} style={styles.mtMd} />
        </View>
      ))}
    </View>
  );
}

export function MessSkeleton() {
  const { palette } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <SkeletonBlock width="35%" height={14} style={styles.mbSm} />
        <SkeletonBlock width="52%" height={34} style={styles.mbMd} />
        <SkeletonBlock width="68%" height={13} />
      </View>

      <SkeletonBlock width="100%" height={40} borderRadius={RADIUS.md} style={styles.mbLg} />

      <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <SkeletonBlock width="44%" height={18} style={styles.mbMd} />
        <SkeletonBlock width="90%" height={14} style={styles.mbSm} />
        <SkeletonBlock width="75%" height={14} style={styles.mbLg} />
        <SkeletonBlock width="44%" height={18} style={styles.mbMd} />
        <SkeletonBlock width="88%" height={14} style={styles.mbSm} />
      </View>
    </View>
  );
}

export function DetailSkeleton() {
  const { palette } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <SkeletonBlock width="50%" height={22} style={styles.mbMd} />
        <SkeletonBlock width="100%" height={14} style={styles.mbSm} />
        <SkeletonBlock width="92%" height={14} style={styles.mbSm} />
        <SkeletonBlock width="65%" height={14} />
      </View>
      <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }]}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.timelineItem}>
            <SkeletonBlock width={20} height={20} borderRadius={10} />
            <View style={styles.flex}>
              <SkeletonBlock width="40%" height={16} style={styles.mbSm} />
              <SkeletonBlock width="75%" height={12} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: SPACING.lg,
  },
  listWrap: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  card: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineItem: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  flex: { flex: 1 },
  mbSm: { marginBottom: SPACING.sm },
  mbMd: { marginBottom: SPACING.md },
  mbLg: { marginBottom: SPACING.lg },
  mbXl: { marginBottom: SPACING.xl },
  mtSm: { marginTop: SPACING.sm },
  mtMd: { marginTop: SPACING.md },
});
