import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import { X, Check, FolderOpen, Lock, Unlock } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useSongs } from '@/hooks/useSongsContext';
import { useLanguage } from '@/hooks/useLanguageContext';

export default function CreateFolderScreen() {
  const router = useRouter();
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const { songs, folders, addFolder, updateFolder, updateSong } = useSongs();
  const { t } = useLanguage();

  const editingFolder = editId ? folders.find((f) => f.id === editId) ?? null : null;

  const [name, setName] = useState(editingFolder?.name ?? '');
  const [isPublic, setIsPublic] = useState(editingFolder?.isPublic ?? false);
  const [selectedSongIds, setSelectedSongIds] = useState<Set<string>>(() => {
    if (editingFolder) {
      return new Set(songs.filter((s) => s.folderIds.includes(editingFolder.id)).map((s) => s.id));
    }
    return new Set();
  });

  const canSave = name.trim().length > 0;

  const toggleSong = useCallback((songId: string) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedSongIds((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) {
        next.delete(songId);
      } else {
        next.add(songId);
      }
      return next;
    });
  }, []);

  const handleSave = useCallback(() => {
    if (!canSave) return;

    if (editingFolder) {
      updateFolder(editingFolder.id, { name: name.trim(), isPublic });
      songs.forEach((song) => {
        if (song.folderIds.includes(editingFolder.id) && !selectedSongIds.has(song.id)) {
          updateSong(song.id, { folderIds: song.folderIds.filter((fid) => fid !== editingFolder.id) });
        }
      });
      selectedSongIds.forEach((songId) => {
        const song = songs.find((s) => s.id === songId);
        if (song && !song.folderIds.includes(editingFolder.id)) {
          updateSong(songId, { folderIds: [...song.folderIds, editingFolder.id] });
        }
      });
      console.log('[CreateFolder] Updated folder:', editingFolder.id);
    } else {
      const folderId = addFolder(name.trim(), isPublic);
      selectedSongIds.forEach((songId) => {
        const song = songs.find((s) => s.id === songId);
        if (song) {
          updateSong(songId, { folderIds: [...song.folderIds, folderId] });
        }
      });
      console.log('[CreateFolder] Created folder:', name.trim(), 'with', selectedSongIds.size, 'songs');
    }

    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    router.back();
  }, [canSave, name, isPublic, addFolder, updateFolder, selectedSongIds, updateSong, editingFolder, songs, router]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: editingFolder ? t.editFolder : t.newFolder,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
              <X color={Colors.textSecondary} size={22} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity onPress={handleSave} disabled={!canSave} hitSlop={8}>
              <Text style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}>{editingFolder ? t.update : t.save}</Text>
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.folderName}</Text>
          <View style={styles.inputContainer}>
            <FolderOpen color={Colors.textMuted} size={18} />
            <TextInput
              style={styles.textInput}
              placeholder={t.enterFolderName}
              placeholderTextColor={Colors.textMuted}
              value={name}
              onChangeText={setName}
              autoFocus
              testID="folder-name-input"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.visibility}</Text>
          <TouchableOpacity
            style={[styles.visibilityToggle, isPublic && styles.visibilityTogglePublic]}
            onPress={() => {
              setIsPublic((v) => !v);
              if (Platform.OS !== 'web') {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
            }}
            activeOpacity={0.7}
            testID="folder-visibility-toggle"
          >
            {isPublic ? (
              <Unlock color={Colors.success} size={18} />
            ) : (
              <Lock color={Colors.textMuted} size={18} />
            )}
            <Text style={[styles.visibilityText, isPublic && styles.visibilityTextPublic]}>
              {isPublic ? t.visibleToEveryone : t.onlyForYou}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.selectSongs}</Text>
          {songs.length === 0 ? (
            <View style={styles.emptySongs}>
              <Text style={styles.emptySongsText}>{t.noSongsAvailableYet}</Text>
            </View>
          ) : (
            <View style={styles.songsList}>
              {songs.map((song) => {
                const isSelected = selectedSongIds.has(song.id);
                return (
                  <TouchableOpacity
                    key={song.id}
                    style={[styles.songItem, isSelected && styles.songItemSelected]}
                    onPress={() => toggleSong(song.id)}
                    activeOpacity={0.7}
                    testID={`song-select-${song.id}`}
                  >
                    <View style={styles.songInfo}>
                      <Text style={styles.songTitle} numberOfLines={1}>{song.title}</Text>
                      {song.artist ? (
                        <Text style={styles.songArtist} numberOfLines={1}>{song.artist}</Text>
                      ) : null}
                    </View>
                    <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                      {isSelected && <Check color={Colors.white} size={14} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  saveButton: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600' as const,
  },
  saveButtonDisabled: {
    opacity: 0.35,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  inputContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: Colors.text,
  },
  emptySongs: {
    paddingVertical: 30,
    alignItems: 'center' as const,
  },
  emptySongsText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  songsList: {
    gap: 6,
  },
  songItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  songItemSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  songInfo: {
    flex: 1,
    marginRight: 12,
  },
  songTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  songArtist: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  checkboxSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  visibilityToggle: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  visibilityTogglePublic: {
    borderColor: Colors.success,
    backgroundColor: Colors.successMuted,
  },
  visibilityText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  visibilityTextPublic: {
    color: Colors.success,
  },
});
