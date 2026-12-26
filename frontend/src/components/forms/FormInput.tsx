import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/tokens';
import { AppText } from '../common/AppText';
import { EyeIcon, EyeOffIcon } from '../common/Icons';

interface FormInputProps extends TextInputProps {
  label?: string;
  error?: string;
  touched?: boolean;
  isPassword?: boolean;
  containerStyle?: ViewStyle;
}

export function FormInput({
  label,
  error,
  touched,
  isPassword = false,
  containerStyle,
  multiline,
  style,
  ...rest
}: FormInputProps) {
  const { palette } = useTheme();
  const [hidden, setHidden] = useState(isPassword);
  const [focused, setFocused] = useState(false);

  const showError = Boolean(touched && error);
  const borderColor = showError
    ? palette.error
    : focused
    ? palette.borderStrong
    : palette.border;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <AppText variant="captionMedium" tone="secondary" style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.inputWrapper,
          {
            borderColor,
            backgroundColor: palette.card,
            minHeight: multiline ? 112 : 48,
            alignItems: multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        <TextInput
          placeholderTextColor={palette.textMuted}
          secureTextEntry={isPassword && hidden}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.input,
            TYPOGRAPHY.body,
            { color: palette.text },
            multiline && styles.multilineInput,
            style,
          ]}
          {...rest}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={styles.eyeButton}
          >
            {hidden ? (
              <EyeIcon size={20} color={palette.textMuted} />
            ) : (
              <EyeOffIcon size={20} color={palette.textMuted} />
            )}
          </Pressable>
        ) : null}
      </View>

      {showError ? (
        <AppText variant="small" tone="error" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.lg,
  },
  label: {
    marginBottom: SPACING.xs + 2,
  },
  inputWrapper: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md + 2,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.md - 2,
  },
  multilineInput: {
    minHeight: 96,
    paddingTop: SPACING.md,
  },
  eyeButton: {
    paddingLeft: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  error: {
    marginTop: SPACING.xs,
  },
});
