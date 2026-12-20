import { and, asc, eq, isNull, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import {
  batchComments, batchIngredients, batchLikes, batchPhotos, bottlings, carbonationTypes, fermentationReadings,
  hydrometerAttachments, hydrometerReadings, hydrometers, ingredientCategories, ingredients, meadBatches, notes,
  nutrientAdditions, phReadings, reminders, stepFeeds, tagSets, tags, tastingNotes, temperatureReadings, units,
  users,
} from '../../db/schema.js';
import { roundTo } from '../hydrometers/common.js';
import { readingPages } from './readingPages.js';
import { inSnapshot, type SnapshotDb } from './snapshot.js';

// Full-account JSON backup: everything the user owns, as one document.
//
// Every query names its columns. Nothing here selects whole rows, so a column
// added later (a token, a secret) never reaches an export until someone adds
// it on purpose. Left out deliberately: hydrometer ingest tokens, raw device
// payloads, Magic Tag tokens (each one is the capability to post a review),
// and other users' data beyond the ids of batches the user commented on or
// liked. Photos are exported as their URLs.
//
// Everything is read in one REPEATABLE READ snapshot (see snapshot.ts), so a
// hydrometer backfill committing mid-export can't make readings vanish from
// both a batch's attachment and its hydrometer's unattached readings.
//
// Recipe ingredients and additions carry the ingredient's id beside its name
// and category: two custom ingredients can share both. The id matches
// customIngredients[].id for the user's own ingredients.
//
// Bump the version when a field is renamed or removed, or its meaning changes.
// Adding fields doesn't need a bump.
export const ACCOUNT_EXPORT_SCHEMA_VERSION = 1;

function groupByBatch<T extends { batchId: number }>(rows: T[]): Map<number, Omit<T, 'batchId'>[]> {
  const grouped = new Map<number, Omit<T, 'batchId'>[]>();
  for (const { batchId, ...rest } of rows) {
    const list = grouped.get(batchId) ?? [];
    list.push(rest);
    grouped.set(batchId, list);
  }
  return grouped;
}

// JSON for `value` with the object left open, ready for more keys.
function openObject(value: Record<string, unknown>): string {
  const json = JSON.stringify(value);
  return json.length > 2 ? `${json.slice(0, -1)},` : '{';
}

// Emits `[...]` of the readings for one attachment, or a hydrometer's
// unattached readings, oldest first, one page per chunk.
async function* readingsArray(tx: SnapshotDb, where: SQL, gravityOffset: number) {
  yield '[';
  let first = true;
  for await (const page of readingPages(tx, where)) {
    const json = JSON.stringify(page.map((r) => ({
      recordedAt: r.recordedAt,
      specificGravity: roundTo(r.specificGravityRaw + gravityOffset, 4),
      specificGravityRaw: r.specificGravityRaw,
      temperatureC: r.temperatureC,
      battery: r.battery,
      rssi: r.rssi,
    }))).slice(1, -1);
    yield first ? json : `,${json}`;
    first = false;
  }
  yield ']';
}

async function loadAccount(tx: SnapshotDb, userId: string) {
  const ownBatch = eq(meadBatches.userId, userId);
  const volumeUnits = alias(units, 'volume_units');

  const [
    [profile], batchRows, recipeRows, gravityRows, temperatureRows, phRows, feedRows, additionRows, tastingRows,
    noteRows, bottlingRows, photoRows, reminderRows, attachmentRows, hydrometerRows, customIngredients, tagSetRows,
    tagRows, commentRows, likeRows,
  ] = await Promise.all([
    tx.select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      username: users.username,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      isProfilePublic: users.isProfilePublic,
      emailLikesEnabled: users.emailLikesEnabled,
      emailCommentsEnabled: users.emailCommentsEnabled,
      preferredVolumeUnit: units.abbreviation,
      lastLoginAt: users.lastLoginAt,
    })
      .from(users)
      .leftJoin(units, eq(units.id, users.preferredVolumeUnitId))
      .where(eq(users.id, userId)),
    tx.select({
      id: meadBatches.id,
      name: meadBatches.name,
      description: meadBatches.description,
      gallons: meadBatches.gallons,
      preferredVolumeUnit: units.abbreviation,
      color: meadBatches.color,
      startDate: meadBatches.startDate,
      fermentationCompleted: meadBatches.fermentationCompleted,
      fermentationCompletedAt: meadBatches.fermentationCompletedAt,
      recipeInstructions: meadBatches.recipeInstructions,
      labelUrl: meadBatches.labelUrl,
      isPublic: meadBatches.isPublic,
      showInCommunity: meadBatches.showInCommunity,
      publicViewCount: meadBatches.publicViewCount,
      publicImportCount: meadBatches.publicImportCount,
      createdAt: meadBatches.createdAt,
      updatedAt: meadBatches.updatedAt,
    })
      .from(meadBatches)
      .leftJoin(units, eq(units.id, meadBatches.preferredVolumeUnitId))
      .where(ownBatch)
      .orderBy(asc(meadBatches.createdAt), asc(meadBatches.id)),
    tx.select({
      batchId: batchIngredients.batchId,
      id: batchIngredients.id,
      ingredientId: batchIngredients.ingredientId,
      ingredient: ingredients.name,
      category: ingredientCategories.name,
      amount: batchIngredients.amount,
      unit: units.abbreviation,
      notes: batchIngredients.notes,
    })
      .from(batchIngredients)
      .innerJoin(meadBatches, eq(meadBatches.id, batchIngredients.batchId))
      .innerJoin(ingredients, eq(ingredients.id, batchIngredients.ingredientId))
      .innerJoin(ingredientCategories, eq(ingredientCategories.id, ingredients.categoryId))
      .innerJoin(units, eq(units.id, batchIngredients.unitId))
      .where(ownBatch)
      .orderBy(asc(batchIngredients.id)),
    tx.select({
      batchId: fermentationReadings.batchId,
      id: fermentationReadings.id,
      date: fermentationReadings.date,
      specificGravity: fermentationReadings.specificGravity,
      isFinal: fermentationReadings.isFinal,
      notes: fermentationReadings.notes,
    })
      .from(fermentationReadings)
      .innerJoin(meadBatches, eq(meadBatches.id, fermentationReadings.batchId))
      .where(ownBatch)
      .orderBy(asc(fermentationReadings.date), asc(fermentationReadings.id)),
    tx.select({
      batchId: temperatureReadings.batchId,
      id: temperatureReadings.id,
      date: temperatureReadings.date,
      temperature: temperatureReadings.temperature,
      unit: temperatureReadings.unit,
      notes: temperatureReadings.notes,
      createdAt: temperatureReadings.createdAt,
    })
      .from(temperatureReadings)
      .innerJoin(meadBatches, eq(meadBatches.id, temperatureReadings.batchId))
      .where(ownBatch)
      .orderBy(asc(temperatureReadings.date), asc(temperatureReadings.id)),
    tx.select({
      batchId: phReadings.batchId,
      id: phReadings.id,
      date: phReadings.date,
      ph: phReadings.phValue,
      notes: phReadings.notes,
      createdAt: phReadings.createdAt,
    })
      .from(phReadings)
      .innerJoin(meadBatches, eq(meadBatches.id, phReadings.batchId))
      .where(ownBatch)
      .orderBy(asc(phReadings.date), asc(phReadings.id)),
    tx.select({
      batchId: stepFeeds.batchId,
      id: stepFeeds.id,
      date: stepFeeds.date,
      gravityBefore: stepFeeds.preFeedingSg,
      gravityAfter: stepFeeds.postFeedingSg,
      volumeChange: stepFeeds.volumeChange,
      volumeChangeUnit: volumeUnits.abbreviation,
      ingredientsNote: stepFeeds.ingredientsNote,
      notes: stepFeeds.notes,
      createdAt: stepFeeds.createdAt,
      updatedAt: stepFeeds.updatedAt,
    })
      .from(stepFeeds)
      .innerJoin(meadBatches, eq(meadBatches.id, stepFeeds.batchId))
      .leftJoin(volumeUnits, eq(volumeUnits.id, stepFeeds.volumeChangeUnitId))
      .where(ownBatch)
      .orderBy(asc(stepFeeds.date), asc(stepFeeds.id)),
    tx.select({
      batchId: nutrientAdditions.batchId,
      id: nutrientAdditions.id,
      date: nutrientAdditions.date,
      ingredientId: nutrientAdditions.ingredientId,
      ingredient: ingredients.name,
      category: ingredientCategories.name,
      amount: nutrientAdditions.amount,
      unit: units.abbreviation,
      note: nutrientAdditions.note,
      createdAt: nutrientAdditions.createdAt,
    })
      .from(nutrientAdditions)
      .innerJoin(meadBatches, eq(meadBatches.id, nutrientAdditions.batchId))
      .innerJoin(ingredients, eq(ingredients.id, nutrientAdditions.ingredientId))
      .innerJoin(ingredientCategories, eq(ingredientCategories.id, ingredients.categoryId))
      .innerJoin(units, eq(units.id, nutrientAdditions.unitId))
      .where(ownBatch)
      .orderBy(asc(nutrientAdditions.date), asc(nutrientAdditions.id)),
    tx.select({
      batchId: tastingNotes.batchId,
      id: tastingNotes.id,
      date: tastingNotes.date,
      rating: tastingNotes.rating,
      notes: tastingNotes.notes,
      createdAt: tastingNotes.createdAt,
      updatedAt: tastingNotes.updatedAt,
    })
      .from(tastingNotes)
      .innerJoin(meadBatches, eq(meadBatches.id, tastingNotes.batchId))
      // The owner's own notes only (see routes/batches/tastingNotes.ts).
      .where(and(ownBatch, eq(tastingNotes.userId, userId)))
      .orderBy(asc(tastingNotes.date), asc(tastingNotes.id)),
    tx.select({
      batchId: notes.batchId,
      id: notes.id,
      date: notes.date,
      title: notes.title,
      content: notes.content,
      createdAt: notes.createdAt,
      updatedAt: notes.updatedAt,
    })
      .from(notes)
      .innerJoin(meadBatches, eq(meadBatches.id, notes.batchId))
      .where(ownBatch)
      .orderBy(asc(notes.date), asc(notes.id)),
    tx.select({
      batchId: bottlings.batchId,
      id: bottlings.id,
      date: bottlings.date,
      bottleCount: bottlings.bottleCount,
      bottleSize: bottlings.bottleSize,
      bottleSizeUnit: units.abbreviation,
      carbonation: carbonationTypes.name,
      notes: bottlings.notes,
      createdAt: bottlings.createdAt,
      updatedAt: bottlings.updatedAt,
    })
      .from(bottlings)
      .innerJoin(meadBatches, eq(meadBatches.id, bottlings.batchId))
      .leftJoin(units, eq(units.id, bottlings.unitId))
      .leftJoin(carbonationTypes, eq(carbonationTypes.id, bottlings.carbonationTypeId))
      .where(ownBatch)
      .orderBy(asc(bottlings.date), asc(bottlings.id)),
    tx.select({
      batchId: batchPhotos.batchId,
      id: batchPhotos.id,
      date: batchPhotos.date,
      url: batchPhotos.url,
      caption: batchPhotos.caption,
      createdAt: batchPhotos.createdAt,
    })
      .from(batchPhotos)
      .innerJoin(meadBatches, eq(meadBatches.id, batchPhotos.batchId))
      .where(ownBatch)
      .orderBy(asc(batchPhotos.createdAt), asc(batchPhotos.id)),
    tx.select({
      batchId: reminders.batchId,
      id: reminders.id,
      remindDate: reminders.remindDate,
      message: reminders.message,
      isComplete: reminders.isComplete,
      createdAt: reminders.createdAt,
      updatedAt: reminders.updatedAt,
    })
      .from(reminders)
      .innerJoin(meadBatches, eq(meadBatches.id, reminders.batchId))
      .where(ownBatch)
      .orderBy(asc(reminders.remindDate), asc(reminders.id)),
    tx.select({
      batchId: hydrometerAttachments.batchId,
      id: hydrometerAttachments.id,
      hydrometerId: hydrometerAttachments.hydrometerId,
      hydrometerName: hydrometers.name,
      startedAt: hydrometerAttachments.startedAt,
      endedAt: hydrometerAttachments.endedAt,
      gravityOffset: hydrometerAttachments.gravityOffset,
      isBackfill: hydrometerAttachments.isBackfill,
    })
      .from(hydrometerAttachments)
      .innerJoin(meadBatches, eq(meadBatches.id, hydrometerAttachments.batchId))
      .innerJoin(hydrometers, eq(hydrometers.id, hydrometerAttachments.hydrometerId))
      .where(and(ownBatch, eq(hydrometers.userId, userId)))
      .orderBy(asc(hydrometerAttachments.startedAt), asc(hydrometerAttachments.id)),
    tx.select({
      id: hydrometers.id,
      brand: hydrometers.brand,
      name: hydrometers.name,
      deviceIdentity: hydrometers.externalKey,
      lastReadingAt: hydrometers.lastReadingAt,
      lastBattery: hydrometers.lastBattery,
      archivedAt: hydrometers.archivedAt,
      createdAt: hydrometers.createdAt,
    })
      .from(hydrometers)
      .where(eq(hydrometers.userId, userId))
      .orderBy(asc(hydrometers.createdAt), asc(hydrometers.id)),
    tx.select({
      id: ingredients.id,
      name: ingredients.name,
      category: ingredientCategories.name,
      description: ingredients.description,
      createdAt: ingredients.createdAt,
      updatedAt: ingredients.updatedAt,
    })
      .from(ingredients)
      .innerJoin(ingredientCategories, eq(ingredientCategories.id, ingredients.categoryId))
      .where(eq(ingredients.userId, userId))
      .orderBy(asc(ingredients.name), asc(ingredients.id)),
    tx.select({ id: tagSets.id, createdAt: tagSets.createdAt })
      .from(tagSets)
      .where(eq(tagSets.userId, userId))
      .orderBy(asc(tagSets.createdAt), asc(tagSets.id)),
    tx.select({
      id: tags.id,
      tagSetId: tags.tagSetId,
      assignedBatchId: tags.assignedBatchId,
      assignedAt: tags.assignedAt,
      recipientName: tags.recipientName,
      personalNote: tags.personalNote,
      reviewText: tags.reviewText,
      reviewCreatedAt: tags.reviewCreatedAt,
      createdAt: tags.createdAt,
    })
      .from(tags)
      .where(eq(tags.userId, userId))
      .orderBy(asc(tags.createdAt), asc(tags.id)),
    tx.select({
      id: batchComments.id,
      batchId: batchComments.batchId,
      content: batchComments.content,
      createdAt: batchComments.createdAt,
      updatedAt: batchComments.updatedAt,
    })
      .from(batchComments)
      .where(and(eq(batchComments.userId, userId), isNull(batchComments.deletedAt)))
      .orderBy(asc(batchComments.createdAt)),
    tx.select({ batchId: batchLikes.batchId, createdAt: batchLikes.createdAt })
      .from(batchLikes)
      .where(eq(batchLikes.userId, userId))
      .orderBy(asc(batchLikes.createdAt)),
  ]);

  return {
    profile,
    batchRows,
    perBatch: {
      ingredients: groupByBatch(recipeRows),
      gravityReadings: groupByBatch(gravityRows),
      temperatureReadings: groupByBatch(temperatureRows),
      phReadings: groupByBatch(phRows),
      stepFeeds: groupByBatch(feedRows),
      additions: groupByBatch(additionRows),
      tastingNotes: groupByBatch(tastingRows),
      notes: groupByBatch(noteRows),
      bottlings: groupByBatch(bottlingRows),
      photos: groupByBatch(photoRows),
      reminders: groupByBatch(reminderRows),
    },
    attachments: groupByBatch(attachmentRows),
    hydrometerRows,
    customIngredients,
    tagSetRows,
    tagRows,
    commentRows,
    likeRows,
  };
}

