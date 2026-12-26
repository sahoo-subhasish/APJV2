import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import { SPACING } from '../../theme/tokens';
import type { ConcernStatus } from '../../types/models';
import { AppText } from '../common/AppText';

type StepKind = 'sent' | 'forwarded' | 'resolved' | 'rejected' | 'pending';

interface TimelineStep {
  key: string;
  title: string;
  description: string;
  kind: StepKind;
}

function StepIcon({ kind }: { kind: StepKind }) {
  if (kind === 'sent' || kind === 'resolved') {
    return (
      <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
        <Polyline
          points="20 6 9 17 4 12"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (kind === 'rejected') {
    return (
      <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
        <Line x1="6" y1="6" x2="18" y2="18" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
        <Line x1="18" y1="6" x2="6" y2="18" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
      </Svg>
    );
  }

  if (kind === 'forwarded') {
    return (
      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
        <Polyline
          points="6 17 11 12 6 7"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Polyline
          points="13 17 18 12 13 7"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  return null;
}

export function ConcernTimeline({
  status,
  wasForwarded = false,
  submittedDate,
  updatedDate,
}: {
  status: ConcernStatus;
  wasForwarded?: boolean;
  submittedDate?: string;
  updatedDate?: string;
}) {
  const { palette } = useTheme();
  const includeForwarded = status === 'forwarded' || wasForwarded;

  const steps: TimelineStep[] = [
    {
      key: 'sent',
      title: 'Sent',
      description: submittedDate
        ? `Concern sent on ${submittedDate}`
        : 'Concern sent to the hostel committee',
      kind: 'sent',
    },
    ...(includeForwarded
      ? [
          {
            key: 'forwarded',
            title: 'Forwarded',
            description:
              status === 'forwarded'
                ? 'Forwarded to the warden for action'
                : 'Forwarded to the warden',
            kind: 'forwarded' as StepKind,
          },
        ]
      : []),
    {
      key: 'final',
      title:
        status === 'resolved'
          ? 'Resolved'
          : status === 'rejected'
          ? 'Rejected'
          : 'Resolved / Rejected',
      description:
        status === 'resolved'
          ? `Concern has been resolved${updatedDate ? ` · ${updatedDate}` : ''}`
          : status === 'rejected'
          ? `Concern has been rejected${updatedDate ? ` · ${updatedDate}` : ''}`
          : 'Final decision pending',
      kind:
        status === 'resolved'
          ? 'resolved'
          : status === 'rejected'
          ? 'rejected'
          : 'pending',
    },
  ];

  const colorForKind = (kind: StepKind): string => {
    switch (kind) {
      case 'sent':
      case 'resolved':
        return palette.success;
      case 'rejected':
        return palette.error;
      case 'forwarded':
        return '#E07A1F';
      case 'pending':
        return palette.border;
    }
  };

  return (
    <View style={styles.container}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const dotColor = colorForKind(step.kind);
        const filled = step.kind !== 'pending';
        const lineColor =
          step.kind === 'forwarded'
            ? '#E07A1F'
            : step.kind === 'sent' && steps[index + 1]?.kind !== 'pending'
            ? palette.success
            : palette.border;

        return (
          <View key={step.key} style={styles.stepRow}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  {
                    borderColor: dotColor,
                    backgroundColor: filled ? dotColor : palette.card,
                  },
                ]}
              >
                <StepIcon kind={step.kind} />
              </View>
              {!isLast ? <View style={[styles.line, { backgroundColor: lineColor }]} /> : null}
            </View>
            <View style={[styles.content, !isLast && styles.contentSpacing]}>
              <AppText
                variant="bodySemiBold"
                style={{
                  color:
                    step.kind === 'pending'
                      ? palette.textMuted
                      : step.kind === 'rejected'
                      ? palette.error
                      : step.kind === 'forwarded'
                      ? '#E07A1F'
                      : palette.text,
                }}
              >
                {step.title}
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.desc}>
                {step.description}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: SPACING.xs,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  rail: {
    width: 30,
    alignItems: 'center',
  },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  line: {
    width: 2,
    flex: 1,
    minHeight: 32,
    marginVertical: 4,
  },
  content: {
    flex: 1,
    paddingLeft: SPACING.md,
    paddingTop: 2,
  },
  contentSpacing: {
    paddingBottom: SPACING.xl,
  },
  desc: {
    marginTop: 2,
  },
});
