import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, font, radius } from '../theme';
import { formatSize } from '../utils';

export function AppText({ style, ...props }) {
  return <Text {...props} style={[{ fontFamily: font, color: colors.text }, style]} />;
}

// Text version of the eDev logo: accent-coloured "e" followed by "{dev}".
export function Logo({ size = 28, light = false }) {
  return (
    <AppText
      accessibilityRole="header"
      accessibilityLabel="eDev Jobs"
      style={{ fontSize: size, fontWeight: '700', color: light ? '#FFFFFF' : colors.dark, letterSpacing: -0.5 }}
    >
      <AppText style={{ color: colors.brand, fontSize: size, fontWeight: '800' }}>e</AppText>
      {'{dev}'}
      <AppText style={{ fontSize: size * 0.55, fontWeight: '600', color: light ? '#FFFFFF' : colors.muted }}> jobs</AppText>
    </AppText>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled, style, accessibilityLabel }) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        v.box,
        pressed && !disabled && v.pressed,
        disabled && styles.buttonDisabled,
        style,
      ]}
    >
      <AppText style={[styles.buttonText, v.text, disabled && styles.buttonTextDisabled]}>{title}</AppText>
    </Pressable>
  );
}

const buttonVariants = {
  primary: {
    box: { backgroundColor: colors.primary },
    pressed: { backgroundColor: colors.primaryPressed },
    text: { color: '#FFFFFF' },
  },
  secondary: {
    box: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
    pressed: { backgroundColor: colors.soft },
    text: { color: colors.text },
  },
  dark: {
    box: { backgroundColor: colors.dark },
    pressed: { backgroundColor: '#000000' },
    text: { color: '#FFFFFF' },
  },
  ghost: {
    box: { backgroundColor: 'transparent', height: 44 },
    pressed: { backgroundColor: colors.soft },
    text: { color: colors.primary },
  },
};

export function Field({ label, optional, error, hint, style, inputStyle, multiline, ...inputProps }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? (
        <AppText style={styles.label}>
          {label}
          {optional ? <AppText style={styles.optional}> (optional)</AppText> : null}
        </AppText>
      ) : null}
      <TextInput
        placeholderTextColor={colors.placeholder}
        multiline={multiline}
        accessibilityLabel={label}
        {...inputProps}
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          error && { borderColor: colors.danger },
          { fontFamily: font },
          inputStyle,
        ]}
      />
      {error ? <AppText style={styles.error}>{error}</AppText> : hint ? <AppText style={styles.hint}>{hint}</AppText> : null}
    </View>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={[styles.chip, active && styles.chipActive]}
    >
      <AppText style={[styles.chipText, active && { color: '#FFFFFF' }]}>{label}</AppText>
    </Pressable>
  );
}

export function Tag({ label, variant = 'neutral' }) {
  const v = variant === 'brand' ? { bg: colors.tint, fg: colors.tintText } : { bg: colors.soft, fg: colors.text2 };
  return (
    <View style={[styles.tag, { backgroundColor: v.bg }]}>
      <AppText style={{ fontSize: 12, color: v.fg, fontWeight: '500' }}>{label}</AppText>
    </View>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.soft }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

const STATUS_COLORS = {
  Applied: { bg: colors.infoBg, fg: colors.info },
  Shortlisted: { bg: colors.warnBg, fg: colors.warn },
  Interview: { bg: colors.purpleBg, fg: colors.purple },
  Hired: { bg: colors.successBg, fg: colors.success },
  Rejected: { bg: colors.dangerBg, fg: colors.danger },
  Open: { bg: colors.successBg, fg: colors.success },
  Closed: { bg: colors.soft, fg: colors.muted },
};

export function StatusBadge({ status }) {
  const c = STATUS_COLORS[status] || STATUS_COLORS.Applied;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <AppText style={{ fontSize: 12, fontWeight: '700', color: c.fg }}>{status}</AppText>
    </View>
  );
}

export function SectionTitle({ children, style }) {
  return <AppText style={[styles.sectionTitle, style]}>{children}</AppText>;
}

export function Avatar({ text, size = 48 }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' }}>
      <AppText style={{ color: colors.tintText, fontWeight: '700', fontSize: size * 0.36 }}>{text}</AppText>
    </View>
  );
}

export function ResumeBox({ resume, onPick, error }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText style={styles.label}>Resume / CV</AppText>
      <Pressable
        onPress={onPick}
        accessibilityRole="button"
        accessibilityLabel={resume ? `Resume ${resume.name}. Tap to change` : 'Upload resume'}
        style={[styles.resume, error && { borderColor: colors.danger }]}
      >
        <View style={styles.resumeIcon}>
          <AppText style={{ color: colors.primary, fontWeight: '800', fontSize: 11 }}>{resume ? 'PDF' : '+'}</AppText>
        </View>
        <View style={{ flex: 1 }}>
          <AppText style={{ fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
            {resume ? resume.name : 'Upload your resume'}
          </AppText>
          <AppText style={{ fontSize: 12, color: colors.muted }}>
            {resume ? formatSize(resume.size) || 'Attached' : 'PDF or Word, up to 5 MB'}
          </AppText>
        </View>
        <AppText style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>{resume ? 'Change' : 'Browse'}</AppText>
      </Pressable>
      {error ? <AppText style={styles.error}>{error}</AppText> : null}
    </View>
  );
}

export const styles = StyleSheet.create({
  button: {
    height: 54,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  buttonDisabled: { backgroundColor: colors.border, borderColor: colors.border },
  buttonTextDisabled: { color: colors.muted },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  optional: { fontSize: 14, fontWeight: '400', color: colors.muted },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
  },
  inputMultiline: { minHeight: 120, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
  error: { fontSize: 12, color: colors.danger },
  hint: { fontSize: 12, color: colors.muted },
  chip: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 16,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: 8 },
  resume: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.tintStrong,
    backgroundColor: colors.card,
  },
  resumeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
