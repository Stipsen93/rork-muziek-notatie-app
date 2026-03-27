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
  FolderPlus,
  Folder,
  Globe,
  Lock,
  ChevronRight,
  Music,
  Trash2,
  Settings,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useSongs } from '@/hooks/useSongsContext';
import { useAuth } from '@/hooks/useAuthContext';
import { getInstrument, INSTRUMENTS } from '@/constants/instruments';
import { LogOut } from 'lucide-react-native';

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, folders, songs, updateProfile, deleteFolder } = useSongs();
  const { profileData, signOut, signOutLoading } = useAuth();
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

  const handleDeleteFolder = useCallback(
    (folderId: string, folderName: string) => {
      Alert.alert(
        'Delete Folder',
        `Delete "${folderName}"? Songs in this folder won't be deleted.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deleteFolder(folderId),
          },
        ]
      );
    },
    [deleteFolder]
  );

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
            {songCount} songs · {folders.length} folders
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Default Instrument</Text>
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
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Folders</Text>
          <TouchableOpacity
            style={styles.addFolderButton}
            onPress={() => router.push('/create-folder')}
          >
            <FolderPlus color={Colors.primary} size={18} />
            <Text style={styles.addFolderText}>New</Text>
          </TouchableOpacity>
        </View>

        {folders.length === 0 ? (
          <View style={styles.emptyFolders}>
            <Folder color={Colors.textMuted} size={24} />
            <Text style={styles.emptyFoldersText}>
              Create folders to organize your songs
            </Text>
          </View>
        ) : (
          folders.map((folder) => {
            const folderSongs = songs.filter((s) => s.folderIds.includes(folder.id));
            return (
              <View key={folder.id} style={styles.folderCard}>
                <TouchableOpacity
                  style={styles.folderContent}
                  onPress={() => router.push(`/folder/${folder.id}`)}
                  activeOpacity={0.7}
                >
                  <View style={styles.folderIconContainer}>
                    {folder.isPublic ? (
                      <Globe color={Colors.success} size={18} />
                    ) : (
                      <Lock color={Colors.textMuted} size={18} />
                    )}
                  </View>
                  <View style={styles.folderInfo}>
                    <Text style={styles.folderName}>{folder.name}</Text>
                    <Text style={styles.folderMeta}>
                      {folderSongs.length} songs · {folder.isPublic ? 'Public' : 'Private'}
                    </Text>
                  </View>
                  <ChevronRight color={Colors.textMuted} size={16} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteFolder(folder.id, folder.name)}
                >
                  <Trash2 color={Colors.error} size={16} />
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => {
            Alert.alert(
              'Uitloggen',
              'Weet je zeker dat je wilt uitloggen?',
              [
                { text: 'Annuleren', style: 'cancel' },
                {
                  text: 'Uitloggen',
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
            {signOutLoading ? 'Uitloggen...' : 'Uitloggen'}
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.versionText}>Versie 1.5</Text>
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
  addFolderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addFolderText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  emptyFolders: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  emptyFoldersText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  folderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  folderContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  folderIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  folderInfo: {
    flex: 1,
  },
  folderName: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  folderMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  deleteButton: {
    padding: 14,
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
