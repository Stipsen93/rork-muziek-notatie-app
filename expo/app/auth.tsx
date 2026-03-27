import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Stack } from 'expo-router';
import { Eye, EyeOff, Music2, UserPlus, LogIn } from 'lucide-react-native';
import { useAuth } from '@/hooks/useAuthContext';
import Colors from '@/constants/colors';
import { useLanguage } from '@/hooks/useLanguageContext';
import * as Haptics from 'expo-haptics';

type AuthMode = 'login' | 'register';

export default function AuthScreen() {
  const { signUp, signIn, signUpLoading, signInLoading } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState<string>('');
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const firstNameRef = useRef<TextInput>(null);
  const lastNameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const isLoading = signUpLoading || signInLoading;

  const switchMode = useCallback((newMode: AuthMode) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: newMode === 'register' ? -20 : 20,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setMode(newMode);
      setErrors({});
      slideAnim.setValue(newMode === 'register' ? 20 : -20);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [fadeAnim, slideAnim]);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (mode === 'register') {
      if (!username.trim()) newErrors.username = t.usernameRequired;
      else if (username.trim().length < 3) newErrors.username = t.usernameMinLength;
      if (!firstName.trim()) newErrors.firstName = t.firstNameRequired;
      if (!lastName.trim()) newErrors.lastName = t.lastNameRequired;
      if (!confirmPassword) newErrors.confirmPassword = t.confirmPasswordRequired;
      else if (password !== confirmPassword) newErrors.confirmPassword = t.passwordsDontMatch;
    }

    if (!email.trim()) newErrors.email = t.emailRequired;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = t.invalidEmail;
    if (!password) newErrors.password = t.passwordRequired;
    else if (password.length < 6) newErrors.password = t.passwordMinLength;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [mode, username, firstName, lastName, email, password, confirmPassword, t]);

  const handleSubmit = useCallback(async () => {
    if (!validate()) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    try {
      if (mode === 'register') {
        await signUp(email.trim(), password, username.trim(), firstName.trim(), lastName.trim());
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        await signIn(email.trim(), password);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error: unknown) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = error instanceof Error ? error.message : t.somethingWentWrong;
      Alert.alert(t.error, message);
      console.log('[Auth] Submit error:', error);
    }
  }, [mode, email, password, username, firstName, lastName, validate, signUp, signIn, t.error, t.somethingWentWrong]);

  const renderInput = (
    label: string,
    value: string,
    onChangeText: (t: string) => void,
    options: {
      placeholder: string;
      errorKey: string;
      autoCapitalize?: 'none' | 'words' | 'sentences';
      keyboardType?: 'default' | 'email-address';
      secureTextEntry?: boolean;
      showToggle?: boolean;
      toggleVisible?: boolean;
      onToggle?: () => void;
      ref?: React.RefObject<TextInput | null>;
      onSubmitEditing?: () => void;
      returnKeyType?: 'next' | 'done' | 'go';
      testID: string;
    }
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={[styles.inputContainer, errors[options.errorKey] ? styles.inputError : null]}>
        <TextInput
          ref={options.ref}
          style={styles.input}
          value={value}
          onChangeText={(t) => {
            onChangeText(t);
            if (errors[options.errorKey]) {
              setErrors((prev) => { const n = { ...prev }; delete n[options.errorKey]; return n; });
            }
          }}
          placeholder={options.placeholder}
          placeholderTextColor={Colors.textMuted}
          autoCapitalize={options.autoCapitalize ?? 'none'}
          keyboardType={options.keyboardType ?? 'default'}
          secureTextEntry={options.secureTextEntry && !options.toggleVisible}
          onSubmitEditing={options.onSubmitEditing}
          returnKeyType={options.returnKeyType ?? 'next'}
          editable={!isLoading}
          testID={options.testID}
        />
        {options.showToggle && (
          <TouchableOpacity
            style={styles.eyeButton}
            onPress={options.onToggle}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            {options.toggleVisible ? (
              <EyeOff size={18} color={Colors.textMuted} />
            ) : (
              <Eye size={18} color={Colors.textMuted} />
            )}
          </TouchableOpacity>
        )}
      </View>
      {errors[options.errorKey] ? (
        <Text style={styles.errorText}>{errors[options.errorKey]}</Text>
      ) : null}
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <View style={styles.logoCircle}>
                <Music2 size={32} color={Colors.primary} />
              </View>
            </View>
            <Text style={styles.appName}>Issimo</Text>
            <Text style={styles.tagline}>
              {mode === 'login' ? t.welcomeBack : t.createAccount}
            </Text>
          </View>

          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tab, mode === 'login' && styles.tabActive]}
              onPress={() => switchMode('login')}
              testID="tab-login"
            >
              <LogIn size={16} color={mode === 'login' ? Colors.primary : Colors.textMuted} />
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                {t.login}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, mode === 'register' && styles.tabActive]}
              onPress={() => switchMode('register')}
              testID="tab-register"
            >
              <UserPlus size={16} color={mode === 'register' ? Colors.primary : Colors.textMuted} />
              <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
                {t.register}
              </Text>
            </TouchableOpacity>
          </View>

          <Animated.View
            style={[
              styles.formContainer,
              { opacity: fadeAnim, transform: [{ translateX: slideAnim }] },
            ]}
          >
            {mode === 'register' && (
              <>
                {renderInput(t.username, username, setUsername, {
                  placeholder: t.usernamePlaceholder,
                  errorKey: 'username',
                  onSubmitEditing: () => firstNameRef.current?.focus(),
                  testID: 'input-username',
                })}
                {renderInput(t.firstName, firstName, setFirstName, {
                  placeholder: t.firstNamePlaceholder,
                  errorKey: 'firstName',
                  autoCapitalize: 'words',
                  ref: firstNameRef,
                  onSubmitEditing: () => lastNameRef.current?.focus(),
                  testID: 'input-firstname',
                })}
                {renderInput(t.lastName, lastName, setLastName, {
                  placeholder: t.lastNamePlaceholder,
                  errorKey: 'lastName',
                  autoCapitalize: 'words',
                  ref: lastNameRef,
                  onSubmitEditing: () => emailRef.current?.focus(),
                  testID: 'input-lastname',
                })}
              </>
            )}

            {renderInput(t.email, email, setEmail, {
              placeholder: t.emailPlaceholder,
              errorKey: 'email',
              keyboardType: 'email-address',
              ref: emailRef,
              onSubmitEditing: () => passwordRef.current?.focus(),
              testID: 'input-email',
            })}

            {renderInput(t.password, password, setPassword, {
              placeholder: '••••••••',
              errorKey: 'password',
              secureTextEntry: true,
              showToggle: true,
              toggleVisible: showPassword,
              onToggle: () => setShowPassword(!showPassword),
              ref: passwordRef,
              onSubmitEditing: () => {
                if (mode === 'register') confirmPasswordRef.current?.focus();
                else void handleSubmit();
              },
              returnKeyType: mode === 'register' ? 'next' : 'go',
              testID: 'input-password',
            })}

            {mode === 'register' &&
              renderInput(t.confirmPassword, confirmPassword, setConfirmPassword, {
                placeholder: '••••••••',
                errorKey: 'confirmPassword',
                secureTextEntry: true,
                showToggle: true,
                toggleVisible: showConfirmPassword,
                onToggle: () => setShowConfirmPassword(!showConfirmPassword),
                ref: confirmPasswordRef,
                onSubmitEditing: () => void handleSubmit(),
                returnKeyType: 'go',
                testID: 'input-confirm-password',
              })}

            <TouchableOpacity
              style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
              onPress={() => void handleSubmit()}
              disabled={isLoading}
              activeOpacity={0.8}
              testID="btn-submit"
            >
              {isLoading ? (
                <ActivityIndicator color={Colors.white} size="small" />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'login' ? t.loginButton : t.createAccountButton}
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>
                {mode === 'login'
                  ? t.noAccountYet
                  : t.alreadyHaveAccount}
              </Text>
              <TouchableOpacity
                onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}
              >
                <Text style={styles.switchLink}>
                  {mode === 'login' ? t.registerHere : t.loginHere}
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
    justifyContent: 'center',
    minHeight: '100%' as unknown as number,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    marginBottom: 16,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(224, 145, 69, 0.25)',
  },
  appName: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: Colors.text,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginTop: 6,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 4,
    marginBottom: 28,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 11,
    gap: 6,
  },
  tabActive: {
    backgroundColor: Colors.card,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  tabTextActive: {
    color: Colors.primary,
  },
  formContainer: {
    gap: 0,
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  inputError: {
    borderColor: Colors.error,
  },
  input: {
    flex: 1,
    height: 50,
    paddingHorizontal: 16,
    fontSize: 16,
    color: Colors.text,
  },
  eyeButton: {
    paddingHorizontal: 14,
    height: 50,
    justifyContent: 'center',
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700' as const,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 6,
  },
  switchText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  switchLink: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600' as const,
  },
});
