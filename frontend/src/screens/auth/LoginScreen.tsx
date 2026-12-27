import { Formik } from 'formik';
import React, { useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { AppButton } from '../../components/common/AppButton';
import { AppText } from '../../components/common/AppText';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { FormInput } from '../../components/forms/FormInput';
import { useLoginAdmin, useLoginStudent } from '../../hooks/mutations/useAuthMutations';
import { setAdminRoot } from '../../navigation/AdminNavigator';
import { setStudentRoot } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { UserRole } from '../../types/models';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { haptics } from '../../utils/haptics';
import { startNotificationListeners, syncStudentFCMToken } from '../../utils/notifications';
import { adminLoginSchema, studentLoginSchema } from '../../validation/schemas';

const ROLE_OPTIONS: ReadonlyArray<{ label: string; value: UserRole }> = [
  { label: 'Student', value: 'student' },
  { label: 'Admin', value: 'admin' },
];

export function LoginScreen() {
  const { palette, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const [role, setRole] = useState<UserRole>('student');
  const [displayRole, setDisplayRole] = useState<UserRole>('student');
  const [formError, setFormError] = useState<string | null>(null);

  const isAdminRole = role === 'admin';
  const heroHeight = Math.max(240, Math.round(width * 0.6));
  const rolePrimary = isAdminRole
    ? isDark
      ? '#C87243'
      : '#A9562A'
    : isDark
    ? '#3B82C4'
    : '#255F94';
  const gradStart = isAdminRole
    ? isDark
      ? '#26140A'
      : '#7B3C1B'
    : isDark
    ? '#0B1929'
    : '#183F66';
  const gradEnd = isAdminRole
    ? isDark
      ? '#5C2F18'
      : '#C26735'
    : isDark
    ? '#173A5E'
    : '#286AA3';
  const accentLine = isAdminRole
    ? isDark
      ? '#60A5FA'
      : '#255F94'
    : isDark
    ? '#F6B95E'
    : '#D9822B';
  const dotColor = isAdminRole
    ? isDark
      ? '#E39A70'
      : '#FFFFFF'
    : isDark
    ? '#60A5FA'
    : '#FFFFFF';

  const loginStudent = useLoginStudent();
  const loginAdmin = useLoginAdmin();
  const isSubmitting = loginStudent.isPending || loginAdmin.isPending;

  const formOpacity = useRef(new Animated.Value(1)).current;
  const formTranslateX = useRef(new Animated.Value(0)).current;
  const resetFormRef = useRef<(() => void) | null>(null);
  const animTokenRef = useRef(0);

  const handleRoleChange = (nextRole: UserRole) => {
    if (nextRole === role) return;
    const token = ++animTokenRef.current;
    const outOffset = nextRole === 'admin' ? -14 : 14;
    const inOffset = nextRole === 'admin' ? 14 : -14;

    setRole(nextRole);
    setFormError(null);
    formOpacity.stopAnimation();
    formTranslateX.stopAnimation();

    Animated.parallel([
      Animated.timing(formOpacity, {
        toValue: 0,
        duration: 95,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(formTranslateX, {
        toValue: outOffset,
        duration: 95,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished || animTokenRef.current !== token) return;

      // Swap form state while completely invisible (opacity: 0) to prevent flicker.
      setDisplayRole(nextRole);
      resetFormRef.current?.();
      formTranslateX.setValue(inOffset);

      Animated.parallel([
        Animated.timing(formOpacity, {
          toValue: 1,
          duration: 190,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(formTranslateX, {
          toValue: 0,
          duration: 190,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {/* Clean open footer with subtle hairline divider */}
      <View pointerEvents="none" style={styles.footerWrap}>
        <View style={[styles.footerDivider, { backgroundColor: palette.border }]} />
        <SafeAreaView edges={['bottom']} style={styles.footerContent}>
          <AppText
            variant="small"
            style={[styles.footerBrand, { color: palette.textSecondary }]}
          >
            APJ HALL OF RESIDENCY
          </AppText>
          <View style={styles.footerMetaRow}>
            <Svg width={10} height={10} viewBox="0 0 24 24" fill="none">
              <Rect
                x="5"
                y="11"
                width="14"
                height="10"
                rx="2.5"
                stroke={palette.textMuted}
                strokeWidth="2.2"
              />
              <Path
                d="M8 11V7.5a4 4 0 0 1 8 0V11"
                stroke={palette.textMuted}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </Svg>
            <AppText variant="small" tone="muted" style={styles.footerMeta}>
              OUTR, Bhubaneswar · Authorized Portal
            </AppText>
          </View>
        </SafeAreaView>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Clean architectural gradient header with subtle engineering dot grid */}
          <View style={[styles.hero, { height: heroHeight }]}>
            <Svg
              width={width}
              height={heroHeight}
              style={StyleSheet.absoluteFill}
            >
              <Defs>
                <LinearGradient id="outrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor={gradStart} />
                  <Stop offset="100%" stopColor={gradEnd} />
                </LinearGradient>
                <Pattern
                  id="dotGrid"
                  width="22"
                  height="22"
                  patternUnits="userSpaceOnUse"
                >
                  <Circle cx="2" cy="2" r="1.2" fill={dotColor} opacity={isDark ? 0.14 : 0.16} />
                </Pattern>
              </Defs>
              <Rect x="0" y="0" width={width} height={heroHeight} fill="url(#outrGrad)" />
              <Rect x="0" y="0" width={width} height={heroHeight} fill="url(#dotGrid)" />
              <Path
                d={`M0 ${heroHeight - 28} Q ${width * 0.5} ${heroHeight + 16}, ${width} ${heroHeight - 28} L ${width} ${heroHeight} L 0 ${heroHeight} Z`}
                fill={palette.background}
              />
              <Path
                d={`M0 ${heroHeight - 28} Q ${width * 0.5} ${heroHeight + 16}, ${width} ${heroHeight - 28}`}
                fill="none"
                stroke={accentLine}
                strokeWidth={2.5}
              />
            </Svg>

            <View style={[styles.logoAnchor, { bottom: 24 }]}>
              <View
                style={[
                  styles.logoRing,
                  {
                    borderColor: '#FFFFFF',
                    shadowOpacity: isDark ? 0.45 : 0.18,
                  },
                ]}
              >
                <Image
                  source={require('../../assets/outr-logo.png')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
            </View>
          </View>

          <SafeAreaView edges={['bottom']} style={styles.body}>
            {/* OUTR Identity Title */}
            <View style={styles.brandBlock}>
              <AppText variant="subtitle" style={styles.universityTitle}>
                ODISHA UNIVERSITY OF{'\n'}TECHNOLOGY AND RESEARCH
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.hostelSubtitle}>
                APJ Hall of Residency
              </AppText>
            </View>

            {/* Student | Admin Selector */}
            <SegmentedControl
              options={ROLE_OPTIONS}
              value={role}
              onChange={handleRoleChange}
              activeColor={rolePrimary}
              style={styles.roleToggle}
            />

          <Animated.View
            style={{
              opacity: formOpacity,
              transform: [{ translateX: formTranslateX }],
            }}
          >
          <Formik
            initialValues={{ identifier: '', password: '' }}
            validationSchema={
              displayRole === 'student' ? studentLoginSchema : adminLoginSchema
            }
            onSubmit={async (values) => {
              setFormError(null);
              try {
                if (displayRole === 'student') {
                  await loginStudent.mutateAsync({
                    regNumber: values.identifier,
                    password: values.password,
                  });
                  haptics.success();
                  await setStudentRoot('home');
                  startNotificationListeners();
                  syncStudentFCMToken().catch(() => undefined);
                } else {
                  await loginAdmin.mutateAsync({
                    contactNumber: values.identifier,
                    password: values.password,
                  });
                  haptics.success();
                  await setAdminRoot();
                  startNotificationListeners();
                  syncStudentFCMToken().catch(() => undefined);
                }
              } catch (error) {
                haptics.error();
                setFormError(getUserFriendlyError(error, 'Invalid credentials. Please try again.'));
              }
            }}
          >
            {({
              handleChange,
              handleBlur,
              handleSubmit,
              resetForm,
              values,
              errors,
              touched,
            }) => {
              resetFormRef.current = () =>
                resetForm({ values: { identifier: '', password: '' }, errors: {}, touched: {} });
              return (
              <View style={styles.form}>
                <FormInput
                  label={displayRole === 'student' ? 'Registration Number' : 'Mobile Number'}
                  placeholder={
                    displayRole === 'student'
                      ? 'Enter registration number'
                      : 'Enter 10-digit mobile number'
                  }
                  value={values.identifier}
                  onChangeText={handleChange('identifier')}
                  onBlur={handleBlur('identifier')}
                  error={errors.identifier}
                  touched={touched.identifier}
                  keyboardType={displayRole === 'admin' ? 'phone-pad' : 'number-pad'}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />

                <FormInput
                  label="Password"
                  placeholder="Enter password"
                  value={values.password}
                  onChangeText={handleChange('password')}
                  onBlur={handleBlur('password')}
                  error={errors.password}
                  touched={touched.password}
                  isPassword
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={() => handleSubmit()}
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
                  label="Login"
                  onPress={() => handleSubmit()}
                  loading={isSubmitting}
                  enableHaptic={false}
                  style={[styles.loginBtn, { backgroundColor: rolePrimary, borderColor: rolePrimary }]}
                />
              </View>
              );
            }}
          </Formik>
          </Animated.View>
          </SafeAreaView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  footerWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: SPACING.xxl,
  },
  footerDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
    marginBottom: SPACING.md,
  },
  footerContent: {
    alignItems: 'center',
    paddingBottom: SPACING.md + 2,
    gap: 4,
  },
  footerBrand: {
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  footerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerMeta: {
    fontSize: 11,
    lineHeight: 14,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 88,
  },
  hero: {
    width: '100%',
    position: 'relative',
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  logoAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  body: {
    paddingHorizontal: SPACING.xxl,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
  },
  logoRing: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 3,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
  },
  logoImage: {
    width: 100,
    height: 100,
  },
  universityTitle: {
    textAlign: 'center',
    letterSpacing: 0.6,
    fontSize: 15,
    lineHeight: 22,
  },
  hostelSubtitle: {
    marginTop: SPACING.xs,
  },
  roleToggle: {
    marginBottom: SPACING.xl,
  },
  form: {
    width: '100%',
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.lg,
  },
  loginBtn: {
    marginTop: SPACING.sm,
  },
});
