import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking, Platform } from 'react-native';

export type PhotoSource = 'camera' | 'library';

export type PickPhotoOptions = Pick<
  ImagePicker.ImagePickerOptions,
  'quality' | 'allowsEditing' | 'aspect'
>;

function alertCameraBlocked(canAskAgain: boolean) {
  if (canAskAgain) {
    Alert.alert(
      'Camera access needed',
      'Allow camera access to take a photo, or choose one from your library instead.'
    );
    return;
  }

  // The OS won't show the prompt again, so the only way back is Settings.
  Alert.alert(
    'Camera access is off',
    'To take photos in Batch Journal, turn on camera access for the app in Settings. You can still choose photos from your library.',
    [
      { text: 'Not Now', style: 'cancel' },
      {
        text: 'Open Settings',
        onPress: () => {
          Linking.openSettings().catch(() =>
            console.error('Error opening settings.')
          );
        },
      },
    ]
  );
}

// Android only: if the system destroys MainActivity while a picker is open,
// Expo keeps the result as one app-wide pending result instead of resolving
// the launch, and may deliver it only after a first read has come back empty.
// A pending result carries nothing that ties it to its launch, so every
// picker launch records its destination (a journal target, or none) first,
// and a pending result is only handed to that destination when no other
// launch's result could still be on its way. Recovery is best-effort: when
// launches, recoveries and navigation overlap, a photo may be dropped, never
// misrouted.

// The recovery record. Stored, not kept in memory, so it outlives the
// activity (and the process).
const PENDING_RECORD_KEY = '@mead_corner_pending_photo_target';

interface PendingRecord {
  /** Destination of the last launch (null: not recoverable). */
  target: string | null;
  /** The last launch may still leave a pending result: it hasn't returned its
   *  result directly, and no pending result has been collected since. */
  open: boolean;
  /** An earlier launch may also still leave a pending result. Its destination
   *  is no longer recorded, so the next pending result can't be attributed. */
  orphaned: boolean;
}

const NO_RECORD: PendingRecord = { target: null, open: false, orphaned: false };

/** Recovery target for a photo picked for one batch's journal, for one user. */
export function journalPhotoTarget(uid: string, batchId: number): string {
  return `journal:${uid}:${batchId}`;
}

async function readRecord(): Promise<PendingRecord> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(PENDING_RECORD_KEY);
  } catch {
    console.warn('Failed to read photo recovery record.');
    // Unknown: assume some launch's result may still arrive, owner unknown.
    return { target: null, open: true, orphaned: true };
  }
  if (raw === null) return NO_RECORD;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingRecord>;
    return {
      target: typeof parsed.target === 'string' ? parsed.target : null,
      open: parsed.open !== false,
      orphaned: parsed.orphaned !== false,
    };
  } catch {
    return { target: null, open: true, orphaned: true };
  }
}

async function writeRecord(record: PendingRecord): Promise<boolean> {
  try {
    await AsyncStorage.setItem(PENDING_RECORD_KEY, JSON.stringify(record));
    return true;
  } catch {
    console.warn('Failed to save photo recovery record.');
    return false;
  }
}

// Reads (and so consumes) Expo's pending result. Null if nothing was pending;
// otherwise the photo's URI, or null for a cancelled or failed pick.
async function readPending(): Promise<{ uri: string | null } | null> {
  try {
    const result = await ImagePicker.getPendingResultAsync();
    if (!result) return null;
    if ('code' in result) {
      console.error('Error recovering photo.');
      return { uri: null };
    }
    return { uri: firstAssetUri(result) };
  } catch {
    console.error('Error recovering photo.');
    return null;
  }
}

// The one recovered photo waiting for its journal to claim it.
let recovered: { target: string; uri: string } | null = null;

// Every read or write of the record and the pending result runs here, one at
// a time, so a launch can't change the record between a recovery reading it
// and reading the pending result it describes.
let queue: Promise<unknown> = Promise.resolve();
function serially<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task);
  queue = next.catch(() => {});
  return next;
}

// Moves Expo's pending result, if any, into `recovered` under the target of
// the launch that produced it, and returns the record as it now stands. The
// result is kept only if it can only have come from the last launch: that
// launch is still open and no older launch's result is outstanding.
// Anything else (an untargeted launch, a launch that already returned its
// result, or a result that might be an older launch's) is dropped.
async function collectPending(): Promise<PendingRecord> {
  const record = await readRecord();
  const pending = await readPending();
  if (!pending) return record;

  if (record.open && !record.orphaned && record.target && pending.uri) {
    recovered = { target: record.target, uri: pending.uri };
  }
  // One outstanding result has now arrived. If two were (the last launch's and
  // an orphan's), it's unknown which, so one is still treated as orphaned.
  const next: PendingRecord = {
    target: record.target,
    open: false,
    orphaned: record.open && record.orphaned,
  };
  await writeRecord(next);
  return next;
}

