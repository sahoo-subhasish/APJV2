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
import { useUpdatePassword } from '../../hooks/mutations/useAuthMutations';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { ChangePasswordProps } from '../../types/navigation';
import { showAlert } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { haptics } from '../../utils/haptics';
import { changePasswordSchema } from '../../validation/schemas';

interface Props extends ChangePasswordProps {
  componentId: string;
}

export function ChangePasswordScreen({ componentId, role }: Props) {
  const { palette } = useTheme();
  const updateMutation = useUpdatePassword(role);
  const [formError, setFormError] = useState<string | null>(null);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Change Password"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Formik
            initialValues={{ oldPassword: '', newPassword: '', confirmPassword: '' }}
            validationSchema={changePasswordSchema}
            onSubmit={async (values, { resetForm }) => {
              setFormError(null);
              try {
                await updateMutation.mutateAsync(values);
                haptics.success();
                resetForm();
                showAlert(
                  'Password Updated',
                  'Your password has been updated.',
                  'success',
                  () => StudentNavigator.pop(componentId),
                  'Done'
                );
              } catch (err) {
                haptics.error();
                setFormError(getUserFriendlyError(err, 'Failed to update password.'));
              }
            }}
          >
            {({ values, errors, touched, handleChange, handleBlur, handleSubmit }) => (
              <View>
                <FormInput
                  label="Current Password"
                  placeholder="Enter current password"
                  value={values.oldPassword}
                  onChangeText={handleChange('oldPassword')}
                  onBlur={handleBlur('oldPassword')}
                  error={errors.oldPassword}
                  touched={touched.oldPassword}
                  isPassword
                  autoCapitalize="none"
                />

                <FormInput
                  label="New Password"
                  placeholder="Enter new password"
                  value={values.newPassword}
                  onChangeText={handleChange('newPassword')}
                  onBlur={handleBlur('newPassword')}
                  error={errors.newPassword}
                  touched={touched.newPassword}
                  isPassword
                  autoCapitalize="none"
                />

                <FormInput
                  label="Confirm New Password"
                  placeholder="Re-enter new password"
                  value={values.confirmPassword}
                  onChangeText={handleChange('confirmPassword')}
                  onBlur={handleBlur('confirmPassword')}
                  error={errors.confirmPassword}
                  touched={touched.confirmPassword}
                  isPassword
                  autoCapitalize="none"
                />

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
                  label="Update Password"
                  loading={updateMutation.isPending}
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
  errorBanner: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
});
