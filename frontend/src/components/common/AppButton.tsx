import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { haptics } from '../../utils/haptics';
import { AppText } from './AppText';

type ButtonVariant = 'primary' | 'outline' | 'destructive' | 'ghost' | 'success';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  enableHaptic?: boolean;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  compact = false,
  icon,
  style,
  enableHaptic = true,
}: AppButtonProps) {
  const { palette } = useTheme();
  const isDisabled = disabled || loading;

  const containerColors: Record<ButtonVariant, ViewStyle> = {
    primary: { backgroundColor: palette.primary, borderColor: palette.primary },
    outline: { backgroundColor: palette.card, borderColor: palette.borderStrong },
    destructive: { backgroundColor: palette.errorBg, borderColor: palette.error },
    success: { backgroundColor: palette.successBg, borderColor: palette.success },
    ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  };

  const textColor: Record<ButtonVariant, string> = {
    primary: palette.primaryText,
    outline: palette.text,
    destructive: palette.error,
    success: palette.success,
    ghost: palette.text,
  };

  const handlePress = () => {
    if (isDisabled) return;
    if (enableHaptic) haptics.light();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.base,
        compact ? styles.compact : styles.regular,
        containerColors[variant],
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor[variant]} />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <AppText
            variant={compact ? 'captionMedium' : 'bodySemiBold'}
            style={{ color: textColor[variant] }}
          >
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regular: {
    minHeight: 48,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
  },
  compact: {
    minHeight: 38,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: SPACING.sm,
  },
  disabled: {
    opacity: 0.48,
  },
  pressed: {
    opacity: 0.78,
  },
});
