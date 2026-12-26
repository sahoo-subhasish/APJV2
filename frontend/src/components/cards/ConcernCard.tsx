import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { Concern, ConcernStatus, ConcernSubject, StudentSummary } from '../../types/models';
import { formatRelativeDate, formatStatusLabel, formatSubjectLabel } from '../../utils/formatters';
import { AppText } from '../common/AppText';

interface ConcernCardProps {
  concern: Concern;
  onPress: () => void;
  showStudentInfo?: boolean;
}

const SUBJECT_INITIALS: Record<ConcernSubject, string> = {
  electricity: 'EL',
  mess: 'MS',
  antiragging: 'AR',
  plumbing: 'PL',
  hygiene: 'HY',
  sports: 'SP',
  cultural: 'CL',
  antidrug: 'AD',
};

function getSubjectInitials(subject: ConcernSubject | string): string {
  if (subject in SUBJECT_INITIALS) {
    return SUBJECT_INITIALS[subject as ConcernSubject];
  }
  return subject ? subject.slice(0, 2).toUpperCase() : 'GN';
}

export function ConcernCard({ concern, onPress, showStudentInfo = false }: ConcernCardProps) {
  const { palette } = useTheme();
  const student =
    typeof concern.studentId === 'object' && concern.studentId !== null
      ? (concern.studentId as StudentSummary)
      : null;

  const isPending = concern.status === 'pending';

  const statusColorMap: Record<ConcernStatus, string> = {
    pending: palette.warning,
    forwarded: palette.info,
    resolved: palette.success,
    rejected: palette.error,
  };
  const statusColor = statusColorMap[concern.status];

  const relativeTime = formatRelativeDate(concern.complaintDate || concern.createdAt);
  const metaExtra =
    showStudentInfo && student
      ? concern.isAnonymous
        ? 'Anonymous'
        : `${student.fullName} · ${student.roomNumber}${student.bed}`
      : concern.isAnonymous
      ? 'Anonymous'
      : concern.image
      ? 'Photo attached'
      : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: isPending ? palette.surface : palette.background,
          borderBottomColor: palette.border,
        },
        pressed && { opacity: 0.72 },
      ]}
    >
      <View style={styles.row}>
        {/* Circular subject-initials avatar */}
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: isPending ? palette.primary : palette.surfaceMuted,
              borderColor: isPending ? palette.primary : palette.border,
            },
          ]}
        >
          <AppText
            variant="captionMedium"
            style={{
              color: isPending ? palette.primaryText : palette.textSecondary,
              fontWeight: '700',
            }}
          >
            {getSubjectInitials(concern.subject)}
          </AppText>
        </View>

        {/* Text content */}
        <View style={styles.content}>
          <View style={styles.topRow}>
            <AppText
              variant={isPending ? 'bodySemiBold' : 'bodyMedium'}
              numberOfLines={1}
              style={styles.title}
            >
              {formatSubjectLabel(concern.subject)}
            </AppText>

            <View style={styles.statusInline}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <AppText variant="small" style={[styles.statusText, { color: statusColor }]}>
                {formatStatusLabel(concern.status)}
              </AppText>
            </View>
          </View>

          <AppText
            variant="caption"
            tone={isPending ? 'primary' : 'secondary'}
            numberOfLines={2}
            ellipsizeMode="tail"
            style={styles.preview}
          >
            {concern.complaint}
          </AppText>

          <AppText variant="small" tone="muted" numberOfLines={1} style={styles.time}>
            {metaExtra ? `${relativeTime} · ${metaExtra}` : relativeTime}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RADIUS.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 2,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    flex: 1,
  },
  statusInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontWeight: '600',
  },
  preview: {
    marginTop: 2,
    lineHeight: 19,
  },
  time: {
    marginTop: 4,
  },
});
