import { Formik } from 'formik';
import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../components/common/AppButton';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { ImageIcon, TrashIcon } from '../../components/common/Icons';
import { FormInput } from '../../components/forms/FormInput';
import { SubjectPicker } from '../../components/forms/SubjectPicker';
import { useCreateConcern } from '../../hooks/mutations/useConcernMutations';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { ConcernSubject, PickedImageFile } from '../../types/models';
import type { CreateConcernProps } from '../../types/navigation';
import { showAlert } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { haptics } from '../../utils/haptics';
import { createConcernSchema } from '../../validation/schemas';

interface Props extends CreateConcernProps {
  componentId: string;
}

export function CreateConcernScreen({ componentId, onCreated }: Props) {
  const { palette } = useTheme();
  const createMutation = useCreateConcern();
  const [image, setImage] = useState<PickedImageFile | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const pickImage = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      });

      if (result.didCancel) return;
      if (result.errorMessage) {
        showAlert('Image Error', result.errorMessage, 'danger');
        return;
      }

      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      setImage({
        uri: asset.uri,
        name: asset.fileName ?? `concern_${Date.now()}.jpg`,
        type: asset.type ?? 'image/jpeg',
      });
    } catch {
      showAlert('Image Error', 'Unable to open photo library.', 'danger');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="New Concern"
        subtitle="Submit an issue to the hostel committee"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Formik<{
            subject: ConcernSubject | '';
            complaint: string;
            isAnonymous: boolean;
          }>
            initialValues={{ subject: '', complaint: '', isAnonymous: false }}
            validationSchema={createConcernSchema}
            onSubmit={async (values) => {
              if (!values.subject) return;
              setSubmitError(null);
              try {
                await createMutation.mutateAsync({
                  subject: values.subject,
                  complaint: values.complaint,
                  image,
                  isAnonymous:
                    values.subject === 'antiragging' ? values.isAnonymous : false,
                });
                haptics.success();
                onCreated?.();
                await StudentNavigator.pop(componentId);
              } catch (err) {
                haptics.error();
                setSubmitError(getUserFriendlyError(err, 'Failed to submit concern.'));
              }
            }}
          >
            {({
              values,
              errors,
              touched,
              handleChange,
              handleBlur,
              handleSubmit,
              setFieldValue,
            }) => (
              <View>
                <SubjectPicker
                  value={values.subject}
                  onSelect={(next) => {
                    setFieldValue('subject', next);
                    if (next !== 'antiragging' && values.isAnonymous) {
                      setFieldValue('isAnonymous', false);
                    }
                  }}
                  error={errors.subject}
                  touched={touched.subject}
                />

                {values.subject === 'antiragging' ? (
                  <View
                    style={[
                      styles.anonCard,
                      {
                        backgroundColor: palette.surface,
                        borderColor: values.isAnonymous ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <View style={styles.anonText}>
                      <AppText variant="bodySemiBold">Keep my identity anonymous</AppText>
                      <AppText variant="small" tone="muted" style={styles.anonDesc}>
                        Your name, registration number, and room number will be hidden from reviewers and wardens.
                      </AppText>
                    </View>
                    <Switch
                      value={values.isAnonymous}
                      onValueChange={(next) => {
                        setFieldValue('isAnonymous', next);
                      }}
                      trackColor={{ false: palette.border, true: palette.primary }}
                      thumbColor="#FFFFFF"
                      ios_backgroundColor={palette.border}
                      accessibilityLabel="Keep identity anonymous"
                    />
                  </View>
                ) : null}

                <FormInput
                  label="Description"
                  placeholder="Describe the issue clearly (location, room number, details)..."
                  value={values.complaint}
                  onChangeText={handleChange('complaint')}
                  onBlur={handleBlur('complaint')}
                  error={errors.complaint}
                  touched={touched.complaint}
                  multiline
                />

                <AppText variant="captionMedium" tone="secondary" style={styles.attachLabel}>
                  Attachment (Optional)
                </AppText>

                {image ? (
                  <View
                    style={[
                      styles.previewBox,
                      { borderColor: palette.border, backgroundColor: palette.card },
                    ]}
                  >
                    <Image source={{ uri: image.uri }} style={styles.previewImage} resizeMode="cover" />
                    <View style={styles.previewFooter}>
                      <AppText variant="small" tone="muted" numberOfLines={1} style={styles.fileName}>
                        {image.name}
                      </AppText>
                      <Pressable
                        onPress={() => setImage(null)}
                        style={styles.removeBtn}
                        hitSlop={8}
                      >
                        <TrashIcon size={16} color={palette.error} />
                        <AppText variant="small" tone="error">
                          Remove
                        </AppText>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <Pressable
                    onPress={pickImage}
                    style={[
                      styles.pickerBox,
                      { borderColor: palette.border, backgroundColor: palette.surface },
                    ]}
                  >
                    <ImageIcon size={24} color={palette.textSecondary} />
                    <AppText variant="captionMedium" tone="secondary">
                      Attach a photo
                    </AppText>
                    <AppText variant="small" tone="muted">
                      Supports JPG, PNG from your gallery
                    </AppText>
                  </Pressable>
                )}

                {submitError ? (
                  <View
                    style={[
                      styles.errorBanner,
                      { backgroundColor: palette.errorBg, borderColor: palette.error },
                    ]}
                  >
                    <AppText variant="caption" tone="error">
                      {submitError}
                    </AppText>
                  </View>
                ) : null}

                <AppButton
                  label="Submit Concern"
                  onPress={() => handleSubmit()}
                  loading={createMutation.isPending}
                  enableHaptic={false}
                  style={styles.submitBtn}
                />
              </View>
            )}
          </Formik>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  attachLabel: {
    marginBottom: SPACING.xs + 2,
  },
  pickerBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: SPACING.lg,
  },
  previewBox: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
  },
  previewImage: {
    width: '100%',
    height: 200,
  },
  previewFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
  },
  fileName: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  submitBtn: {
    marginTop: SPACING.sm,
  },
  anonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  anonText: {
    flex: 1,
  },
  anonDesc: {
    marginTop: 3,
  },
});
