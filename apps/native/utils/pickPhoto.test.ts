import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking, Platform } from 'react-native';
import { journalPhotoTarget, pickPhoto, takePendingPhoto, withPhotoPicker } from './pickPhoto';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  getPendingResultAsync: jest.fn(),
}));

const picker = ImagePicker as jest.Mocked<typeof ImagePicker>;

const picked = (uri: string) =>
  ({ canceled: false, assets: [{ uri }] }) as unknown as ImagePicker.ImagePickerResult;
const cancelled = { canceled: true, assets: null } as ImagePicker.ImagePickerResult;
const permission = (granted: boolean, canAskAgain: boolean) =>
  ({ granted, canAskAgain }) as ImagePicker.CameraPermissionResponse;

describe('pickPhoto', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('returns the library photo without asking for camera access', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(picked('file:///library.jpg'));

    await expect(pickPhoto('library', { quality: 0.4 })).resolves.toBe('file:///library.jpg');
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      quality: 0.4,
    });
    expect(picker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  });

  it('returns null when the person cancels', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(cancelled);
    await expect(pickPhoto('library')).resolves.toBeNull();
  });

  it('asks for camera access, then returns the captured photo', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue(permission(true, true));
    picker.launchCameraAsync.mockResolvedValue(picked('file:///camera.jpg'));

    await expect(pickPhoto('camera', { allowsEditing: true })).resolves.toBe('file:///camera.jpg');
    expect(picker.launchCameraAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      allowsEditing: true,
    });
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('offers Settings when camera access is permanently denied', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue(permission(false, false));
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);

    await expect(pickPhoto('camera')).resolves.toBeNull();
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();

    const buttons = alertSpy.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    expect(alertSpy.mock.calls[0][0]).toBe('Camera access is off');
    buttons.find((b) => b.text === 'Open Settings')?.onPress?.();
    expect(openSettings).toHaveBeenCalled();
  });

  it('explains without a Settings link when the prompt can be shown again', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue(permission(false, true));

    await expect(pickPhoto('camera')).resolves.toBeNull();
    expect(alertSpy).toHaveBeenCalledWith('Camera access needed', expect.any(String));
  });

  it('reports a camera that fails to open', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue(permission(true, true));
    picker.launchCameraAsync.mockRejectedValue(new Error('Camera not available on simulator'));

    await expect(pickPhoto('camera')).resolves.toBeNull();
    expect(alertSpy).toHaveBeenCalledWith('Camera unavailable', expect.any(String));
  });
});

