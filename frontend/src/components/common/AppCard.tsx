import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';

interface AppCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  padded?: boolean;
}

export function AppCard({ children, style, onPress, padded = true }: AppCardProps) {
  const { palette } = useTheme();
  const cardStyle: ViewStyle = {
    backgroundColor: palette.card,
    borderColor: palette.border,
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          padded && styles.padded,
          cardStyle,
          pressed && styles.pressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[styles.card, padded && styles.padded, cardStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
  },
  padded: {
    padding: SPACING.lg,
  },
  pressed: {
    opacity: 0.82,
  },
});
