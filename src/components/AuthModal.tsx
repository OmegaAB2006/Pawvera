import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { pawveraTheme } from '../theme/pawvera';
import { AccountRole } from '../types/app';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { pickAnimalPhoto } from '../../lib/mediaAndLocation';
import { GoogleAccountRole, signInWithGoogle } from '../../lib/googleAuth';

export interface AuthSession {
  mode: 'login' | 'signup';
  role: AccountRole;
  name: string;
  email: string;
  shelterDetails?: {
    area: string;
    locality: string;
    mapsUrl: string;
    certification: string;
    description: string;
    photoUrl: string;
  };
}

interface Props {
  visible: boolean;
  initialMode: 'login' | 'signup';
  initialGoogleError?: string;
  onClose: () => void;
  onSuccess: (session: AuthSession) => void;
}

type SignupCategory = 'citizen' | 'volunteer' | 'shelter';

const SIGNUP_CATEGORIES: { key: SignupCategory; title: string; subtitle: string }[] = [
  { key: 'citizen', title: 'Citizen', subtitle: 'Adopt & report' },
  { key: 'volunteer', title: 'Volunteer', subtitle: 'Join rescues' },
  { key: 'shelter', title: 'Shelter', subtitle: 'NGO / clinic' },
];

export function AuthModal({
  visible,
  initialMode,
  initialGoogleError = '',
  onClose,
  onSuccess,
}: Props) {
  const { width, isTabletOrDesktop } = useResponsiveLayout();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [category, setCategory] = useState<SignupCategory>('citizen');
  const [googleRole, setGoogleRole] = useState<GoogleAccountRole>('citizen');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState(initialGoogleError);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Shelter-specific fields
  const [area, setArea] = useState('');
  const [locality, setLocality] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [certification, setCertification] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>(pawveraTheme.media.shelterCare);

  React.useEffect(() => {
    setMode(initialMode);
    if (visible) {
      setGoogleLoading(false);
      setGoogleError(initialGoogleError);
    }
  }, [initialMode, visible, initialGoogleError]);

  const handlePickShelterPhoto = async () => {
    const uri = await pickAnimalPhoto(false);
    if (uri) setPhotoUrl(uri);
  };

  const inferLoginRole = (userEmail: string): AccountRole => {
    const lower = userEmail.trim().toLowerCase();
    if (lower.includes('shelter') || lower.includes('ngo')) return 'shelter';
    if (lower.includes('foster')) return 'foster';
    if (lower.includes('volunteer')) return 'volunteer';
    return 'citizen';
  };

  const handleSubmit = () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing details', 'Please enter your email and password.');
      return;
    }

    if (mode === 'login') {
      const detectedRole = inferLoginRole(email);
      onSuccess({
        mode: 'login',
        role: detectedRole,
        name: name.trim() || email.split('@')[0],
        email: email.trim(),
      });
      return;
    }

    if (!name.trim()) {
      Alert.alert('Missing name', 'Please enter your name.');
      return;
    }

    if (category === 'shelter') {
      if (!area.trim() || !locality.trim() || !certification.trim()) {
        Alert.alert(
          'Shelter details required',
          'Please provide area, locality, and certification details.'
        );
        return;
      }
      onSuccess({
        mode: 'signup',
        role: 'shelter',
        name: name.trim(),
        email: email.trim(),
        shelterDetails: {
          area: area.trim(),
          locality: locality.trim(),
          mapsUrl: mapsUrl.trim() || 'https://maps.google.com',
          certification: certification.trim(),
          description: description.trim() || 'Verified animal shelter.',
          photoUrl: photoUrl.trim() || pawveraTheme.media.shelterCare,
        },
      });
      return;
    }

    onSuccess({
      mode: 'signup',
      role: category,
      name: name.trim(),
      email: email.trim(),
    });
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setGoogleError('');
    try {
      await signInWithGoogle(googleRole);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not start Google sign-in.';
      setGoogleError(message);
      setGoogleLoading(false);
    }
  };

  const isWide = isTabletOrDesktop || width >= 540;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.dialogPositioner, isWide ? styles.dialogCenter : styles.dialogMobile]}
        >
          <View
            style={[
              styles.card,
              pawveraTheme.shadow,
              isWide ? styles.cardWide : styles.cardMobile,
            ]}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerTextWrap}>
                <Text style={styles.brandKicker}>{pawveraTheme.brandName}</Text>
                <Text style={styles.title}>
                  {mode === 'login' ? 'Welcome back' : 'Create your account'}
                </Text>
                <Text style={styles.subtitle}>
                  {mode === 'login'
                    ? 'Sign in to post adoptions, coordinate rescues, or manage your shelter.'
                    : 'Join the community helping animals find safety and forever homes.'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                accessibilityLabel="Close dialog"
                activeOpacity={0.7}
              >
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Segmented Mode Switch */}
            <View style={styles.modeSwitchWrap}>
              <View style={styles.modeSwitch}>
                <TouchableOpacity
                  style={[styles.modePill, mode === 'login' && styles.modePillActive]}
                  onPress={() => setMode('login')}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>
                    Sign In
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modePill, mode === 'signup' && styles.modePillActive]}
                  onPress={() => setMode('signup')}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.modeText, mode === 'signup' && styles.modeTextActive]}>
                    Sign Up
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Scrollable Form */}
            <ScrollView
              contentContainerStyle={styles.form}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {mode === 'signup' && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Account type</Text>
                  <View style={styles.catRow}>
                    {SIGNUP_CATEGORIES.map((item) => {
                      const active = category === item.key;
                      return (
                        <TouchableOpacity
                          key={item.key}
                          style={[styles.catBtn, active && styles.catBtnActive]}
                          onPress={() => setCategory(item.key)}
                          activeOpacity={0.85}
                        >
                          <Text style={[styles.catTitle, active && styles.catTitleActive]}>
                            {item.title}
                          </Text>
                          <Text style={[styles.catSub, active && styles.catSubActive]}>
                            {item.subtitle}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {mode === 'signup' && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>
                    {category === 'shelter' ? 'Shelter name' : 'Full name'}
                  </Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder={category === 'shelter' ? 'e.g. Pawvera Care Sanctuary' : 'e.g. Ananya Rao'}
                    placeholderTextColor={pawveraTheme.colors.textMuted}
                    style={styles.input}
                  />
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={pawveraTheme.colors.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor={pawveraTheme.colors.textMuted}
                  secureTextEntry
                  style={styles.input}
                />
              </View>

              {mode === 'signup' && category === 'shelter' && (
                <View style={styles.shelterBox}>
                  <Text style={styles.sectionLabel}>Shelter Verification & Location</Text>

                  <View style={isWide ? styles.twoColRow : styles.fieldStack}>
                    <View style={[styles.fieldGroup, isWide && styles.colHalf]}>
                      <Text style={styles.label}>Area</Text>
                      <TextInput
                        value={area}
                        onChangeText={setArea}
                        placeholder="South Bengaluru"
                        placeholderTextColor={pawveraTheme.colors.textMuted}
                        style={styles.input}
                      />
                    </View>
                    <View style={[styles.fieldGroup, isWide && styles.colHalf]}>
                      <Text style={styles.label}>Locality</Text>
                      <TextInput
                        value={locality}
                        onChangeText={setLocality}
                        placeholder="Banashankari"
                        placeholderTextColor={pawveraTheme.colors.textMuted}
                        style={styles.input}
                      />
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Google Maps link</Text>
                    <TextInput
                      value={mapsUrl}
                      onChangeText={setMapsUrl}
                      placeholder="https://maps.google.com/..."
                      placeholderTextColor={pawveraTheme.colors.textMuted}
                      autoCapitalize="none"
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Registration / certification number</Text>
                    <TextInput
                      value={certification}
                      onChangeText={setCertification}
                      placeholder="e.g. AWBI-KA-204"
                      placeholderTextColor={pawveraTheme.colors.textMuted}
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Short description</Text>
                    <TextInput
                      value={description}
                      onChangeText={setDescription}
                      placeholder="Services, rescue hours, and care facilities"
                      placeholderTextColor={pawveraTheme.colors.textMuted}
                      multiline
                      style={[styles.input, styles.textArea]}
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.galleryBtn}
                    onPress={handlePickShelterPhoto}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.galleryBtnText}>Choose shelter photo from gallery</Text>
                  </TouchableOpacity>
                  {photoUrl ? (
                    <Image source={{ uri: photoUrl }} style={styles.previewImg} resizeMode="cover" />
                  ) : null}
                </View>
              )}

              {mode === 'login' && (
                <View style={styles.hintBox}>
                  <Text style={styles.hint}>
                    Demo tip: use an email containing <Text style={styles.hintBold}>shelter@</Text> to
                    preview the Shelter Dashboard.
                  </Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Continue with Google as</Text>
                <View style={styles.googleRoleRow}>
                  {(['citizen', 'volunteer', 'shelter'] as const).map((role) => {
                    const active = googleRole === role;
                    const label =
                      role === 'citizen' ? 'Citizen' : role === 'volunteer' ? 'Volunteer' : 'Shelter';
                    return (
                      <TouchableOpacity
                        key={role}
                        style={[styles.googleRoleBtn, active && styles.googleRoleBtnActive]}
                        onPress={() => setGoogleRole(role)}
                        activeOpacity={0.85}
                        disabled={googleLoading}
                      >
                        <Text style={[styles.googleRoleText, active && styles.googleRoleTextActive]}>
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <TouchableOpacity
                style={[styles.googleBtn, googleLoading && styles.googleBtnDisabled]}
                onPress={handleGoogleSignIn}
                activeOpacity={0.88}
                disabled={googleLoading}
              >
                <Text style={styles.googleBtnText}>
                  {googleLoading ? 'Opening Google...' : 'Continue with Google'}
                </Text>
              </TouchableOpacity>
              {googleError ? <Text style={styles.googleError}>{googleError}</Text> : null}

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmit}
                activeOpacity={0.88}
              >
                <Text style={styles.submitText}>
                  {mode === 'login'
                    ? 'Sign In'
                    : `Create ${category.charAt(0).toUpperCase() + category.slice(1)} Account`}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.switchFooter}
                onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}
                activeOpacity={0.75}
              >
                <Text style={styles.switchFooterText}>
                  {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                  <Text style={styles.switchFooterLink}>
                    {mode === 'login' ? 'Sign Up' : 'Sign In'}
                  </Text>
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(42, 24, 16, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialogPositioner: {
    width: '100%',
    flex: 1,
  },
  dialogCenter: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  dialogMobile: {
    justifyContent: 'flex-end',
    alignItems: 'stretch',
    paddingTop: 48,
  },
  card: {
    backgroundColor: pawveraTheme.colors.surface,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    overflow: 'hidden',
  },
  cardWide: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    borderRadius: pawveraTheme.radius.xl,
  },
  cardMobile: {
    width: '100%',
    maxHeight: '92%',
    borderTopLeftRadius: pawveraTheme.radius.xl,
    borderTopRightRadius: pawveraTheme.radius.xl,
    borderBottomWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 14,
  },
  headerTextWrap: {
    flex: 1,
    gap: 4,
  },
  brandKicker: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: pawveraTheme.colors.primary,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: pawveraTheme.colors.primaryDark,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: pawveraTheme.colors.textSecondary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: pawveraTheme.colors.cream,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    fontSize: 14,
    fontWeight: '800',
    color: pawveraTheme.colors.textSecondary,
  },
  modeSwitchWrap: {
    paddingHorizontal: 24,
    paddingBottom: 6,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: pawveraTheme.colors.surfaceSubtle,
    borderRadius: pawveraTheme.radius.pill,
    padding: 4,
    gap: 4,
  },
  modePill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: pawveraTheme.radius.pill,
    alignItems: 'center',
  },
  modePillActive: {
    backgroundColor: pawveraTheme.colors.surface,
    ...(Platform.select({
      ios: {
        shadowColor: '#2A1810',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: { elevation: 2 },
      default: { boxShadow: '0 2px 6px rgba(42, 24, 16, 0.08)' },
    }) as object),
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700',
    color: pawveraTheme.colors.textSecondary,
  },
  modeTextActive: {
    color: pawveraTheme.colors.primaryDark,
    fontWeight: '800',
  },
  form: {
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 26,
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldStack: {
    gap: 12,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  colHalf: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: pawveraTheme.colors.primaryDark,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: pawveraTheme.colors.primary,
  },
  catRow: {
    flexDirection: 'row',
    gap: 8,
  },
  catBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: pawveraTheme.radius.md,
    backgroundColor: pawveraTheme.colors.cream,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    alignItems: 'center',
    gap: 2,
  },
  catBtnActive: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    borderColor: pawveraTheme.colors.primary,
  },
  catTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: pawveraTheme.colors.primaryDark,
  },
  catTitleActive: {
    color: pawveraTheme.colors.primary,
  },
  catSub: {
    fontSize: 10,
    color: pawveraTheme.colors.textMuted,
    fontWeight: '600',
  },
  catSubActive: {
    color: pawveraTheme.colors.primaryDark,
  },
  input: {
    backgroundColor: pawveraTheme.colors.cream,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    borderRadius: pawveraTheme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: pawveraTheme.colors.text,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  textArea: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  shelterBox: {
    backgroundColor: pawveraTheme.colors.cream,
    borderRadius: pawveraTheme.radius.lg,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    padding: 14,
    gap: 12,
  },
  hintBox: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    borderRadius: pawveraTheme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  hint: {
    fontSize: 12,
    color: pawveraTheme.colors.primaryDark,
    lineHeight: 17,
  },
  hintBold: {
    fontWeight: '800',
    color: pawveraTheme.colors.primary,
  },
  submitBtn: {
    marginTop: 4,
    backgroundColor: pawveraTheme.colors.primary,
    paddingVertical: 14,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 14,
  },
  googleRoleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  googleRoleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: pawveraTheme.radius.md,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    backgroundColor: pawveraTheme.colors.cream,
    alignItems: 'center',
  },
  googleRoleBtnActive: {
    borderColor: pawveraTheme.colors.primary,
    backgroundColor: pawveraTheme.colors.primarySoft,
  },
  googleRoleText: {
    fontSize: 13,
    fontWeight: '800',
    color: pawveraTheme.colors.textSecondary,
  },
  googleRoleTextActive: {
    color: pawveraTheme.colors.primary,
  },
  googleBtn: {
    backgroundColor: pawveraTheme.colors.surface,
    borderWidth: 1,
    borderColor: pawveraTheme.colors.border,
    paddingVertical: 13,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
  },
  googleBtnDisabled: {
    opacity: 0.65,
  },
  googleBtnText: {
    color: pawveraTheme.colors.primaryDark,
    fontWeight: '800',
    fontSize: 14,
  },
  googleError: {
    color: '#B42318',
    fontSize: 12,
    lineHeight: 17,
  },
  switchFooter: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchFooterText: {
    fontSize: 13,
    color: pawveraTheme.colors.textSecondary,
  },
  switchFooterLink: {
    color: pawveraTheme.colors.primary,
    fontWeight: '800',
  },
  galleryBtn: {
    backgroundColor: pawveraTheme.colors.primarySoft,
    paddingVertical: 11,
    borderRadius: pawveraTheme.radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F6CCB2',
  },
  galleryBtnText: {
    color: pawveraTheme.colors.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  previewImg: {
    width: '100%',
    height: 150,
    borderRadius: pawveraTheme.radius.md,
  },
});
