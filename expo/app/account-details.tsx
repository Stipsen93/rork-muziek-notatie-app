import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Stack } from 'expo-router';
import {
  User,
  Mail,
  AtSign,
  X,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/hooks/useAuthContext';
import { useLanguage } from '@/hooks/useLanguageContext';

export default function AccountDetailsScreen() {
  const router = useRouter();
  const {
    profileData,
    updateProfileData,
    deleteAccount,
    updateProfileLoading,
    deleteAccountLoading,
  } = useAuth();
  const { t } = useLanguage();

  const [isEditing, setIsEditing] = useState(false);
  const [editUsername, setEditUsername] = useState(profileData?.username ?? '');
  const [editFirstName, setEditFirstName] = useState(profileData?.first_name ?? '');
  const [editLastName, setEditLastName] = useState(profileData?.last_name ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const startEditing = useCallback(() => {
    setEditUsername(profileData?.username ?? '');
    setEditFirstName(profileData?.first_name ?? '');
    setEditLastName(profileData?.last_name ?? '');
    setErrors({});
    setIsEditing(true);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [profileData]);

  const cancelEditing = useCallback(() => {
    setIsEditing(false);
    setErrors({});
  }, []);

  const handleSave = useCallback(async () => {
    const newErrors: Record<string, string> = {};
    if (!editUsername.trim()) newErrors.username = t.usernameRequired;
    else if (editUsername.trim().length < 3) newErrors.username = t.usernameMinLength;
    if (!editFirstName.trim()) newErrors.firstName = t.firstNameRequired;
    if (!editLastName.trim()) newErrors.lastName = t.lastNameRequired;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      return;
    }

    try {
      await updateProfileData({
        username: editUsername.trim(),
        first_name: editFirstName.trim(),
        last_name: editLastName.trim(),
      });
      setIsEditing(false);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Alert.alert(t.profileUpdated, t.profileUpdatedMessage);
      console.log('[AccountDetails] Profile updated successfully');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : t.somethingWentWrong;
      if (message === 'USERNAME_TAKEN') {
        setErrors({ username: t.usernameAlreadyTaken });
      } else {
        Alert.alert(t.error, message);
      }
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      console.log('[AccountDetails] Save error:', error);
    }
  }, [editUsername, editFirstName, editLastName, updateProfileData, t]);

  const confirmFinalDelete = useCallback((deleteSongs: boolean) => {
    Alert.alert(
      t.deleteConfirm4Title,
      t.deleteConfirm4Message,
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.confirmDelete,
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount(deleteSongs);
              if (Platform.OS !== 'web') {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }
              console.log('[AccountDetails] Account deleted, deleteSongs:', deleteSongs);
            } catch (error: unknown) {
              const message = error instanceof Error ? error.message : t.somethingWentWrong;
              Alert.alert(t.error, message);
              console.log('[AccountDetails] Delete error:', error);
            }
          },
        },
      ]
    );
  }, [deleteAccount, t]);

  const handleDeleteAccount = useCallback(() => {
    Alert.alert(
      t.deleteConfirm1Title,
      t.deleteConfirm1Message,
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.confirmDelete,
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              t.deleteConfirm2Title,
              t.deleteConfirm2Message,
              [
                { text: t.cancel, style: 'cancel' },
                {
                  text: t.confirmDelete,
                  style: 'destructive',
                  onPress: () => {
                    Alert.alert(
                      t.deleteConfirm3Title,
                      t.deleteConfirm3Message,
                      [
                        { text: t.cancel, style: 'cancel' },
                        {
                          text: t.keepSongsInDatabase,
                          onPress: () => confirmFinalDelete(false),
                        },
                        {
                          text: t.deleteSongsToo,
                          style: 'destructive',
                          onPress: () => confirmFinalDelete(true),
                        },
                      ]
                    );
                  },
                },
              ]
            );
          },
        },
      ]
    );
  }, [t, confirmFinalDelete]);

  return (
    <>
      <Stack.Screen
        options={{
          title: t.accountDetails,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
              <X color={Colors.textSecondary} size={22} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.avatarSection}>
          <View style={styles.avatarCircle}>
            <User color={Colors.primary} size={40} />
          </View>
          <Text style={styles.displayName}>
            {profileData?.username ?? '—'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.userDetails}</Text>

          <View style={styles.fieldRow}>
            <View style={styles.fieldIcon}>
              <AtSign size={16} color={Colors.primary} />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>{t.username}</Text>
              {isEditing ? (
                <View>
                  <TextInput
                    style={[styles.fieldInput, errors.username ? styles.fieldInputError : null]}
                    value={editUsername}
                    onChangeText={(text) => {
                      setEditUsername(text);
                      if (errors.username) {
                        setErrors((prev) => { const n = { ...prev }; delete n.username; return n; });
                      }
                    }}
                    autoCapitalize="none"
                    editable={!updateProfileLoading}
                    testID="edit-username"
                  />
                  {errors.username ? <Text style={styles.errorText}>{errors.username}</Text> : null}
                </View>
              ) : (
                <Text style={styles.fieldValue}>{profileData?.username ?? '—'}</Text>
              )}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldRow}>
            <View style={styles.fieldIcon}>
              <User size={16} color={Colors.primary} />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>{t.firstName}</Text>
              {isEditing ? (
                <View>
                  <TextInput
                    style={[styles.fieldInput, errors.firstName ? styles.fieldInputError : null]}
                    value={editFirstName}
                    onChangeText={(text) => {
                      setEditFirstName(text);
                      if (errors.firstName) {
                        setErrors((prev) => { const n = { ...prev }; delete n.firstName; return n; });
                      }
                    }}
                    autoCapitalize="words"
                    editable={!updateProfileLoading}
                    testID="edit-firstname"
                  />
                  {errors.firstName ? <Text style={styles.errorText}>{errors.firstName}</Text> : null}
                </View>
              ) : (
                <Text style={styles.fieldValue}>{profileData?.first_name ?? '—'}</Text>
              )}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldRow}>
            <View style={styles.fieldIcon}>
              <User size={16} color={Colors.primary} />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>{t.lastName}</Text>
              {isEditing ? (
                <View>
                  <TextInput
                    style={[styles.fieldInput, errors.lastName ? styles.fieldInputError : null]}
                    value={editLastName}
                    onChangeText={(text) => {
                      setEditLastName(text);
                      if (errors.lastName) {
                        setErrors((prev) => { const n = { ...prev }; delete n.lastName; return n; });
                      }
                    }}
                    autoCapitalize="words"
                    editable={!updateProfileLoading}
                    testID="edit-lastname"
                  />
                  {errors.lastName ? <Text style={styles.errorText}>{errors.lastName}</Text> : null}
                </View>
              ) : (
                <Text style={styles.fieldValue}>{profileData?.last_name ?? '—'}</Text>
              )}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldRow}>
            <View style={styles.fieldIcon}>
              <Mail size={16} color={Colors.primary} />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>{t.email}</Text>
              <Text style={styles.fieldValue}>{profileData?.email ?? '—'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.buttonsSection}>
          {isEditing ? (
            <>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={() => void handleSave()}
                disabled={updateProfileLoading}
                activeOpacity={0.7}
                testID="save-profile-btn"
              >
                {updateProfileLoading ? (
                  <ActivityIndicator color={Colors.white} size="small" />
                ) : (
                  <>
                    <Pencil size={18} color={Colors.white} />
                    <Text style={styles.saveButtonText}>{t.saveChanges}</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={cancelEditing}
                disabled={updateProfileLoading}
                activeOpacity={0.7}
                testID="cancel-edit-btn"
              >
                <Text style={styles.cancelButtonText}>{t.cancelEdit}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={styles.editButton}
                onPress={startEditing}
                activeOpacity={0.7}
                testID="edit-profile-btn"
              >
                <Pencil size={18} color={Colors.white} />
                <Text style={styles.editButtonText}>{t.editProfile}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={handleDeleteAccount}
                disabled={deleteAccountLoading}
                activeOpacity={0.7}
                testID="delete-account-btn"
              >
                {deleteAccountLoading ? (
                  <ActivityIndicator color={Colors.error} size="small" />
                ) : (
                  <>
                    <Trash2 size={18} color={Colors.error} />
                    <Text style={styles.deleteButtonText}>{t.deleteAccount}</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={{ height: 60 }} />
      </ScrollView>
    </>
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
  avatarSection: {
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 24,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 2,
    borderColor: 'rgba(224, 145, 69, 0.3)',
  },
  displayName: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  card: {
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
    marginBottom: 16,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  fieldIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  fieldContent: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 4,
    fontWeight: '500' as const,
  },
  fieldValue: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '500' as const,
  },
  fieldInput: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '500' as const,
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  fieldInputError: {
    borderColor: Colors.error,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
    marginLeft: 44,
  },
  buttonsSection: {
    marginHorizontal: 16,
    marginTop: 24,
    gap: 12,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  editButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.white,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.success,
    borderRadius: 14,
    paddingVertical: 16,
    shadowColor: Colors.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.white,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  deleteButton: {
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
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.error,
  },
});
