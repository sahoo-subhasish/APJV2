import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppCard } from '../../components/common/AppCard';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { PhoneIcon } from '../../components/common/Icons';
import { AdminNavigator } from '../../navigation/AdminNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { AdminStudentDetailProps } from '../../types/navigation';
import { formatDate, formatSubjectLabel, getInitials } from '../../utils/formatters';

interface Props extends AdminStudentDetailProps {
  componentId: string;
}

interface InfoRowProps {
  label: string;
  value: string;
  isLast?: boolean;
}

function InfoRow({ label, value, isLast = false }: InfoRowProps) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.infoRow,
        !isLast && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: palette.border,
        },
      ]}
    >
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="bodyMedium" style={styles.infoValue}>
        {value || '—'}
      </AppText>
    </View>
  );
}

export function AdminStudentDetailScreen({ componentId, student }: Props) {
  const { palette } = useTheme();

  const dial = (phone?: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => undefined);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Student Details"
        onBack={() => AdminNavigator.pop(componentId)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Identity Header */}
        <View style={[styles.profileHeader, { borderBottomColor: palette.border }]}>
          <View style={[styles.avatar, { backgroundColor: palette.primary }]}>
            <AppText variant="title" style={{ color: palette.primaryText }}>
              {getInitials(student.fullName)}
            </AppText>
          </View>
          <View style={styles.identity}>
            <AppText variant="title">{student.fullName}</AppText>
            <AppText variant="caption" tone="muted" style={styles.regLine}>
              Reg. No: {student.regNumber}
            </AppText>
            <View style={styles.badgeRow}>
              <Badge
                label={student.present ? 'Present' : 'Absent'}
                tone={student.present ? 'success' : 'neutral'}
              />
              {student.role === 'general-secretary' ? (
                <Badge label="General Secretary" tone="info" />
              ) : student.role === 'committee-member' ? (
                <Badge label="Committee Member" tone="info" />
              ) : null}
            </View>
          </View>
        </View>

        {/* Academic & Hostel Info */}
        <AppCard style={styles.section}>
          <AppText variant="subtitle" style={styles.sectionTitle}>
            Hostel & Academic Info
          </AppText>
          <InfoRow label="Room & Bed" value={`Room ${student.roomNumber} · Bed ${student.bed}`} />
          <InfoRow label="Program" value={student.program} />
          <InfoRow label="Branch" value={student.branch} />
          <InfoRow label="Academic Year" value={student.academicYear} />
          {student.birthdate ? (
            <InfoRow label="Birthdate" value={formatDate(student.birthdate)} isLast={!student.committeeSubjects?.length} />
          ) : (
            <InfoRow
              label="Role"
              value={
                student.role === 'general-secretary'
                  ? 'General Secretary'
                  : student.role === 'committee-member'
                  ? 'Committee Member'
                  : 'Resident'
              }
              isLast={!student.committeeSubjects?.length}
            />
          )}
          {student.committeeSubjects && student.committeeSubjects.length > 0 ? (
            <InfoRow
              label="Committee"
              value={student.committeeSubjects.map((s) => formatSubjectLabel(s)).join(', ')}
              isLast
            />
          ) : null}
        </AppCard>

        {/* Contact Numbers with one-tap Call */}
        <AppCard style={styles.section}>
          <AppText variant="subtitle" style={styles.sectionTitle}>
            Contacts
          </AppText>

          <Pressable
            onPress={() => dial(student.contactNumber)}
            disabled={!student.contactNumber}
            style={({ pressed }) => [
              styles.contactRow,
              { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
              pressed && { opacity: 0.72 },
            ]}
          >
            <View>
              <AppText variant="caption" tone="muted">
                Student Mobile
              </AppText>
              <AppText variant="bodySemiBold">{student.contactNumber || '—'}</AppText>
            </View>
            {student.contactNumber ? (
              <View style={[styles.callCircle, { backgroundColor: palette.surfaceMuted }]}>
                <PhoneIcon size={17} color={palette.primary} />
              </View>
            ) : null}
          </Pressable>

          <Pressable
            onPress={() => dial(student.parentNumber)}
            disabled={!student.parentNumber}
            style={({ pressed }) => [styles.contactRow, pressed && { opacity: 0.72 }]}
          >
            <View>
              <AppText variant="caption" tone="muted">
                Parent / Guardian Mobile
              </AppText>
              <AppText variant="bodySemiBold">{student.parentNumber || '—'}</AppText>
            </View>
            {student.parentNumber ? (
              <View style={[styles.callCircle, { backgroundColor: palette.surfaceMuted }]}>
                <PhoneIcon size={17} color={palette.primary} />
              </View>
            ) : null}
          </Pressable>
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: SPACING.xl,
    marginBottom: SPACING.xl,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.lg,
  },
  identity: {
    flex: 1,
  },
  regLine: {
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs + 2,
    marginTop: SPACING.sm,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    marginBottom: SPACING.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 4,
    gap: SPACING.md,
  },
  infoValue: {
    flex: 1,
    textAlign: 'right',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  callCircle: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
