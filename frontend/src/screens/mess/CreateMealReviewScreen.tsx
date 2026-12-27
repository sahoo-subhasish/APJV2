import { Formik } from 'formik';
import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../components/common/AppButton';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { ImageIcon, StarIcon, TrashIcon } from '../../components/common/Icons';
import { FormInput } from '../../components/forms/FormInput';
import { useRateMeal } from '../../hooks/mutations/useMealMutations';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { PickedImageFile } from '../../types/models';
import type { CreateMealReviewProps } from '../../types/navigation';
import { showAlert } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { formatDate, formatMealTypeLabel } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';
import { mealRatingSchema } from '../../validation/schemas';

interface Props extends CreateMealReviewProps {
  componentId: string;
}

const RATING_LABELS: ReadonlyArray<string> = [
  'Tap a star to rate',
  'Poor',
  'Fair',
  'Good',
  'Very Good',
  'Excellent',
];

export function CreateMealReviewScreen({
  componentId,
  mealId,
  mealEntryId,
  type,
  date,
  onSubmitted,
}: Props) {
  const { palette } = useTheme();
  const rateMutation = useRateMeal();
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
        name: asset.fileName ?? `meal_rating_${Date.now()}.jpg`,
        type: asset.type ?? 'image/jpeg',
      });
    } catch {
      showAlert('Image Error', 'Unable to open photo library.', 'danger');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title={`Rate ${formatMealTypeLabel(type)}`}
        subtitle={formatDate(date)}
        onBack={() => StudentNavigator.pop(componentId)}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Formik
          initialValues={{ rating: 0, comment: '' }}
          validationSchema={mealRatingSchema}
          onSubmit={async (values) => {
            setSubmitError(null);
            try {
              await rateMutation.mutateAsync({
                mealId,
                mealEntryId,
                type,
                rating: values.rating,
                comment: values.comment,
                image,
              });
              haptics.success();
              onSubmitted?.();
              await StudentNavigator.pop(componentId);
            } catch (err) {
              haptics.error();
              setSubmitError(getUserFriendlyError(err, 'Failed to post rating.'));
            }
          }}
        >
          {({
            values,
            errors,
            touched,
            setFieldValue,
            handleChange,
            handleBlur,
            handleSubmit,
          }) => (
            <View style={styles.flex}>
              <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Star Rating Section */}
                <View
                  style={[
                    styles.ratingCard,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <AppText variant="captionMedium" tone="secondary" style={styles.ratingLabel}>
                    {RATING_LABELS[values.rating] ?? RATING_LABELS[0]}
                  </AppText>
                  <View style={styles.starRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Pressable
                        key={star}
                        onPress={() => {
                          haptics.selection();
                          setFieldValue('rating', star);
                        }}
                        hitSlop={8}
                        style={({ pressed }) => [pressed && styles.starPressed]}
                        accessibilityRole="button"
                        accessibilityLabel={`Rate ${star} star${star === 1 ? '' : 's'}`}
                      >
                        <StarIcon
                          size={38}
                          color={star <= values.rating ? palette.warning : palette.border}
                          filled={star <= values.rating}
                        />
                      </Pressable>
                    ))}
                  </View>
                  {touched.rating && errors.rating ? (
                    <AppText variant="small" tone="error" style={styles.ratingErr}>
                      {errors.rating}
                    </AppText>
                  ) : null}
                </View>

                {/* Comment Input */}
                <FormInput
                  label="Comment (Optional)"
                  placeholder="Share honest feedback — visible to all students & the mess team..."
                  value={values.comment}
                  onChangeText={handleChange('comment')}
                  onBlur={handleBlur('comment')}
                  error={errors.comment}
                  touched={touched.comment}
                  multiline
                  maxLength={300}
                  style={styles.commentInput}
                />
                <AppText variant="small" tone="muted" style={styles.charCount}>
                  {values.comment.length}/300
                </AppText>

                {/* Optional Single Photo Attachment */}
                <AppText variant="captionMedium" tone="secondary" style={styles.attachLabel}>
                  Photo (Optional · Max 1)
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

                <AppText variant="small" tone="muted" style={styles.noEditNote}>
                  Ratings cannot be edited once posted. You can delete it and submit a new one.
                </AppText>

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
              </ScrollView>

              {/* Sticky Bottom Submit Bar */}
              <SafeAreaView
                edges={['bottom']}
                style={[
                  styles.footer,
                  { backgroundColor: palette.background, borderTopColor: palette.border },
                ]}
              >
                <AppButton
                  label="Post Rating"
                  loading={rateMutation.isPending}
                  onPress={() => handleSubmit()}
                  enableHaptic={false}
                />
              </SafeAreaView>
            </View>
          )}
        </Formik>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  ratingCard: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  ratingLabel: {
    marginBottom: SPACING.md,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  starPressed: {
    transform: [{ scale: 0.9 }],
  },
  ratingErr: {
    marginTop: SPACING.sm,
  },
  commentInput: {
    minHeight: 132,
  },
  charCount: {
    textAlign: 'right',
    marginTop: -SPACING.sm,
    marginBottom: SPACING.lg,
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
    marginBottom: SPACING.md,
  },
  previewBox: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  previewImage: {
    width: '100%',
    height: 210,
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
  noEditNote: {
    marginBottom: SPACING.md,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
});
