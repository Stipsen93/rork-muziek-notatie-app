import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Check, Globe, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useLanguage } from '@/hooks/useLanguageContext';
import { Language } from '@/constants/translations';

const LANGUAGES: { key: Language; label: string; flag: string }[] = [
  { key: 'nl', label: 'Nederlands', flag: '🇳🇱' },
  { key: 'en', label: 'English', flag: '🇬🇧' },
];

export default function LanguageScreen() {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();

  const handleSelect = useCallback((lang: Language) => {
    setLanguage(lang);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setTimeout(() => router.back(), 300);
  }, [setLanguage, router]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: t.language,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
              <X color={Colors.textSecondary} size={22} />
            </TouchableOpacity>
          ),
        }}
      />

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Globe color={Colors.primary} size={32} />
        </View>
        <Text style={styles.title}>{t.selectLanguage}</Text>

        <View style={styles.optionsList}>
          {LANGUAGES.map((lang) => {
            const isActive = language === lang.key;
            return (
              <TouchableOpacity
                key={lang.key}
                style={[styles.option, isActive && styles.optionActive]}
                onPress={() => handleSelect(lang.key)}
                activeOpacity={0.7}
                testID={`lang-${lang.key}`}
              >
                <Text style={styles.flag}>{lang.flag}</Text>
                <Text style={[styles.optionLabel, isActive && styles.optionLabelActive]}>
                  {lang.label}
                </Text>
                {isActive && (
                  <View style={styles.checkContainer}>
                    <Check color={Colors.primary} size={20} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    alignItems: 'center' as const,
    paddingTop: 40,
    paddingHorizontal: 20,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 28,
  },
  optionsList: {
    width: '100%',
    gap: 10,
  },
  option: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  optionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  flag: {
    fontSize: 28,
    marginRight: 16,
  },
  optionLabel: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  optionLabelActive: {
    color: Colors.primary,
  },
  checkContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(224, 145, 69, 0.2)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
});