// The pick holding the picker lock (0: none). One pick at a time, from the
// first tap until its picker settles, so a second tap can neither start a
// second picker nor replace the first one's recovery record. Expo holds its
// own picker lock until the launch settles too, so this can't leave picking
// stuck where Expo itself wouldn't.
let activePick = 0;
let pickCount = 0;

/**
 * Runs `launch` (an image picker launch, with any permission prompt before it)
 * as the only pick in progress; resolves null without running it if another
 * pick is still going. On Android it first collects a result still pending
 * from an earlier launch (that belongs to the earlier launch's target), then
 * records `target` (null for pickers whose results are never recovered, like
 * label artwork and avatars) as the owner of whatever this launch leaves
 * pending. If the earlier launch's result may still arrive, this launch's
 * pending result can't be told apart from it, so neither is recovered. If the
 * record can't be saved, it doesn't launch.
 *
 * `launch` should let a failed picker launch throw: only a launch that returns
 * is taken to have delivered its result directly.
 */
export async function withPhotoPicker<T>(
  target: string | null,
  launch: () => Promise<T>
): Promise<T | null> {
  if (activePick) return null;
  const pick = ++pickCount;
  activePick = pick;
  try {
    if (Platform.OS !== 'android') return await launch();

    const stored = await serially(async () => {
      const previous = await collectPending();
      return writeRecord({
        target,
        open: true,
        orphaned: previous.open || previous.orphaned,
      });
    });
    if (!stored) return null;

    const result = await launch();
    // The launch returned its result directly, so it leaves nothing pending.
    await serially(async () => {
      const record = await readRecord();
      await writeRecord({ ...record, open: false });
    });
    return result;
  } finally {
    if (activePick === pick) activePick = 0;
  }
}

function firstAssetUri(result: ImagePicker.ImagePickerResult): string | null {
  return !result.canceled && result.assets.length > 0 ? result.assets[0].uri : null;
}

/**
 * Takes a photo with the camera or picks one from the library and returns its
 * local URI, or null if the person cancelled or the camera can't be used.
 * Camera permission is requested first; a refusal explains how to turn it on.
 *
 * Pass a `recoveryTarget` (e.g. journalPhotoTarget) to let takePendingPhoto
 * hand the photo back to the same destination if Android destroys the app
 * while the picker is open.
 */
export async function pickPhoto(
  source: PhotoSource,
  options: PickPhotoOptions = {},
  recoveryTarget?: string
): Promise<string | null> {
  const pickerOptions: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    ...options,
  };

  if (source === 'library') {
    const uri = await withPhotoPicker(recoveryTarget ?? null, async () =>
      firstAssetUri(await ImagePicker.launchImageLibraryAsync(pickerOptions))
    );
    return uri ?? null;
  }

  try {
    const uri = await withPhotoPicker(recoveryTarget ?? null, async () => {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        alertCameraBlocked(permission.canAskAgain);
        return null;
      }
      // On Android the system may destroy MainActivity while the camera or
      // cropper is open; the capture then arrives via takePendingPhoto instead.
      // A failed launch throws out of withPhotoPicker, which then can't count
      // on it having left nothing pending.
      return firstAssetUri(await ImagePicker.launchCameraAsync(pickerOptions));
    });
    return uri ?? null;
  } catch {
    // No camera available (e.g. a simulator) or the camera app failed to open.
    console.error('Error opening camera.');
    Alert.alert(
      'Camera unavailable',
      "We couldn't open the camera. You can choose a photo from your library instead."
    );
    return null;
  }
}

/**
 * Collects a photo whose capture outlived the screen that asked for it. On
 * Android the system can destroy MainActivity while the camera, library picker
 * or cropper is open; Expo then holds the result as an app-wide pending result
 * instead of resolving the launch, and it is lost unless collected.
 *
 * Returns the photo's local URI only if it came from a launch made with this
 * same `target`, and only if `isCurrent()` still holds once it has loaded (so
 * a journal that lost focus meanwhile leaves it for the next check). A photo
 * for another batch, user or picker is left alone, and one whose launch can't
 * be told for certain (another launch started before it arrived) is dropped.
 * Each photo is handed out once.
 */
export async function takePendingPhoto(
  target: string,
  isCurrent: () => boolean = () => true
): Promise<string | null> {
  if (Platform.OS !== 'android') return null;
  await serially(collectPending);
  if (!recovered || recovered.target !== target || !isCurrent()) return null;
  const { uri } = recovered;
  recovered = null;
  return uri;
}
