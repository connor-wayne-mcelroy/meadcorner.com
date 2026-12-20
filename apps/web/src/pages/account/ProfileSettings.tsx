import { uploadName } from '../../utils/privateUploads';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  FormHelperText,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { Person, CloudUpload } from '@mui/icons-material';
import { prepareImageUpload, uploadErrorMessage } from '../../utils/prepareUpload';
import { useMe } from '../../hooks/useMe';
import { useAuth } from '../../hooks/useAuth';
import { useUpdateMe } from './useUpdateMe';
import { checkUsernameAvailable } from '../../api/profiles';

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
  if (!USERNAME_REGEX.test(value)) return 'Lowercase letters, numbers, and underscores only';
  return null;
}

export function ProfileSettings() {
  const { data: user, isPending: userPending, error: userError } = useMe();
  const { currentUser } = useAuth();
  const { mutate: updateMe, isPending: updatePending, error: updateError } = useUpdateMe();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [isProfilePublic, setIsProfilePublic] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>({ state: 'idle' });
  const [saved, setSaved] = useState(false);

  const initial = user as
    | (typeof user & {
        displayName?: string | null;
        username?: string | null;
        bio?: string | null;
        avatarUrl?: string | null;
        isProfilePublic?: boolean;
      })
    | undefined;

  useEffect(() => {
    if (!initial) return;
    setDisplayName(initial.displayName ?? '');
    setUsername(initial.username ?? '');
    setBio(initial.bio ?? '');
    setAvatarUrl(initial.avatarUrl ?? null);
    setIsProfilePublic(initial.isProfilePublic ?? false);
  }, [initial]);

  // Debounced uniqueness check whenever username changes from the saved value.
  useEffect(() => {
    const trimmed = username.trim();
    const savedUsername = initial?.username ?? '';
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
    const timer = setTimeout(async () => {
      try {
        const ok = await checkUsernameAvailable(trimmed);
        setUsernameStatus({ state: ok ? 'available' : 'taken' });
      } catch {
        setUsernameStatus({ state: 'error' });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [username, initial?.username]);

  const handleAvatarSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!currentUser) {
      setAvatarError('You must be signed in.');
      return;
    }
    setAvatarUploading(true);
    setAvatarError(null);
    try {
      const upload = await prepareImageUpload(file);
      const { name } = uploadName(upload.type);
      const { getStorage, ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
      const storageRef = ref(
        getStorage(),
        `user_uploads/${currentUser.uid}/avatar/${name}`
      );
      const snapshot = await uploadBytes(storageRef, upload);
      const downloadURL = await getDownloadURL(snapshot.ref);
      setAvatarUrl(downloadURL);
    } catch (err) {
      setAvatarError(uploadErrorMessage(err, 'Avatar upload failed. Please try again.'));
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = () => {
    setSaved(false);
    const trimmedUsername = username.trim();
    const trimmedDisplayName = displayName.trim();

    if (trimmedUsername && validateUsernameFormat(trimmedUsername)) {
      return;
    }
    if (usernameStatus.state === 'taken' || usernameStatus.state === 'invalid') {
      return;
    }

    updateMe(
      {
        displayName: trimmedDisplayName ? trimmedDisplayName : null,
        username: trimmedUsername ? trimmedUsername : null,
        bio: bio.trim().length > 0 ? bio.trim() : null,
        avatarUrl,
        isProfilePublic,
      },
      {
        onSuccess: () => setSaved(true),
      }
    );
  };

  if (userPending) {
    return (
      <Paper
        component="section"
        square
        sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 2 }}>
          <CircularProgress size={24} sx={{ mr: 2 }} />
          <Typography>Loading profile...</Typography>
        </Box>
      </Paper>
    );
  }

  if (userError || !user) {
    return (
      <Paper
        component="section"
        square
        sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
      >
        <Alert severity="error">Failed to load profile.</Alert>
      </Paper>
    );
  }

  const usernameHelper = (() => {
    switch (usernameStatus.state) {
      case 'invalid':
        return { color: 'error.main', text: usernameStatus.message };
      case 'checking':
        return { color: 'text.secondary', text: 'Checking availability…' };
      case 'available':
        return { color: 'success.main', text: 'Available' };
      case 'taken':
        return { color: 'error.main', text: 'Username taken' };
      case 'error':
        return { color: 'warning.main', text: 'Could not check availability' };
      default:
        return { color: 'text.secondary', text: '3–20 chars: a–z, 0–9, underscore' };
    }
  })();

  const saveDisabled =
    updatePending ||
    avatarUploading ||
    usernameStatus.state === 'invalid' ||
    usernameStatus.state === 'taken' ||
    usernameStatus.state === 'checking';

  return (
    <Paper
      component="section"
      square
      sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Person sx={{ mr: 2, fontSize: 28, color: 'primary.main' }} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Public Profile
        </Typography>
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Set your display name, username, and avatar. Your email is never shown to others. Turn on
        “Make profile public” to enable a shareable profile page at /u/&lt;username&gt;.
      </Typography>

      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <Avatar src={avatarUrl ?? undefined} sx={{ width: 72, height: 72 }}>
            {(displayName || username || '?').charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleAvatarSelect}
            />
            <Button
              variant="outlined"
              startIcon={avatarUploading ? <CircularProgress size={16} /> : <CloudUpload />}
              onClick={() => fileInputRef.current?.click()}
              disabled={avatarUploading || updatePending}
            >
              {avatarUrl ? 'Change avatar' : 'Upload avatar'}
            </Button>
            {avatarUrl && (
              <Button
                size="small"
                color="inherit"
                onClick={() => setAvatarUrl(null)}
                disabled={avatarUploading || updatePending}
                sx={{ ml: 1 }}
              >
                Remove
              </Button>
            )}
            {avatarError && (
              <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'error.main' }}>
                {avatarError}
              </Typography>
            )}
          </Box>
        </Box>

        <TextField
          label="Display name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 50 } }}
          helperText="Shown on your public batches and profile."
        />

        <Box>
          <TextField
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            slotProps={{ htmlInput: { maxLength: 20 } }}
            fullWidth
          />
          <FormHelperText sx={{ color: usernameHelper.color }}>
            {usernameHelper.text}
          </FormHelperText>
        </Box>

        <TextField
          label="Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          multiline
          rows={3}
          slotProps={{ htmlInput: { maxLength: 280 } }}
          helperText={`${bio.length}/280`}
        />

        <FormControlLabel
          control={
            <Switch
              checked={isProfilePublic}
              onChange={(e) => setIsProfilePublic(e.target.checked)}
            />
          }
          label="Make profile public (show owner badge on shared batches)"
        />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button variant="contained" onClick={handleSave} disabled={saveDisabled}>
            {updatePending ? <CircularProgress size={20} /> : 'Save profile'}
          </Button>
          {saved && !updatePending && (
            <Typography variant="body2" sx={{ color: 'success.main' }}>
              Saved!
            </Typography>
          )}
        </Box>

        {updateError && (
          <Alert severity="error">
            {updateError instanceof Error ? updateError.message : 'Failed to save profile.'}
          </Alert>
        )}
      </Stack>
    </Paper>
  );
}
