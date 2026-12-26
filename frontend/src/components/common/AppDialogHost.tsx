import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {
  dialogStore,
  ensureDialogAppearanceListener,
  type DialogAction,
  type DialogConfig,
  type DialogState,
  type DialogVariant,
} from '../../store/dialogStore';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { AppText } from './AppText';
import {
  BellIcon,
  CheckCircleIcon,
  LogoutIcon,
  XCircleIcon,
} from './Icons';

interface Props {
  componentId?: string;
}

export function AppDialogHost({ componentId }: Props) {
  const { palette, isDark } = useTheme();
  const [dialog, setDialog] = useState<DialogState>(() => dialogStore.getState());
  const [renderedConfig, setRenderedConfig] = useState<DialogConfig | null>(null);
  const [mounted, setMounted] = useState(false);

  const progress = useRef(new Animated.Value(0)).current;
  const pendingActionRef = useRef<(() => void) | null>(null);
  const isClosingRef = useRef(false);

  useEffect(() => {
    ensureDialogAppearanceListener();
    if (componentId) {
      dialogStore.registerMountedComponent(componentId);
    }
    const sync = () => setDialog(dialogStore.getState());
    return dialogStore.subscribe(sync);
  }, [componentId]);

  const isTarget =
    dialog.visible &&
    Boolean(dialog.config) &&
    (!componentId || !dialog.targetId || dialog.targetId === componentId);

  const runExit = useCallback(
    (afterExit?: () => void) => {
      if (isClosingRef.current) return;
      isClosingRef.current = true;
      progress.stopAnimation();
      Animated.timing(progress, {
        toValue: 0,
        duration: 140,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        isClosingRef.current = false;
        if (!finished) return;
        setMounted(false);
        setRenderedConfig(null);
        const cb = afterExit ?? pendingActionRef.current;
        pendingActionRef.current = null;
        if (cb) {
          cb();
        }
      });
    },
    [progress]
  );

  // Drive smooth enter/exit transitions without native <Modal> window jank.
  useEffect(() => {
    if (isTarget && dialog.config) {
      isClosingRef.current = false;
      pendingActionRef.current = null;
      setRenderedConfig(dialog.config);
      setMounted(true);
      progress.stopAnimation();
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (mounted && !isClosingRef.current) {
      runExit();
    }
  }, [isTarget, dialog.id, dialog.config, mounted, progress, runExit]);

  const handleBackdropPress = useCallback(() => {
    if (!renderedConfig || renderedConfig.dismissible === false || isClosingRef.current) {
      return;
    }
    const onDismiss = renderedConfig.onDismiss;
    dialogStore.close(false);
    runExit(onDismiss);
  }, [renderedConfig, runExit]);

  // Handle Android hardware back button while dialog is open.
  useEffect(() => {
    if (!mounted) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (renderedConfig?.dismissible === false) return true;
      handleBackdropPress();
      return true;
    });
    return () => sub.remove();
  }, [mounted, renderedConfig, handleBackdropPress]);

  if (!mounted || !renderedConfig) {
    return null;
  }

  const { title, message, variant = 'info', actions } = renderedConfig;
  const resolvedActions: DialogAction[] =
    actions && actions.length > 0 ? actions : [{ label: 'OK', style: 'primary' }];
  const isLogoutTitle = title.toLowerCase().includes('logout');

  const getVariantVisuals = (v: DialogVariant) => {
    if (v === 'success') {
      return {
        bg: palette.successBg,
        icon: <CheckCircleIcon size={26} color={palette.success} strokeWidth={2.1} />,
      };
    }
    if (v === 'danger') {
      return {
        bg: palette.errorBg,
        icon: isLogoutTitle ? (
          <LogoutIcon size={24} color={palette.error} strokeWidth={2.1} />
        ) : (
          <XCircleIcon size={26} color={palette.error} strokeWidth={2.1} />
        ),
      };
    }
    if (v === 'warning') {
      return {
        bg: palette.warningBg,
        icon: <BellIcon size={24} color={palette.warning} strokeWidth={2.1} />,
      };
    }
    return {
      bg: isDark ? '#122233' : palette.infoBg,
      icon: <BellIcon size={24} color={palette.primary} strokeWidth={2.1} />,
    };
  };

  const visual = getVariantVisuals(variant);

  const handleActionPress = (action: DialogAction) => {
    if (isClosingRef.current) return;
    dialogStore.close(false);
    runExit(() => {
      if (action.onPress) {
        Promise.resolve(action.onPress()).catch(() => undefined);
      }
    });
  };

  const getActionColors = (style?: DialogAction['style']) => {
    switch (style) {
      case 'cancel':
        return {
          bg: palette.surface,
          border: palette.border,
          text: palette.text,
        };
      case 'danger':
        return {
          bg: palette.error,
          border: palette.error,
          text: '#FFFFFF',
        };
      case 'success':
        return {
          bg: palette.success,
          border: palette.success,
          text: '#FFFFFF',
        };
      case 'primary':
        return {
          bg: palette.primary,
          border: palette.primary,
          text: palette.primaryText,
        };
      default:
        return {
          bg: palette.surfaceMuted,
          border: palette.border,
          text: palette.text,
        };
    }
  };

  const sideBySide = resolvedActions.length === 2;

  const cardScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });
  const cardTranslateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <View style={styles.overlayRoot} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.backdrop,
          { backgroundColor: palette.overlay, opacity: progress },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={handleBackdropPress} />
      </Animated.View>

      <View style={styles.centerWrap} pointerEvents="box-none">
        <Animated.View
          renderToHardwareTextureAndroid
          style={[
            styles.card,
            {
              backgroundColor: palette.card,
              borderColor: palette.border,
              opacity: progress,
              transform: [{ scale: cardScale }, { translateY: cardTranslateY }],
            },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: visual.bg }]}>
            {visual.icon}
          </View>

          <AppText variant="subtitle" style={styles.title}>
            {title}
          </AppText>

          {message ? (
            <AppText variant="body" tone="secondary" style={styles.message}>
              {message}
            </AppText>
          ) : null}

          <View style={[styles.actionsWrap, sideBySide && styles.actionsRow]}>
            {resolvedActions.map((action, index) => {
              const colors = getActionColors(action.style);
              return (
                <Pressable
                  key={`${action.label}-${index}`}
                  onPress={() => handleActionPress(action)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.actionBtn,
                    sideBySide && styles.actionBtnFlex,
                    {
                      backgroundColor: colors.bg,
                      borderColor: colors.border,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <AppText
                    variant="bodySemiBold"
                    style={{ color: colors.text, textAlign: 'center' }}
                  >
                    {action.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    elevation: 9999,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderRadius: RADIUS.xl + 2,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xl,
    alignItems: 'center',
    elevation: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md + 2,
  },
  title: {
    textAlign: 'center',
    fontSize: 19,
    lineHeight: 24,
  },
  message: {
    textAlign: 'center',
    marginTop: SPACING.xs + 2,
    fontSize: 14,
    lineHeight: 20,
  },
  actionsWrap: {
    width: '100%',
    marginTop: SPACING.xl,
    gap: SPACING.sm + 2,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  actionBtn: {
    minHeight: 46,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnFlex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
});
