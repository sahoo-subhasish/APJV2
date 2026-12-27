import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { Student } from '../../types/models';
import { getInitials } from '../../utils/formatters';
import { AppText } from '../common/AppText';

interface StudentListCardProps {
  student: Student;
  onPress: () => void;
}

/**
 * NoticeCard-style student directory row (circular initials avatar, 2-line preview, subtle meta).
 */
export function StudentListCard({ student, onPress }: StudentListCardProps) {
  const { palette } = useTheme();
  const isSpecialRole =
    student.role === 'committee-member' || student.role === 'general-secretary';
  const roleLabel =
    student.role === 'general-secretary'
      ? 'Gen. Sec.'
      : student.role === 'committee-member'
      ? student.committeeSubjects?.length
        ? `Committee (${student.committeeSubjects.join(', ')})`
        : 'Committee'
      : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: palette.background,
          borderBottomColor: palette.border,
        },
        pressed && { opacity: 0.72 },
      ]}
    >
      <View style={styles.row}>
        {/* Circular Student Initials Avatar */}
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: isSpecialRole ? palette.primary : palette.surfaceMuted,
              borderColor: isSpecialRole ? palette.primary : palette.border,
            },
          ]}
        >
          <AppText
            variant="captionMedium"
            style={{
              color: isSpecialRole ? palette.primaryText : palette.textSecondary,
              fontWeight: '700',
            }}
          >
            {getInitials(student.fullName)}
          </AppText>
        </View>

        {/* Text Content matching NoticeCard hierarchy */}
        <View style={styles.content}>
          <AppText variant="bodySemiBold" numberOfLines={1}>
            {student.fullName}
          </AppText>

          <AppText
            variant="caption"
            tone="secondary"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={styles.preview}
          >
            Room {student.roomNumber} ({student.bed}) · {student.branch} · {student.regNumber}
          </AppText>

          <AppText variant="small" tone="muted" numberOfLines={1} style={styles.meta}>
            <AppText
              variant="small"
              style={{
                color: student.present ? palette.success : palette.textMuted,
                fontWeight: '600',
              }}
            >
              {student.present ? 'Present' : 'Absent'}
            </AppText>
            {roleLabel ? ` · ${roleLabel}` : ` · ${student.program}`}
            {student.contactNumber ? ` · ${student.contactNumber}` : ''}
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
    paddingHorizontal: SPACING.xs,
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
  preview: {
    marginTop: 2,
    lineHeight: 19,
  },
  meta: {
    marginTop: 4,
  },
});
