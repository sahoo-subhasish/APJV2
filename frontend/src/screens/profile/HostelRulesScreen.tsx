import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppCard } from '../../components/common/AppCard';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { HOSTEL_RULES_PLACEHOLDER } from '../../config/constants';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';

interface Props {
  componentId: string;
}

export function HostelRulesScreen({ componentId }: Props) {
  const { palette } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Hostel Rules"
        subtitle="APJ Hall of Residency"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.banner,
            { backgroundColor: palette.warningBg, borderColor: palette.warning },
          ]}
        >
          <AppText variant="caption" tone="warning">
            Placeholder rules are currently displayed. Official rules will be updated here once finalized by the hostel administration.
          </AppText>
        </View>

        {HOSTEL_RULES_PLACEHOLDER.map((section, idx) => (
          <AppCard key={section.id} style={styles.card}>
            <AppText variant="subtitle" style={styles.sectionTitle}>
              {idx + 1}. {section.title}
            </AppText>
            {section.points.map((point, pIdx) => (
              <AppText key={pIdx} variant="caption" tone="secondary" style={styles.point}>
                • {point}
              </AppText>
            ))}
          </AppCard>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  banner: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  card: {
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    marginBottom: SPACING.sm,
  },
  point: {
    marginBottom: SPACING.xs + 2,
    lineHeight: 20,
  },
});
