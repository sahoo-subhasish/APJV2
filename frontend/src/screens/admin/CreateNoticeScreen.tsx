import { Formik } from 'formik';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../components/common/AppButton';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { FormInput } from '../../components/forms/FormInput';
import { useCreateNotice } from '../../hooks/mutations/useNoticeMutations';
import { AdminNavigator } from '../../navigation/AdminNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { showAlert } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { haptics } from '../../utils/haptics';
import { createNoticeSchema } from '../../validation/schemas';

interface Props {
  componentId: string;
}

export function CreateNoticeScreen({ componentId }: Props) {
  const { palette } = useTheme();
  const createMutation = useCreateNotice();
  const [formError, setFormError] = useState<string | null>(null);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Create Notice"
        subtitle="Broadcast to all residents via push alert"
        onBack={() => AdminNavigator.pop(componentId)}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Formik
            initialValues={{ notice: '' }}
            validationSchema={createNoticeSchema}
            onSubmit={async (values) => {
              setFormError(null);
              try {
                await createMutation.mutateAsync(values.notice);
                haptics.success();
                showAlert(
                  'Notice Published',
                  'All residents have been notified.',
                  'success',
                  () => AdminNavigator.pop(componentId),
                  'Done'
                );
              } catch (err) {
                haptics.error();
                setFormError(getUserFriendlyError(err, 'Failed to publish notice.'));
              }
            }}
          >
            {({ values, errors, touched, handleChange, handleBlur, handleSubmit }) => (
              <View>
                <FormInput
                  label="Notice Message"
                  placeholder="Write the announcement clearly..."
                  value={values.notice}
                  onChangeText={handleChange('notice')}
                  onBlur={handleBlur('notice')}
                  error={errors.notice}
                  touched={touched.notice}
                  multiline
                  style={styles.noticeInput}
                />

                <AppText variant="small" tone="muted" style={styles.hint}>
                  Publishing automatically triggers a push notification to all registered student devices via the backend.
                </AppText>

                {formError ? (
                  <View
                    style={[
                      styles.errorBanner,
                      { backgroundColor: palette.errorBg, borderColor: palette.error },
                    ]}
                  >
                    <AppText variant="caption" tone="error">
                      {formError}
                    </AppText>
                  </View>
                ) : null}

                <AppButton
                  label="Publish Notice"
                  loading={createMutation.isPending}
                  onPress={() => handleSubmit()}
                  enableHaptic={false}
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
  noticeInput: {
    minHeight: 160,
  },
  hint: {
    marginBottom: SPACING.lg,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
});