describe('takePendingPhoto', () => {
  const target = journalPhotoTarget('user-1', 7);
  const pendingKey = '@mead_corner_pending_photo_target';

  beforeEach(async () => {
    jest.clearAllMocks();
    picker.getPendingResultAsync.mockReset();
    await AsyncStorage.clear();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.replaceProperty(Platform, 'OS', 'android');
    picker.requestCameraPermissionsAsync.mockResolvedValue(permission(true, true));
    picker.launchCameraAsync.mockResolvedValue(cancelled);
    picker.launchImageLibraryAsync.mockResolvedValue(cancelled);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Like Expo, a pending result is handed out once and then cleared.
  const setPending = (result: Awaited<ReturnType<typeof ImagePicker.getPendingResultAsync>>) =>
    picker.getPendingResultAsync.mockResolvedValueOnce(result);

  // Android destroys the activity mid-pick: the launch never returns its
  // result (modelled as a failed launch) and the photo waits as a pending
  // result, or, with `uri` null, hasn't been delivered yet.
  async function interruptedPick(
    launchTarget?: string,
    uri: string | null = 'file:///pending.jpg'
  ) {
    picker.launchCameraAsync.mockRejectedValueOnce(new Error('activity destroyed'));
    await pickPhoto('camera', {}, launchTarget);
    picker.getPendingResultAsync.mockClear();
    if (uri) setPending(picked(uri));
  }

  const storedRecord = async () => JSON.parse((await AsyncStorage.getItem(pendingKey))!);

  it('returns the pending capture to the journal that launched it, once', async () => {
    await interruptedPick(target);

    await expect(takePendingPhoto(target)).resolves.toBe('file:///pending.jpg');
    await expect(takePendingPhoto(target)).resolves.toBeNull();
  });

  it('ignores pending results from pickers launched without a target', async () => {
    await interruptedPick(undefined, 'file:///other.jpg');
    await expect(takePendingPhoto(target)).resolves.toBeNull();
  });

  it('ignores an interrupted label or avatar pick after a cancelled journal pick', async () => {
    await pickPhoto('camera', {}, target); // cancelled, target left behind
    // Label or avatar picker, interrupted.
    await expect(
      withPhotoPicker(null, async () => {
        setPending(picked('file:///label.jpg'));
        throw new Error('activity destroyed');
      })
    ).rejects.toThrow();

    await expect(takePendingPhoto(target)).resolves.toBeNull();
  });

  it('keeps the target after an early empty read, so a later check finds the photo', async () => {
    await interruptedPick(target, null);
    await expect(takePendingPhoto(target)).resolves.toBeNull(); // result not delivered yet
    setPending(picked('file:///late.jpg'));

    await expect(takePendingPhoto(target)).resolves.toBe('file:///late.jpg');
  });

  it('sets a pending photo aside for its journal before another launch', async () => {
    // Batch 7's capture is pending when the person opens and cancels a
    // picker in batch 8.
    await interruptedPick(target);
    const otherBatch = journalPhotoTarget('user-1', 8);
    await pickPhoto('library', {}, otherBatch);

    await expect(takePendingPhoto(otherBatch)).resolves.toBeNull();
    await expect(takePendingPhoto(target)).resolves.toBe('file:///pending.jpg');
  });

  it('never gives a late result to a journal launched before it arrived', async () => {
    // Batch 7's pick is interrupted and its result isn't delivered by the
    // first check; meanwhile the person opens (and cancels) a picker in batch 8.
    await interruptedPick(target, null);
    await expect(takePendingPhoto(target)).resolves.toBeNull();
    const otherBatch = journalPhotoTarget('user-1', 8);
    await pickPhoto('library', {}, otherBatch);

    // Batch 7's photo arrives now. It could only be told apart from batch 8's
    // by its launch, which Expo doesn't say, so nobody gets it.
    setPending(picked('file:///batch7.jpg'));
    await expect(takePendingPhoto(otherBatch)).resolves.toBeNull();
    await expect(takePendingPhoto(target)).resolves.toBeNull();

    // With the orphaned result collected, recovery works again.
    await interruptedPick(otherBatch, 'file:///batch8.jpg');
    await expect(takePendingPhoto(otherBatch)).resolves.toBe('file:///batch8.jpg');
  });

  it('drops a pending result when the newer launch was interrupted too', async () => {
    await interruptedPick(target, null);
    const otherBatch = journalPhotoTarget('user-1', 8);
    await interruptedPick(otherBatch, 'file:///batch7-or-8.jpg');

    await expect(takePendingPhoto(otherBatch)).resolves.toBeNull();
    await expect(takePendingPhoto(target)).resolves.toBeNull();
  });

  it('never gives a late label or avatar result to a later journal launch', async () => {
    await expect(
      withPhotoPicker(null, async () => {
        throw new Error('activity destroyed');
      })
    ).rejects.toThrow();
    await pickPhoto('library', {}, target); // cancelled

    setPending(picked('file:///label.jpg'));
    await expect(takePendingPhoto(target)).resolves.toBeNull();
  });

  it('drops an untargeted pending result before a journal launch', async () => {
    await interruptedPick(undefined, 'file:///label.jpg');
    await pickPhoto('camera', {}, target); // cancelled

    await expect(takePendingPhoto(target)).resolves.toBeNull();
  });

  it("allows one pick at a time, keeping the first pick's target", async () => {
    let finishAvatar!: () => void;
    const avatarPick = withPhotoPicker(
      null,
      () => new Promise<string>((resolve) => (finishAvatar = () => resolve('avatar')))
    );

    // A second tap while the avatar picker is open neither launches nor
    // replaces the target.
    await expect(pickPhoto('library', {}, target)).resolves.toBeNull();
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await storedRecord()).target).toBeNull();

    finishAvatar();
    await expect(avatarPick).resolves.toBe('avatar');

    // Free again once the first picker settles.
    await pickPhoto('library', {}, target);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
    expect((await storedRecord()).target).toBe(target);
  });

  it("does not launch when the recovery record can't be saved", async () => {
    await pickPhoto('camera', {}, target); // target saved
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    picker.launchImageLibraryAsync.mockClear();

    await expect(pickPhoto('library', {}, journalPhotoTarget('user-1', 8))).resolves.toBeNull();
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
    expect((await storedRecord()).target).toBe(target);
  });

  it('leaves the photo for the next check when the journal lost focus while it loaded', async () => {
    await interruptedPick(target);

    // The first check finishes after the tab lost focus; a newer one claims it.
    const stale = takePendingPhoto(target, () => false);
    const current = takePendingPhoto(target);
    await expect(stale).resolves.toBeNull();
    await expect(current).resolves.toBe('file:///pending.jpg');
    await expect(takePendingPhoto(target)).resolves.toBeNull();
  });

  it('keeps a recovered photo for its own journal only', async () => {
    await interruptedPick(target);
    await expect(takePendingPhoto(journalPhotoTarget('user-1', 8))).resolves.toBeNull();
    await expect(takePendingPhoto(journalPhotoTarget('user-2', 7))).resolves.toBeNull();

    await expect(takePendingPhoto(target)).resolves.toBe('file:///pending.jpg');
  });

  it('returns null when nothing is pending, it was cancelled, or it failed', async () => {
    for (const pending of [cancelled, { code: 'ERR', message: 'failed' }, null]) {
      await interruptedPick(target, null);
      setPending(pending);
      await expect(takePendingPhoto(target)).resolves.toBeNull();
    }

    await interruptedPick(target, null);
    picker.getPendingResultAsync.mockRejectedValueOnce(new Error('boom'));
    await expect(takePendingPhoto(target)).resolves.toBeNull();
  });

  it('does nothing outside Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await interruptedPick(target);

    await expect(takePendingPhoto(target)).resolves.toBeNull();
    expect(picker.getPendingResultAsync).not.toHaveBeenCalled();
    expect(await AsyncStorage.getItem(pendingKey)).toBeNull();
  });
});
