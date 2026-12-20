import { checkUsernameAvailable } from '@/api/profiles';
import { useMe } from '@/hooks/useMe';
import { withPhotoPicker } from '@/utils/pickPhoto';
import { uploadErrorMessage, uploadImageToFirebase } from '@/utils/uploadImage';
import { useAppTheme } from '@/theme';
import { Section, Avatar } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { ActionButton, PreferenceSwitch } from '@/components/ui/Actions';
import { FormField } from '@/components/ui/Fields';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { useUpdateMe } from './useUpdateMe';

const USERNAME_REGEX = /^[a-z0-9_]+$/;

type UsernameStatus =
  | { state: 'idle' }
  | { state: 'invalid'; message: string }
  | { state: 'checking' }
  | { state: 'available' }
  | { state: 'taken' }
  | { state: 'error' };

function validateUsernameFormat(value: string): string | null {
  if (value.length < 3) return 'At least 3 characters';
  if (value.length > 20) return 'At most 20 characters';
  if (!USERNAME_REGEX.test(value)) return 'a-z, 0-9, underscores only';
  return null;
}

export function ProfileSettings() {
  const theme = useAppTheme();
  const { data: me } = useMe();
  const updateMeMutation = useUpdateMe();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [isProfilePublic, setIsProfilePublic] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>({ state: 'idle' });
  const [saved, setSaved] = useState(false);

  const [dirty, setDirty] = useState(false);
  function change<T>(setter: (value: T) => void) {
    return (value: T) => {
      setDirty(true);
      setSaved(false);
      setter(value);
    };
  }

  useEffect(() => {
    if (!me || dirty) return;
    setDisplayName(me.displayName ?? '');
    setUsername(me.username ?? '');
    setBio(me.bio ?? '');
    setAvatarUrl(me.avatarUrl ?? null);
    setIsProfilePublic(me.isProfilePublic ?? false);
  }, [me, dirty]);

  useEffect(() => {
    const trimmed = username.trim();
    const savedUsername = me?.username ?? '';
    if (trimmed === '' || trimmed === savedUsername) {
      setUsernameStatus({ state: 'idle' });
      return;
    }
    const formatErr = validateUsernameFormat(trimmed);
    if (formatErr) {
      setUsernameStatus({ state: 'invalid', message: formatErr });
      return;
    }
    setUsernameStatus({ state: 'checking' });
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const ok = await checkUsernameAvailable(trimmed);
        if (active) setUsernameStatus({ state: ok ? 'available' : 'taken' });
      } catch {
        if (active) setUsernameStatus({ state: 'error' });
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [username, me?.username]);

  const handlePickAvatar = async () => {
    try {
      // One picker at a time, and its pending result never reaches a journal.
      const result = await withPhotoPicker(null, () =>
        ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
        })
      );
      if (!result || result.canceled || result.assets.length === 0) return;
      setAvatarUploading(true);
      const uri = result.assets[0].uri;
      const downloadURL = await uploadImageToFirebase(uri, `${Date.now()}.jpg`, 'avatar');
      change(setAvatarUrl)(downloadURL);
    } catch (error) {
      Alert.alert('Error', uploadErrorMessage(error, 'Failed to upload avatar. Please try again.'));
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSave = () => {
    const trimmedUsername = username.trim();
    const trimmedDisplayName = displayName.trim();
    if (trimmedUsername && validateUsernameFormat(trimmedUsername)) {
      Alert.alert('Invalid username', 'Use 3-20 lowercase letters, numbers, or underscores.');
      return;
    }
    if (usernameStatus.state === 'taken') {
      Alert.alert('Username taken', 'Please choose another.');
      return;
    }
    setSaved(false);
    updateMeMutation.mutate(
      {
        displayName: trimmedDisplayName ? trimmedDisplayName : null,
        username: trimmedUsername ? trimmedUsername : null,
        bio: bio.trim().length > 0 ? bio.trim() : null,
        avatarUrl,
        isProfilePublic,
      },
      {
        onSuccess: () => {
          setDirty(false);
          setSaved(true);
        },
        onError: () =>
          Alert.alert('Error', 'Failed to save profile. The username may already be taken.'),
      }
    );
  };

  if (!me) {
    return null;
  }

  const usernameHelper = (() => {
    switch (usernameStatus.state) {
      case 'invalid':
        return { color: theme.colors.error, text: usernameStatus.message };
      case 'checking':
        return { color: theme.colors.muted, text: 'Checking…' };
      case 'available':
        return { color: theme.colors.success, text: 'Available' };
      case 'taken':
        return { color: theme.colors.error, text: 'Username taken' };
      case 'error':
        return { color: theme.colors.warning, text: 'Could not check availability' };
      default:
        return { color: theme.colors.muted, text: '3–20 lowercase letters, digits or underscores' };
    }
  })();

  const saveDisabled =
    !dirty ||
    updateMeMutation.isPending ||
    avatarUploading ||
    usernameStatus.state === 'invalid' ||
    usernameStatus.state === 'taken' ||
    usernameStatus.state === 'checking';

  return (
    <Section>
      <View style={styles.header}>
        <Icon
          name="person"
          type="material"
          size={20}
          color={theme.colors.primary}
          style={styles.icon}
        />
        <AppText style={[styles.title, { color: theme.colors.text }]}>Public profile</AppText>
      </View>

      <AppText style={[styles.description, { color: theme.colors.text }]}>
        Set a display name, username, and avatar. Your email is never shown to others.
      </AppText>

      <View style={styles.avatarRow}>
        {avatarUrl ? (
          <Avatar size={72} source={{ uri: avatarUrl }} />
        ) : (
          <Avatar
            size={72}
            title={(displayName || username || '?').charAt(0).toUpperCase()}
            style={{ backgroundColor: theme.colors.faint }}
          />
        )}
        <View style={styles.avatarActions}>
          <ActionButton
            variant="outline"
            title={avatarUrl ? 'Change avatar' : 'Upload avatar'}
            onPress={handlePickAvatar}
            disabled={avatarUploading || updateMeMutation.isPending}
            buttonStyle={styles.avatarButton}
            titleStyle={{ fontSize: 14 }}
          />
          {avatarUploading && <ActivityIndicator size="small" color={theme.colors.primary} />}
          {avatarUrl && !avatarUploading && (
            <ActionButton
              variant="clear"
              title="Remove"
              onPress={() => change(setAvatarUrl)(null)}
              disabled={updateMeMutation.isPending}
              titleStyle={{ fontSize: 13, color: theme.colors.muted }}
            />
          )}
        </View>
      </View>

      <FormField
        disabled={updateMeMutation.isPending}
        label="Display name"
        value={displayName}
        onChangeText={change<string>(setDisplayName)}
        maxLength={50}
        placeholder="Your public name"
        autoCapitalize="words"
      />

      <FormField
        disabled={updateMeMutation.isPending}
        label="Username"
        value={username}
        onChangeText={(t) => change(setUsername)(t.toLowerCase())}
        maxLength={20}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="alice"
        error={
          usernameStatus.state === 'invalid' || usernameStatus.state === 'taken'
            ? usernameHelper.text
            : undefined
        }
        hint={usernameHelper.text}
        hintStyle={{ color: usernameHelper.color }}
      />

      <FormField
        disabled={updateMeMutation.isPending}
        label="Bio"
        value={bio}
        onChangeText={change<string>(setBio)}
        maxLength={280}
        multiline
        numberOfLines={3}
        placeholder="Tell people about your meadmaking"
        hint={`${bio.length}/280`}
      />

      <View style={styles.row}>
        <AppText style={[styles.rowLabel, { color: theme.colors.text }]}>
          Make profile public
        </AppText>
        <PreferenceSwitch
          accessibilityLabel="Make profile public"
          value={isProfilePublic}
          onValueChange={change<boolean>(setIsProfilePublic)}
          disabled={updateMeMutation.isPending}
        />
      </View>
      <AppText style={[styles.rowHelper, { color: theme.colors.muted }]}>
        Show an owner badge on shared batches and make your profile visible to others
        {username ? ' at /u/' + username : ''}.
      </AppText>

      <ActionButton
        title={updateMeMutation.isPending ? 'Saving…' : 'Save profile'}
        onPress={handleSave}
        disabled={saveDisabled}
        buttonStyle={styles.saveButton}
      />
      {saved && !updateMeMutation.isPending && (
        <AppText style={[styles.savedText, { color: theme.colors.success }]}>Saved!</AppText>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    marginRight: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  avatarActions: {
    flex: 1,
    gap: 6,
  },
  avatarButton: {
    paddingHorizontal: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  rowHelper: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  saveButton: {
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  savedText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
});