// The export as JSON text, in chunks, for streaming. Loads everything except
// hydrometer readings before the first chunk, so an error there fails the
// request cleanly instead of truncating the body. The snapshot stays open
// until the generator finishes, is closed with return(), or `signal` (the
// request's) aborts.
export function accountExportChunks(userId: string, exportedAt = new Date(), signal?: AbortSignal): AsyncGenerator<string> {
  return inSnapshot((tx) => accountChunks(tx, userId, exportedAt), signal);
}

async function* accountChunks(tx: SnapshotDb, userId: string, exportedAt: Date): AsyncGenerator<string> {
  const account = await loadAccount(tx, userId);

  yield openObject({
    schemaVersion: ACCOUNT_EXPORT_SCHEMA_VERSION,
    exportedAt,
    profile: account.profile ?? null,
    customIngredients: account.customIngredients,
    tagSets: account.tagSetRows,
    tags: account.tagRows,
    comments: account.commentRows,
    likes: account.likeRows,
  });

  yield '"batches":[';
  for (const [index, batch] of account.batchRows.entries()) {
    const sections = Object.fromEntries(
      Object.entries(account.perBatch).map(([key, grouped]) => [key, grouped.get(batch.id) ?? []]),
    );
    yield `${index > 0 ? ',' : ''}${openObject({ ...batch, ...sections })}"hydrometerAttachments":[`;
    for (const [i, attachment] of (account.attachments.get(batch.id) ?? []).entries()) {
      yield `${i > 0 ? ',' : ''}${openObject(attachment)}"readings":`;
      yield* readingsArray(tx, eq(hydrometerReadings.attachmentId, attachment.id), attachment.gravityOffset);
      yield '}';
    }
    yield ']}';
  }
  yield '],';

  // Readings not attached to any batch (kept for a limited time for backfill)
  // live with their hydrometer.
  yield '"hydrometers":[';
  for (const [index, hydrometer] of account.hydrometerRows.entries()) {
    yield `${index > 0 ? ',' : ''}${openObject(hydrometer)}"unattachedReadings":`;
    yield* readingsArray(
      tx,
      and(eq(hydrometerReadings.hydrometerId, hydrometer.id), isNull(hydrometerReadings.attachmentId))!,
      0,
    );
    yield '}';
  }
  yield ']}';
}
