import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';
import { useBarcodeScannerOutput } from 'react-native-vision-camera-barcode-scanner';
import { AppButton } from '../../components/common/AppButton';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { CheckCircleIcon, QrScanIcon, XCircleIcon } from '../../components/common/Icons';
import { useScanMealQR } from '../../hooks/mutations/useMealMutations';
import { useMessMenu } from '../../hooks/queries/useMealQueries';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { MealScanPayload } from '../../types/models';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { formatDate, formatMealTypeLabel, formatTime24To12 } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

type ScanState =
  | { kind: 'scanning' }
  | { kind: 'validating' }
  | { kind: 'success'; payload: MealScanPayload }
  | { kind: 'error'; message: string };

interface QRScannerScreenProps {
  isFocused: boolean;
}

function buildRoundedMaskPath(
  w: number,
  h: number,
  x: number,
  y: number,
  size: number,
  r: number
): string {
  const outer = `M0 0 H${w} V${h} H0 Z`;
  const inner =
    `M${x + r} ${y}` +
    ` H${x + size - r}` +
    ` A${r} ${r} 0 0 1 ${x + size} ${y + r}` +
    ` V${y + size - r}` +
    ` A${r} ${r} 0 0 1 ${x + size - r} ${y + size}` +
    ` H${x + r}` +
    ` A${r} ${r} 0 0 1 ${x} ${y + size - r}` +
    ` V${y + r}` +
    ` A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
  return `${outer} ${inner}`;
}

function buildCornerBracketPaths(
  x: number,
  y: number,
  size: number,
  r: number,
  arm: number
): string[] {
  return [
    // Top-left
    `M${x} ${y + r + arm} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} H${x + r + arm}`,
    // Top-right
    `M${x + size - r - arm} ${y} H${x + size - r} A${r} ${r} 0 0 1 ${x + size} ${y + r} V${y + r + arm}`,
    // Bottom-right
    `M${x + size} ${y + size - r - arm} V${y + size - r} A${r} ${r} 0 0 1 ${x + size - r} ${y + size} H${x + size - r - arm}`,
    // Bottom-left
    `M${x + r + arm} ${y + size} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + size - r} V${y + size - r - arm}`,
  ];
}

export function QRScannerScreen({ isFocused }: QRScannerScreenProps) {
  const { palette } = useTheme();
  const { width, height } = useWindowDimensions();
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const scanMutation = useScanMealQR();
  const menuQuery = useMessMenu();

  const [scanState, setScanState] = useState<ScanState>({ kind: 'scanning' });
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [stageSize, setStageSize] = useState({ width, height: height * 0.78 });

  const lockRef = useRef(false);
  const lastScannedRef = useRef<{ token: string; at: number } | null>(null);

  const boxSize = Math.min(Math.round(stageSize.width * 0.72), 278);
  const cornerRadius = 24;
  const cornerArm = 26;
  const boxX = (stageSize.width - boxSize) / 2;
  const boxY = (stageSize.height - boxSize) / 2;

  const activeMeal = menuQuery.data?.activeMeal;
  const activeMealSlot =
    activeMeal && menuQuery.data?.todayMenu
      ? menuQuery.data.todayMenu[activeMeal.type]
      : null;

  useEffect(() => {
    if (!hasPermission && isFocused) {
      requestPermission()
        .then((granted) => {
          setPermissionDenied(!granted);
        })
        .catch(() => setPermissionDenied(true));
    }
  }, [hasPermission, isFocused, requestPermission]);

  const handleToken = useCallback(
    async (rawValue: string) => {
      const token = rawValue.trim();
      if (!token || lockRef.current) return;

      const now = Date.now();
      if (
        lastScannedRef.current &&
        lastScannedRef.current.token === token &&
        now - lastScannedRef.current.at < 4000
      ) {
        return;
      }

      lockRef.current = true;
      lastScannedRef.current = { token, at: now };
      setScanState({ kind: 'validating' });

      try {
        const result = await scanMutation.mutateAsync(token);
        haptics.success();
        setScanState({ kind: 'success', payload: result });
      } catch (err) {
        haptics.error();
        setScanState({
          kind: 'error',
          message: getUserFriendlyError(err, 'Invalid or expired QR code.'),
        });
      }
    },
    [scanMutation]
  );

  const scannerOutput = useBarcodeScannerOutput({
    barcodeFormats: ['qr-code'],
    onBarcodeScanned: (barcodes) => {
      if (!isFocused || scanState.kind !== 'scanning') return;
      const value = barcodes[0]?.rawValue ?? barcodes[0]?.displayValue;
      if (value) {
        handleToken(value);
      }
    },
    onError: () => {
      // Transient frame errors are safely ignored while scanning continues.
    },
  });

  const resetScanner = () => {
    lockRef.current = false;
    setScanState({ kind: 'scanning' });
  };

  if (!hasPermission) {
    return (
      <View style={[styles.fallbackContainer, { backgroundColor: palette.background }]}>
        <EmptyState
          icon={<QrScanIcon size={44} color={palette.primary} />}
          title="Camera permission required"
          description={
            permissionDenied
              ? 'Camera access was denied. Enable it in device settings to scan the mess QR code.'
              : 'Allow camera access to scan active meal QR codes in the dining hall.'
          }
          actionLabel={permissionDenied ? 'Open Settings' : 'Grant Permission'}
          onAction={() => {
            if (permissionDenied) {
              Linking.openSettings().catch(() => undefined);
            } else {
              requestPermission()
                .then((ok) => setPermissionDenied(!ok))
                .catch(() => setPermissionDenied(true));
            }
          }}
        />
      </View>
    );
  }

  if (!device) {
    return (
      <View style={[styles.fallbackContainer, { backgroundColor: palette.background }]}>
        <EmptyState
          icon={<QrScanIcon size={44} color={palette.primary} />}
          title="No camera detected"
          description="QR scanning requires a device with a back camera."
        />
      </View>
    );
  }

  const maskPath = buildRoundedMaskPath(
    stageSize.width,
    stageSize.height,
    boxX,
    boxY,
    boxSize,
    cornerRadius
  );
  const bracketPaths = buildCornerBracketPaths(
    boxX,
    boxY,
    boxSize,
    cornerRadius,
    cornerArm
  );

  return (
    <View
      style={styles.fullScreen}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        if (w > 0 && h > 0) {
          setStageSize({ width: w, height: h });
        }
      }}
    >
      {/* Full-bleed live camera feed */}
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={isFocused && scanState.kind === 'scanning'}
        outputs={[scannerOutput]}
      />

      {/* Smooth rounded-cutout dark mask + curved corner brackets */}
      <Svg
        pointerEvents="none"
        width={stageSize.width}
        height={stageSize.height}
        style={StyleSheet.absoluteFill}
      >
        <Path d={maskPath} fill="rgba(0, 0, 0, 0.56)" fillRule="evenodd" />
        {bracketPaths.map((d, idx) => (
          <Path
            key={idx}
            d={d}
            fill="none"
            stroke={palette.accent}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </Svg>

      {/* Top Floating Header */}
      <View style={styles.topOverlay}>
        <AppText variant="title" style={styles.heroTitle}>
          Scan Mess QR
        </AppText>

        {activeMeal ? (
          <View style={styles.statusPillLive}>
            <View style={styles.livePulseDot} />
            <AppText variant="small" style={styles.statusPillText}>
              {formatMealTypeLabel(activeMeal.type)} Live
              {activeMealSlot
                ? ` · ${formatTime24To12(activeMealSlot.startTime)} – ${formatTime24To12(
                    activeMealSlot.endTime
                  )}`
                : ''}
            </AppText>
          </View>
        ) : (
          <View style={styles.statusPillIdle}>
            <AppText variant="small" style={styles.statusPillText}>
              No meal window active right now
            </AppText>
          </View>
        )}
      </View>

      {/* Bottom Floating Hint */}
      <View style={styles.bottomOverlay}>
        <View style={styles.hintPill}>
          <AppText variant="caption" style={styles.hintText}>
            Align the dining hall QR inside the frame
          </AppText>
        </View>
      </View>

      {/* Result / Validating Overlay */}
      {scanState.kind !== 'scanning' ? (
        <View style={[styles.resultOverlay, { backgroundColor: palette.overlay }]}>
          {scanState.kind === 'validating' ? (
            <View style={styles.validatingBox}>
              <ActivityIndicator size="large" color={palette.accent} />
              <AppText variant="bodySemiBold" style={styles.whiteText}>
                Verifying QR code...
              </AppText>
            </View>
          ) : null}

          {scanState.kind === 'success' ? (
            <View
              style={[
                styles.resultCard,
                { backgroundColor: palette.card, borderColor: palette.success },
              ]}
            >
              <CheckCircleIcon size={46} color={palette.success} />
              <AppText variant="title" style={styles.center}>
                {formatMealTypeLabel(scanState.payload.type)} Recorded
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.center}>
                {formatDate(scanState.payload.date)} · Enjoy your meal!
              </AppText>
              <AppButton
                label="Scan Another"
                variant="outline"
                compact
                onPress={resetScanner}
                style={styles.resultBtn}
              />
            </View>
          ) : null}

          {scanState.kind === 'error' ? (
            <View
              style={[
                styles.resultCard,
                { backgroundColor: palette.card, borderColor: palette.error },
              ]}
            >
              <XCircleIcon size={46} color={palette.error} />
              <AppText variant="subtitle" style={styles.center}>
                Scan Rejected
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.center}>
                {scanState.message}
              </AppText>
              <AppButton
                label="Try Again"
                compact
                onPress={resetScanner}
                style={styles.resultBtn}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fallbackContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  fullScreen: {
    flex: 1,
    backgroundColor: '#000000',
    position: 'relative',
  },
  topOverlay: {
    position: 'absolute',
    top: SPACING.xxl,
    left: SPACING.lg,
    right: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  heroTitle: {
    color: '#FFFFFF',
    textAlign: 'center',
  },
  statusPillLive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(14, 122, 67, 0.88)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  statusPillIdle: {
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  livePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4ADE80',
  },
  statusPillText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: SPACING.xxxl + 18,
    left: SPACING.lg,
    right: SPACING.lg,
    alignItems: 'center',
  },
  hintPill: {
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
  hintText: {
    color: '#FFFFFF',
  },
  resultOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  validatingBox: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  whiteText: {
    color: '#FFFFFF',
  },
  resultCard: {
    width: '100%',
    maxWidth: 320,
    borderWidth: 1.5,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  center: {
    textAlign: 'center',
  },
  resultBtn: {
    marginTop: SPACING.sm,
    minWidth: 150,
  },
});
