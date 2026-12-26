import React, { useMemo } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConcernTimeline } from '../../components/cards/ConcernTimeline';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { ConcernStatusBadge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { DetailSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { useUpdateConcernStatusAdmin } from '../../hooks/mutations/useConcernMutations';
import { useAdminMe } from '../../hooks/queries/useAuthQueries';
import { useAdminConcerns } from '../../hooks/queries/useConcernQueries';
import { AdminNavigator } from '../../navigation/AdminNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { StudentSummary } from '../../types/models';
import type { AdminConcernDetailProps } from '../../types/navigation';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { formatDate, formatSubjectLabel } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface Props extends AdminConcernDetailProps {
  componentId: string;
}

export function AdminConcernDetailScreen({
  componentId,
  concernId,
  initialConcern,
}: Props) {
  const { palette } = useTheme();
  const adminMe = useAdminMe(true);
  const concernsQuery = useAdminConcerns();
  const statusMutation = useUpdateConcernStatusAdmin();

  const concern = useMemo(
    () => concernsQuery.data?.find((c) => c._id === concernId) ?? initialConcern,
    [concernsQuery.data, concernId, initialConcern]
  );

  const isWarden = adminMe.data?.role === 'warden';
  const canAct =
    Boolean(isWarden) &&
    concern &&
    concern.status !== 'resolved' &&
    concern.status !== 'rejected';

  const handleAction = (status: 'resolved' | 'rejected') => {
    if (!concern) return;
    showConfirm({
      title: status === 'resolved' ? 'Resolve Concern' : 'Reject Concern',
      message: `Are you sure you want to mark this concern as ${status}?`,
      confirmLabel: status === 'resolved' ? 'Resolve' : 'Reject',
      variant: status === 'rejected' ? 'danger' : 'success',
      onConfirm: async () => {
        try {
          await statusMutation.mutateAsync({ concernId: concern._id, status });
          haptics.success();
          showAlert(
            status === 'resolved' ? 'Concern Resolved' : 'Concern Rejected',
            `The student has been notified that this concern is ${status}.`,
            status === 'resolved' ? 'success' : 'danger'
          );
        } catch (err) {
          haptics.error();
          showAlert('Update Failed', getUserFriendlyError(err), 'danger');
        }
      },
    });
  };

  const studentInfo =
    concern && typeof concern.studentId === 'object'
      ? (concern.studentId as StudentSummary)
      : null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Concern Review"
        onBack={() => AdminNavigator.pop(componentId)}
      />

      {!concern && concernsQuery.isLoading ? (
        <DetailSkeleton />
      ) : !concern ? (
        <EmptyState
          title="Concern not found"
          actionLabel="Go Back"
          onAction={() => AdminNavigator.pop(componentId)}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppCard style={styles.section}>
            <View style={styles.titleRow}>
              <AppText variant="title" style={styles.title}>
                {formatSubjectLabel(concern.subject)}
              </AppText>
              <ConcernStatusBadge status={concern.status} />
            </View>

            <AppText variant="small" tone="muted" style={styles.date}>
              Submitted on {formatDate(concern.complaintDate || concern.createdAt)}
            </AppText>

            {studentInfo ? (
              <View
                style={[
                  styles.studentBox,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <AppText variant="captionMedium">
                  {concern.isAnonymous
                    ? 'Anonymous Student'
                    : `${studentInfo.fullName} (${studentInfo.regNumber})`}
                </AppText>
                <AppText variant="small" tone="muted">
                  {concern.isAnonymous
                    ? 'Identity hidden for anti-ragging privacy'
                    : `Room ${studentInfo.roomNumber} · Bed ${studentInfo.bed} · ${studentInfo.branch}${studentInfo.contactNumber ? ` · ${studentInfo.contactNumber}` : ''}`}
                </AppText>
                {concern.forwardedBy ? (
                  <AppText variant="small" tone="info" style={styles.forwarder}>
                    Forwarded by {concern.forwardedBy.fullName}
                  </AppText>
                ) : null}
              </View>
            ) : null}

            <AppText variant="body" style={styles.complaint}>
              {concern.complaint}
            </AppText>

            {concern.image ? (
              <Image
                source={{ uri: concern.image }}
                style={[styles.image, { borderColor: palette.border }]}
                resizeMode="cover"
              />
            ) : null}
          </AppCard>

          <AppCard style={styles.section}>
            <AppText variant="subtitle" style={styles.timelineTitle}>
              Status Timeline
            </AppText>
            <ConcernTimeline
              status={concern.status}
              wasForwarded={true}
              submittedDate={formatDate(concern.complaintDate || concern.createdAt)}
              updatedDate={formatDate(concern.updatedAt)}
            />
          </AppCard>

          {/* Resolve | Reject Buttons (Image 1 #3 wireframe) */}
          {canAct ? (
            <View style={styles.actionsRow}>
              <AppButton
                label="Resolve"
                variant="success"
                loading={statusMutation.isPending}
                onPress={() => handleAction('resolved')}
                style={styles.flexBtn}
              />
              <AppButton
                label="Reject"
                variant="destructive"
                loading={statusMutation.isPending}
                onPress={() => handleAction('rejected')}
                style={styles.flexBtn}
              />
            </View>
          ) : !isWarden && concern.status !== 'resolved' && concern.status !== 'rejected' ? (
            <AppText variant="caption" tone="muted" style={styles.note}>
              Only accounts with the warden role can resolve or reject concerns.
            </AppText>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    flex: 1,
  },
  date: {
    marginTop: 4,
  },
  studentBox: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
    gap: 2,
  },
  forwarder: {
    marginTop: 4,
  },
  complaint: {
    marginTop: SPACING.md,
  },
  image: {
    width: '100%',
    height: 220,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginTop: SPACING.md,
  },
  timelineTitle: {
    marginBottom: SPACING.md,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  flexBtn: {
    flex: 1,
  },
  note: {
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
});
