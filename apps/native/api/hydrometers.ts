import type { InferResponseType } from 'hono/client';
import { batchesClient, ensureOk, hydrometersClient } from './honoClient';

export type Hydrometer = InferResponseType<typeof hydrometersClient.index.$get, 200>[number];
export type HydrometerSetup = InferResponseType<typeof hydrometersClient.setup.$get, 200>;
export type BatchHydrometerReadings = InferResponseType<
  (typeof batchesClient)[':batchId']['hydrometer-readings']['$get'],
  200
>;
export type BatchHydrometerAttachment = BatchHydrometerReadings['attachments'][number];
export type BatchHydrometerJournal = InferResponseType<
  (typeof batchesClient)[':batchId']['hydrometer-journal']['$get'],
  200
>;
export type BatchHydrometerJournalAttachment = BatchHydrometerJournal['attachments'][number];
export type BackfillPreview = InferResponseType<
  (typeof hydrometersClient)[':id{[0-9]+}']['attach-preview']['$get'],
  200
>;

export async function getHydrometers(): Promise<Hydrometer[]> {
  const res = await hydrometersClient.index.$get();
  await ensureOk(res, `Failed to load hydrometers: ${res.status}`);
  return (await res.json()) as Hydrometer[];
}

// Creates the account's ingest token on first call; never rotates it.
export async function getHydrometerSetup(): Promise<HydrometerSetup> {
  const res = await hydrometersClient.setup.$get();
  await ensureOk(res, `Failed to load hydrometer setup: ${res.status}`);
  return (await res.json()) as HydrometerSetup;
}

export async function rotateIngestToken(): Promise<HydrometerSetup> {
  const res = await hydrometersClient['ingest-token'].rotate.$post();
  await ensureOk(res, `Failed to create a new URL: ${res.status}`);
  return (await res.json()) as HydrometerSetup;
}

export async function renameHydrometer(id: number, name: string): Promise<void> {
  const res = await hydrometersClient[':id{[0-9]+}'].$patch({ param: { id: String(id) }, json: { name } });
  await ensureOk(res, `Failed to rename hydrometer: ${res.status}`);
}

export async function archiveHydrometer(id: number): Promise<void> {
  const res = await hydrometersClient[':id{[0-9]+}'].archive.$post({ param: { id: String(id) } });
  await ensureOk(res, `Failed to archive hydrometer: ${res.status}`);
}

export async function restoreHydrometer(id: number): Promise<void> {
  const res = await hydrometersClient[':id{[0-9]+}'].restore.$post({ param: { id: String(id) } });
  await ensureOk(res, `Failed to restore hydrometer: ${res.status}`);
}

export async function getBatchHydrometerReadings(batchId: number, maxPoints = 120): Promise<BatchHydrometerReadings> {
  const res = await batchesClient[':batchId']['hydrometer-readings'].$get({
    param: { batchId: String(batchId) },
    query: { maxPoints: String(maxPoints) },
  });
  await ensureOk(res, `Failed to load hydrometer readings: ${res.status}`);
  return (await res.json()) as BatchHydrometerReadings;
}

// Attach, detach and backfill history for the Journal; no readings.
export async function getBatchHydrometerJournal(batchId: number): Promise<BatchHydrometerJournal> {
  const res = await batchesClient[':batchId']['hydrometer-journal'].$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to load hydrometer history: ${res.status}`);
  return (await res.json()) as BatchHydrometerJournal;
}

export async function previewBackfill(hydrometerId: number, backfillFrom: string): Promise<BackfillPreview> {
  const res = await hydrometersClient[':id{[0-9]+}']['attach-preview'].$get({
    param: { id: String(hydrometerId) },
    query: { backfillFrom },
  });
  await ensureOk(res, `Failed to preview earlier readings: ${res.status}`);
  return (await res.json()) as BackfillPreview;
}

export async function attachHydrometer(hydrometerId: number, batchId: number, backfillFrom?: string): Promise<void> {
  const res = await hydrometersClient[':id{[0-9]+}'].attach.$post({
    param: { id: String(hydrometerId) },
    json: backfillFrom ? { batchId, backfillFrom } : { batchId },
  });
  await ensureOk(res, `Failed to attach hydrometer: ${res.status}`);
}

// Pass the attachment the user is looking at: the API refuses if the
// hydrometer has since moved, instead of detaching some other batch.
export async function detachHydrometer(hydrometerId: number, attachmentId: number): Promise<void> {
  const res = await hydrometersClient[':id{[0-9]+}'].detach.$post({
    param: { id: String(hydrometerId) },
    query: { attachmentId: String(attachmentId) },
  });
  await ensureOk(res, `Failed to detach hydrometer: ${res.status}`);
}

export async function calibrateAttachment(attachmentId: number, referenceGravity: number, at: string): Promise<void> {
  const res = await hydrometersClient.attachments[':attachmentId{[0-9]+}'].calibrate.$post({
    param: { attachmentId: String(attachmentId) },
    json: { referenceGravity, at },
  });
  await ensureOk(res, `Failed to calibrate: ${res.status}`);
}
