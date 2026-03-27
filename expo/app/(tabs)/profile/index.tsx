import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  User,
  Globe,
  ChevronRight,
  Music,
  Settings,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useSongs } from '@/hooks/useSongsContext';
import { useAuth } from '@/hooks/useAuthContext';
import { useLanguage } from '@/hooks/useLanguageContext';
import { getInstrument, INSTRUMENTS } from '@/constants/instruments';
import { LogOut } from 'lucide-react-native';

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, folders, songs, updateProfile } = useSongs();
  const { profileData, signOut, signOutLoading } = useAuth();
  const { t, language } = useLanguage();
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState(profile.name);
  const [showInstrumentPicker, setShowInstrumentPicker] = useState(false);

  const currentInstrument = getInstrument(profile.defaultInstrument);
  const songCount = songs.length;

  const handleSaveName = useCallback(() => {
    if (nameValue.trim()) {
      updateProfile({ name: nameValue.trim() });
    }
    setEditingName(false);
  }, [nameValue, updateProfile]);

  const handleSelectInstrument = useCallback(
    (key: string) => {
      updateProfile({ defaultInstrument: key });
      setShowInstrumentPicker(false);
    },
    [updateProfile]
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileCard}>
        <View style={styles.avatarContainer}>
          <User color={Colors.primary} size={32} />
        </View>
        <View style={styles.profileInfo}>
          {editingName ? (
            <View style={styles.nameEditRow}>
              <TextInput
                style={styles.nameInput}
                value={nameValue}
                onChangeText={setNameValue}
                onBlur={handleSaveName}
                onSubmitEditing={handleSaveName}
                autoFocus
                selectTextOnFocus
              />
            </View>
          ) : (
            <TouchableOpacity onPress={() => setEditingName(true)}>
              <Text style={styles.profileName}>{profileData?.username || profile.name}</Text>
            </TouchableOpacity>
          )}
          <Text style={styles.profileStats}>
            {songCount} {songCount === 1 ? t.song : t.songPlural} · {folders.length} {t.folders}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t.defaultInstrument}</Text>
        <TouchableOpacity
          style={styles.instrumentRow}
          onPress={() => setShowInstrumentPicker(!showInstrumentPicker)}
        >
          <View style={styles.instrumentIcon}>
            <Music color={Colors.primary} size={18} />
          </View>
          <Text style={styles.instrumentName}>{currentInstrument.name}</Text>
          <Settings color={Colors.textMuted} size={16} />
        </TouchableOpacity>

        {showInstrumentPicker && (
          <View style={styles.instrumentGrid}>
            {INSTRUMENTS.map((inst) => (
              <TouchableOpacity
                key={inst.key}
                style={[
                  styles.instrumentOption,
                  inst.key === profile.defaultInstrument && styles.instrumentOptionActive,
                ]}
                onPress={() => handleSelectInstrument(inst.key)}
              >
                <Text
                  style={[
                    styles.instrumentOptionText,
                    inst.key === profile.defaultInstrument && styles.instrumentOptionTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {inst.shortName}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t.settings}</Text>

        <TouchableOpacity
          style={styles.settingsRow}
          onPress={() => router.push('/language')}
          activeOpacity={0.7}
          testID="language-button"
        >
          <View style={styles.settingsIcon}>
            <Globe color={Colors.primary} size={18} />
          </View>
          <Text style={styles.settingsLabel}>{t.language}</Text>
          <Text style={styles.settingsValue}>
            {language === 'nl' ? 'Nederlands' : 'English'}
          </Text>
          <ChevronRight color={Colors.textMuted} size={16} />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => {
            Alert.alert(
              t.logoutConfirmTitle,
              t.logoutConfirmMessage,
              [
                { text: t.cancel, style: 'cancel' },
                {
                  text: t.logout,
                  style: 'destructive',
                  onPress: () => void signOut(),
                },
              ]
            );
          }}
          disabled={signOutLoading}
          activeOpacity={0.7}
          testID="logout-button"
        >
          <LogOut color={Colors.error} size={18} />
          <Text style={styles.logoutText}>
            {signOutLoading ? t.loggingOut : t.logout}
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.versionText}>{t.version} 1.7</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    margin: 16,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  profileStats: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  nameEditRow: {
    marginBottom: 4,
  },
  nameInput: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
    paddingVertical: 2,
  },
  section: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginBottom: 12,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
    fontSize: 12,
  },
  instrumentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  instrumentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  instrumentName: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500' as const,
  },
  instrumentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  instrumentOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  instrumentOptionActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  instrumentOptionText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  instrumentOptionTextActive: {
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingsIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  settingsLabel: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500' as const,
  },
  settingsValue: {
    fontSize: 13,
    color: Colors.textMuted,
    marginRight: 8,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.errorMuted,
    borderRadius: 14,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 92, 0.25)',
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.error,
  },
  versionText: {
    textAlign: 'center' as const,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 24,
    marginBottom: 8,
  },
});
