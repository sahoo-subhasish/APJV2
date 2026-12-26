import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { CheckCircleIcon } from '../../components/common/Icons';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { ThemeMode } from '../../types/models';
import { haptics } from '../../utils/haptics';

interface Props {
  componentId: string;
}

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemeMode;
  title: string;
  description: string;
}> = [
  {
    value: 'system',
    title: 'System Default',
    description: 'Automatically matches your device appearance setting.',
  },
  {
    value: 'light',
    title: 'Light Mode',
    description: 'High-contrast pure white surface with crisp black text.',
  },
  {
    value: 'dark',
    title: 'Dark Mode',
    description: 'High-contrast pure black surface designed for low light.',
  },
];

export function ThemeSettingsScreen({ componentId }: Props) {
  const { palette, mode, setMode } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Theme"
        subtitle="Choose your preferred appearance"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {THEME_OPTIONS.map((opt) => {
          const selected = mode === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => {
                haptics.selection();
                setMode(opt.value);
              }}
              style={[
                styles.option,
                {
                  backgroundColor: palette.card,
                  borderColor: selected ? palette.primary : palette.border,
                },
              ]}
            >
              <View style={styles.textWrap}>
                <AppText variant="bodySemiBold">{opt.title}</AppText>
                <AppText variant="caption" tone="muted" style={styles.desc}>
                  {opt.description}
                </AppText>
              </View>
              {selected ? (
                <CheckCircleIcon size={22} color={palette.primary} />
              ) : (
                <View style={[styles.circle, { borderColor: palette.border }]} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  textWrap: {
    flex: 1,
    marginRight: SPACING.md,
  },
  desc: {
    marginTop: 3,
  },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
  },
});
