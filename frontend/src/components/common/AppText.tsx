import React from 'react';
import { Text, type TextProps } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { TYPOGRAPHY } from '../../theme/tokens';

type TextVariant = keyof typeof TYPOGRAPHY;
type TextTone = 'primary' | 'secondary' | 'muted' | 'inverse' | 'error' | 'success' | 'warning' | 'info';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  children: React.ReactNode;
}

export function AppText({
  variant = 'body',
  tone = 'primary',
  style,
  children,
  ...rest
}: AppTextProps) {
  const { palette } = useTheme();

  const colorMap: Record<TextTone, string> = {
    primary: palette.text,
    secondary: palette.textSecondary,
    muted: palette.textMuted,
    inverse: palette.primaryText,
    error: palette.error,
    success: palette.success,
    warning: palette.warning,
    info: palette.info,
  };

  return (
    <Text style={[TYPOGRAPHY[variant], { color: colorMap[tone] }, style]} {...rest}>
      {children}
    </Text>
  );
}
