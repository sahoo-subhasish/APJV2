import { Formik } from 'formik';
import React, { useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConcernTimeline } from '../../components/cards/ConcernTimeline';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppHeader } from '../../components/common/AppHeader';
import { AppModal } from '../../components/common/AppModal';
import { AppText } from '../../components/common/AppText';
import { ConcernStatusBadge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { FormInput } from '../../components/forms/FormInput';
import { DetailSkeleton } from '../../components/skeletons/ScreenSkeletons';
import {
  useDeleteConcern,
  useEditConcern,
  useForwardConcern,
  useUpdateConcernImage,
  useUpdateConcernStatusStudent,
} from '../../hooks/mutations/useConcernMutations';
import { useAdminContacts } from '../../hooks/queries/useAdminContactQueries';
import { useConcernById } from '../../hooks/queries/useConcernQueries';
import { useAuthState } from '../../hooks/useAuthState';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { StudentSummary } from '../../types/models';
import type { ConcernDetailProps } from '../../types/navigation';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { formatDate, formatSubjectLabel } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';
import { editConcernSchema } from '../../validation/schemas';

interface Props extends ConcernDetailProps {
  componentId: string;
}

export function ConcernDetailScreen({
  componentId,
  concernId,
  initialConcern,
}: Props) {
  const { palette } = useTheme();
  const { student } = useAuthState();

  const detailQuery = useConcernById(concernId);
  const concern = detailQuery.data ?? initialConcern;

  const isGeneralSecretary = student?.role === 'general-secretary';
  const isCommitteeMember = student?.role === 'committee-member';
  const assignedSubjects = (student?.committeeSubjects ?? []).map((s) => s.toLowerCase());
  const isRespectiveCommittee = Boolean(
    concern &&
      (isGeneralSecretary ||
        (isCommitteeMember && assignedSubjects.includes(concern.subject.toLowerCase())))
  );
  const ownerId =
    concern && typeof concern.studentId === 'object'
      ? concern.studentId._id
      : concern?.studentId;
  const isOwner = Boolean(student?._id && ownerId && student._id === ownerId);
  const isPending = concern?.status === 'pending';

  const canEditOrDelete = isOwner && isPending;
  const canCommitteeAct = isRespectiveCommittee && isPending;

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [forwardModalOpen, setForwardModalOpen] = useState(false);

  const editMutation = useEditConcern();
  const imageMutation = useUpdateConcernImage();
  const deleteMutation = useDeleteConcern();
  const forwardMutation = useForwardConcern();
  const statusMutation = useUpdateConcernStatusStudent();
  const wardensQuery = useAdminContacts('warden', forwardModalOpen);

  const handleUpdateImage = async () => {
    if (!concern) return;
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      });
      if (result.didCancel) return;
      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      await imageMutation.mutateAsync({
        concernId: concern._id,
        image: {
          uri: asset.uri,
          name: asset.fileName ?? `concern_${Date.now()}.jpg`,
          type: asset.type ?? 'image/jpeg',
        },
      });
      haptics.success();
    } catch (err) {
      haptics.error();
      showAlert('Upload Failed', getUserFriendlyError(err), 'danger');
    }
  };

  const handleDelete = () => {
    if (!concern) return;
    showConfirm({
      title: 'Delete Concern',
      message: 'Are you sure you want to delete this pending concern?',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(concern._id);
          haptics.success();
          await StudentNavigator.pop(componentId);
        } catch (err) {
          haptics.error();
          showAlert('Delete Failed', getUserFriendlyError(err), 'danger');
        }
      },
    });
  };

  const handleCommitteeStatus = (status: 'resolved' | 'rejected') => {
    if (!concern) return;
    showConfirm({
      title: status === 'resolved' ? 'Resolve Concern' : 'Reject Concern',
      message: `Mark this concern as ${status}?`,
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

  const handleForward = async (wardenId: string, wardenName: string) => {
    if (!concern) return;
    try {
      await forwardMutation.mutateAsync({ concernId: concern._id, wardenId });
      setForwardModalOpen(false);
      haptics.success();
      showAlert('Forwarded', `Concern forwarded to ${wardenName}.`, 'success');
    } catch (err) {
      haptics.error();
      showAlert('Forward Failed', getUserFriendlyError(err), 'danger');
    }
  };

  const studentInfo =
    concern && typeof concern.studentId === 'object'
      ? (concern.studentId as StudentSummary)
      : null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Concern Details"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      {!concern && detailQuery.isLoading ? (
        <DetailSkeleton />
      ) : !concern ? (
        <EmptyState
          title="Concern not found"
          description={getUserFriendlyError(detailQuery.error)}
          actionLabel="Go Back"
          onAction={() => StudentNavigator.pop(componentId)}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Details Card */}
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
              <AppText variant="caption" tone="secondary" style={styles.studentMeta}>
                {concern.isAnonymous && !isOwner
                  ? 'Anonymous Student · Identity hidden'
                  : `${studentInfo.fullName} · ${studentInfo.regNumber} · Room ${studentInfo.roomNumber} (${studentInfo.bed})${concern.isAnonymous ? ' · Anonymous to reviewers' : ''}`}
              </AppText>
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

          {/* Vertical Lifecycle Timeline (Image 3 #4 wireframe) */}
          <AppCard style={styles.section}>
            <AppText variant="subtitle" style={styles.timelineTitle}>
              Status Timeline
            </AppText>
            <ConcernTimeline
              status={concern.status}
              wasForwarded={concern.wasForwarded}
              submittedDate={formatDate(concern.complaintDate || concern.createdAt)}
              updatedDate={formatDate(concern.updatedAt)}
            />
          </AppCard>

          {/* Owner Actions (pending only) */}
          {canEditOrDelete ? (
            <View style={styles.actionGroup}>
              <AppText variant="captionMedium" tone="muted" style={styles.groupLabel}>
                Manage Pending Concern
              </AppText>
              <View style={styles.buttonRow}>
                <AppButton
                  label="Edit Text"
                  variant="outline"
                  compact
                  onPress={() => setEditModalOpen(true)}
                  style={styles.flexBtn}
                />
                <AppButton
                  label={concern.image ? 'Update Image' : 'Add Image'}
                  variant="outline"
                  compact
                  loading={imageMutation.isPending}
                  onPress={handleUpdateImage}
                  style={styles.flexBtn}
                />
              </View>
              <AppButton
                label="Delete Concern"
                variant="destructive"
                compact
                loading={deleteMutation.isPending}
                onPress={handleDelete}
                style={styles.mtSm}
              />
            </View>
          ) : null}

          {/* Committee Member Actions (pending only) */}
          {canCommitteeAct ? (
            <View style={styles.actionGroup}>
              <AppText variant="captionMedium" tone="muted" style={styles.groupLabel}>
                Committee Actions
              </AppText>
              <View style={styles.buttonRow}>
                <AppButton
                  label="Resolve"
                  variant="success"
                  compact
                  loading={statusMutation.isPending}
                  onPress={() => handleCommitteeStatus('resolved')}
                  style={styles.flexBtn}
                />
                <AppButton
                  label="Reject"
                  variant="destructive"
                  compact
                  loading={statusMutation.isPending}
                  onPress={() => handleCommitteeStatus('rejected')}
                  style={styles.flexBtn}
                />
                <AppButton
                  label="Forward"
                  compact
                  loading={forwardMutation.isPending}
                  onPress={() => setForwardModalOpen(true)}
                  style={styles.flexBtn}
                />
              </View>
            </View>
          ) : null}
        </ScrollView>
      )}

      {/* Edit Pending Concern Modal */}
      {concern ? (
        <AppModal
          visible={editModalOpen}
          title="Edit Concern"
          onClose={() => setEditModalOpen(false)}
        >
          <Formik
            initialValues={{ newConcern: concern.complaint }}
            validationSchema={editConcernSchema}
            onSubmit={async (values) => {
              try {
                await editMutation.mutateAsync({
                  concernId: concern._id,
                  newConcern: values.newConcern,
                });
                setEditModalOpen(false);
                haptics.success();
              } catch (err) {
                haptics.error();
                showAlert('Update Failed', getUserFriendlyError(err), 'danger');
              }
            }}
          >
            {({ values, errors, touched, handleChange, handleBlur, handleSubmit }) => (
              <View>
                <FormInput
                  label="Updated Description"
                  value={values.newConcern}
                  onChangeText={handleChange('newConcern')}
                  onBlur={handleBlur('newConcern')}
                  error={errors.newConcern}
                  touched={touched.newConcern}
                  multiline
                />
                <AppButton
                  label="Save Changes"
                  loading={editMutation.isPending}
                  onPress={() => handleSubmit()}
                />
              </View>
            )}
          </Formik>
        </AppModal>
      ) : null}

      {/* Select Warden Modal for Forwarding */}
      <AppModal
        visible={forwardModalOpen}
        title="Forward to Warden"
        onClose={() => setForwardModalOpen(false)}
      >
        {wardensQuery.isLoading ? (
          <AppText variant="caption" tone="muted">
            Loading wardens...
          </AppText>
        ) : wardensQuery.isError ? (
          <EmptyState
            title="Could not load wardens"
            description={getUserFriendlyError(wardensQuery.error)}
            actionLabel="Retry"
            onAction={() => wardensQuery.refetch()}
          />
        ) : (
          <FlatList
            data={wardensQuery.data ?? []}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleForward(item._id, item.fullName)}
                style={[
                  styles.wardenRow,
                  { borderColor: palette.border, backgroundColor: palette.surface },
                ]}
              >
                <View>
                  <AppText variant="bodySemiBold">{item.fullName}</AppText>
                  <AppText variant="small" tone="muted">
                    {item.role || 'warden'} · {item.contactNumber}
                  </AppText>
                </View>
                <AppText variant="captionMedium">Forward</AppText>
              </Pressable>
            )}
            ListEmptyComponent={
              <AppText variant="caption" tone="muted">
                No wardens available right now.
              </AppText>
            }
          />
        )}
      </AppModal>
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
  studentMeta: {
    marginTop: SPACING.xs + 2,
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
  actionGroup: {
    marginTop: SPACING.xs,
    marginBottom: SPACING.lg,
  },
  groupLabel: {
    marginBottom: SPACING.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  flexBtn: {
    flex: 1,
    paddingHorizontal: SPACING.sm,
  },
  mtSm: {
    marginTop: SPACING.sm,
  },
  wardenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
});
