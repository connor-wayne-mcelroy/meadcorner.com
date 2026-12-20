import { errorCategory } from '../middleware/errorHandler.js';
import { pdfCapacity, pdfRateLimit } from '../middleware/pdfLimits.js';
import { Hono } from 'hono';
import { z } from 'zod';
import { db } from './../drizzleClient.js';
import { meadBatches, batchIngredients, units, ingredients, batchPhotos, batchLikes, users, fermentationReadings } from './../db/schema.js';
import { eq, and, desc, inArray, count, asc, sql } from 'drizzle-orm';
import { type InferInsertModel } from 'drizzle-orm';
import type { Variables } from './../types.js';
import fermentationStats from './batches/fermentationStats.js';
import batchIngredientsRouter from './batches/ingredients.js';
import nutrientRouter from './batches/nutrientAdditions.js';
import stepFeedsRouter from './batches/stepFeeds.js';
import { zValidator } from '@hono/zod-validator';
import { createBatchSchema, duplicateBatchSchema, updateBatchSchema, printLabelsSchema, MAX_LABELS_PER_JOB } from './../schemas/batches.js';
import { maxArrayLength } from './../middleware/maxArrayLength.js';
import { ingredientIdsFor } from './../utils/ingredientCopies.js';
import readings from './batches/readings.js';
import photos from './batches/batchPhotos.js';
import tastingNotes from './batches/tastingNotes.js';
import bottlings from './batches/bottlings.js';
import phReadings from './batches/phReadings.js';
import temperatureReadings from './batches/temperatureReadings.js';
import notesRouter from './batches/notes.js';
import batchLikesRouter from './batches/likes.js';
import commentsRouter from './batches/comments.js';
import hydrometerReadingsRouter from './batches/hydrometerReadings.js';
import remindersRouter from './batches/reminders.js';
import batchExportRouter from './batches/export.js';
import { generateRecipePDF } from './../utils/recipePdfGenerator.js';
import { generateBatchLabelsPDF } from './../utils/labelSheetPdfGenerator.js';
import { loadFermentationStatuses } from './../services/fermentationStatus.js';
import { isOwnUploadUrl } from './../utils/storageUrls.js';

type NewBatchInsert = InferInsertModel<typeof meadBatches>;

// The community feed has no paging in the clients yet; this keeps it bounded.
const COMMUNITY_FEED_LIMIT = 200;

// Inline schemas for the two endpoints that previously did hand-parse +
// typeof checks. Keeping them inline so the RPC client gets proper input
// types without adding a new shared-schema file for two tiny validators.
const togglePublicSchema = z.object({ isPublic: z.boolean() });
const toggleCommunitySchema = z.object({ showInCommunity: z.boolean() });

const batchesRouter = new Hono<{ Variables: Variables }>()
  .route('/', fermentationStats)
  .route('/', batchIngredientsRouter)
  .route('/', nutrientRouter)
  .route('/', stepFeedsRouter)
  .route('/', readings)
  .route('/', photos)
  .route('/', tastingNotes)
  .route('/', bottlings)
  .route('/', phReadings)
  .route('/', temperatureReadings)
  .route('/', notesRouter)
  .route('/', batchLikesRouter)
  .route('/', commentsRouter)
  .route('/', hydrometerReadingsRouter)
  .route('/', remindersRouter)
  .route('/', batchExportRouter)
  .get('/', async (c) => {
    const user = c.get('user');
    const batches = await db.select({
      id: meadBatches.id,
      name: meadBatches.name,
      description: meadBatches.description,
      gallons: meadBatches.gallons,
      startDate: meadBatches.startDate,
      createdAt: meadBatches.createdAt,
      updatedAt: meadBatches.updatedAt,
      isPublic: meadBatches.isPublic,
      fermentationCompleted: meadBatches.fermentationCompleted,
      fermentationCompletedAt: meadBatches.fermentationCompletedAt,
      recipeInstructions: meadBatches.recipeInstructions,
      color: meadBatches.color,
      labelUrl: meadBatches.labelUrl,
      preferredVolumeUnitId: meadBatches.preferredVolumeUnitId,
      unitKey: units.key,
      unitName: units.name,
      unitAbbreviation: units.abbreviation,
      publicImportCount: meadBatches.publicImportCount,
      publicViewCount: meadBatches.publicViewCount,
      showInCommunity: meadBatches.showInCommunity,
      latestPhoto: batchPhotos.url
    })
      .from(meadBatches)
      .leftJoin(units, eq(meadBatches.preferredVolumeUnitId, units.id))
      .leftJoin(batchPhotos, and(
        eq(batchPhotos.batchId, meadBatches.id),
        eq(batchPhotos.id,
          db.select({ id: batchPhotos.id })
            .from(batchPhotos)
            .where(eq(batchPhotos.batchId, meadBatches.id))
            .orderBy(desc(batchPhotos.date), desc(batchPhotos.createdAt))
            .limit(1)
        )
      ))
      .where(eq(meadBatches.userId, user.id))
      .orderBy(meadBatches.createdAt);
    const statuses = await loadFermentationStatuses(batches);
    return c.json(batches.map((batch) => ({
      ...batch,
      fermentationStatus: statuses.get(batch.id)!,
    })));
  })
  .get('/community', async (c) => {
    const user = c.get('user');
    const communityBatches = await db.select({
      id: meadBatches.id,
      name: meadBatches.name,
      description: meadBatches.description,
      gallons: meadBatches.gallons,
      startDate: meadBatches.startDate,
      createdAt: meadBatches.createdAt,
      updatedAt: meadBatches.updatedAt,
      isPublic: meadBatches.isPublic,
      fermentationCompleted: meadBatches.fermentationCompleted,
      fermentationCompletedAt: meadBatches.fermentationCompletedAt,
      recipeInstructions: meadBatches.recipeInstructions,
      color: meadBatches.color,
      labelUrl: meadBatches.labelUrl,
      preferredVolumeUnitId: meadBatches.preferredVolumeUnitId,
      unitKey: units.key,
      unitName: units.name,
      unitAbbreviation: units.abbreviation,
      publicImportCount: meadBatches.publicImportCount,
      publicViewCount: meadBatches.publicViewCount,
      showInCommunity: meadBatches.showInCommunity,
      ownerUsername: users.username,
      ownerDisplayName: users.displayName,
      ownerAvatarUrl: users.avatarUrl,
      ownerIsProfilePublic: users.isProfilePublic,
    })
      .from(meadBatches)
      .leftJoin(units, eq(meadBatches.preferredVolumeUnitId, units.id))
      .leftJoin(users, eq(users.id, meadBatches.userId))
      // Only batches with a photo (the feed shows nothing else), newest first, and a
      // bounded page so one request can't pull the whole table.
      .where(and(
        eq(meadBatches.showInCommunity, true),
        sql`exists (select 1 from ${batchPhotos} where ${batchPhotos.batchId} = ${meadBatches.id})`
      ))
      .orderBy(desc(meadBatches.createdAt))
      .limit(COMMUNITY_FEED_LIMIT);

    const batchIds = communityBatches.map(batch => batch.id);

    const photos = batchIds.length > 0 ? await db.select({
      id: batchPhotos.id,
      batchId: batchPhotos.batchId,
      url: batchPhotos.url,
      caption: batchPhotos.caption,
      date: batchPhotos.date,
      createdAt: batchPhotos.createdAt,
    })
      .from(batchPhotos)
      .where(inArray(batchPhotos.batchId, batchIds))
      .orderBy(desc(batchPhotos.date), desc(batchPhotos.createdAt)) : [];

    const likeCounts = batchIds.length > 0 ? await db.select({ batchId: batchLikes.batchId, value: count() })
      .from(batchLikes)
      .where(inArray(batchLikes.batchId, batchIds))
      .groupBy(batchLikes.batchId) : [];

    const viewerLikes = batchIds.length > 0 ? await db.select({ batchId: batchLikes.batchId })
      .from(batchLikes)
      .where(and(eq(batchLikes.userId, user.id), inArray(batchLikes.batchId, batchIds))) : [];

    const photosByBatchId = new Map<number, typeof photos>();
    for (const photo of photos) {
      if (!photosByBatchId.has(photo.batchId)) {
        photosByBatchId.set(photo.batchId, []);
      }
      photosByBatchId.get(photo.batchId)!.push(photo);
    }

    const likeCountByBatchId = new Map<number, number>();
    for (const row of likeCounts) likeCountByBatchId.set(row.batchId, row.value);
    const viewerLikedSet = new Set<number>();
    for (const row of viewerLikes) viewerLikedSet.add(row.batchId);

    const batchesWithPhotos = communityBatches
      .map(batch => {
        const owner =
          batch.ownerIsProfilePublic && batch.ownerUsername
            ? {
                username: batch.ownerUsername,
                displayName: batch.ownerDisplayName,
                avatarUrl: batch.ownerAvatarUrl,
              }
            : null;
        // Strip the raw owner* projection columns from the response so the
        // public-facing shape only exposes the gated `owner` field.
        const {
          ownerUsername: _ownerUsername,
          ownerDisplayName: _ownerDisplayName,
          ownerAvatarUrl: _ownerAvatarUrl,
          ownerIsProfilePublic: _ownerIsProfilePublic,
          ...rest
        } = batch;
        void _ownerUsername; void _ownerDisplayName; void _ownerAvatarUrl; void _ownerIsProfilePublic;
        return {
          ...rest,
          photos: photosByBatchId.get(batch.id) || [],
          likeCount: likeCountByBatchId.get(batch.id) ?? 0,
          viewerHasLiked: viewerLikedSet.has(batch.id),
          owner,
        };
      })
      .filter(batch => batch.photos.length > 0);

    return c.json(batchesWithPhotos);
  })
  .post('/labels-pdf', pdfRateLimit, maxArrayLength(MAX_LABELS_PER_JOB), zValidator('json', printLabelsSchema), pdfCapacity, async (c) => {
    const user = c.get('user');
    const items = c.req.valid('json');

    const uniqueIds = Array.from(new Set(items.map((i) => i.batchId)));

    const fetched = await db
      .select({
        id: meadBatches.id,
        name: meadBatches.name,
        labelUrl: meadBatches.labelUrl,
        userId: meadBatches.userId,
      })
      .from(meadBatches)
      .where(and(
        eq(meadBatches.userId, user.id),
        inArray(meadBatches.id, uniqueIds)
      ));

    const byId = new Map(fetched.map((b) => [b.id, b]));

    // Rows saved before labelUrl was restricted may hold any URL. Apply the
    // same rule as on save, never fetch anything else, and say which batches
    // need a new label rather than printing a short sheet.
    const unsupported = Array.from(byId.values()).filter(
      (b) => b.labelUrl && !isOwnUploadUrl(b.labelUrl, user.id)
    );
    if (unsupported.length > 0) {
      const names = unsupported.map((b) => `"${b.name}"`).join(', ');
      return c.json({
        error: `Re-upload the label for ${names} before printing.`,
        batchIds: unsupported.map((b) => b.id),
      }, 422);
    }

    const printable: { name: string; labelUrl: string }[] = [];
    for (const { batchId, count } of items) {
      const b = byId.get(batchId);
      if (!b) continue;
      if (!b.labelUrl) continue;
      for (let i = 0; i < count; i++) {
        printable.push({ name: b.name, labelUrl: b.labelUrl });
      }
    }

    if (printable.length === 0) {
      return c.json({ error: 'No printable labels found (check ownership and labelUrl)' }, 400);
    }

    try {
      const pdfBuffer = await generateBatchLabelsPDF(printable);
      c.header('Content-Type', 'application/pdf');
      c.header('Content-Disposition', 'attachment; filename="bottle-labels.pdf"');
      return c.body(new Uint8Array(pdfBuffer));
    } catch (e) {
      console.error('Error generating labels PDF', errorCategory(e));
      return c.json({ error: 'Failed to generate labels PDF' }, 500);
    }
  })
  .get('/:id', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('id'));
    const batch = await db
      .select({
        id: meadBatches.id,
        name: meadBatches.name,
        description: meadBatches.description,
        gallons: meadBatches.gallons,
        startDate: meadBatches.startDate,
        createdAt: meadBatches.createdAt,
        updatedAt: meadBatches.updatedAt,
        isPublic: meadBatches.isPublic,
        fermentationCompleted: meadBatches.fermentationCompleted,
        fermentationCompletedAt: meadBatches.fermentationCompletedAt,
        recipeInstructions: meadBatches.recipeInstructions,
        color: meadBatches.color,
        labelUrl: meadBatches.labelUrl,
        preferredVolumeUnitId: meadBatches.preferredVolumeUnitId,
        unitKey: units.key,
        unitName: units.name,
        unitAbbreviation: units.abbreviation,
        publicImportCount: meadBatches.publicImportCount,
        publicViewCount: meadBatches.publicViewCount,
        showInCommunity: meadBatches.showInCommunity
      })
      .from(meadBatches)
      .leftJoin(units, eq(meadBatches.preferredVolumeUnitId, units.id))
      .where(and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      ))
      .limit(1);

    if (batch.length === 0) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const [{ value: likeCount }] = await db.select({ value: count() })
      .from(batchLikes)
      .where(eq(batchLikes.batchId, batchId));

    return c.json({ ...batch[0], likeCount });
  })
  .post('/', zValidator('json', createBatchSchema), async (c) => {
    const user = c.get('user');
    const validated = c.req.valid('json');

    if (validated.labelUrl && !isOwnUploadUrl(validated.labelUrl, user.id)) {
      return c.json({ error: 'labelUrl must point to one of your own uploads' }, 400);
    }

    const newBatchData: NewBatchInsert = {
      name: validated.name,
      userId: user.id,
      description: validated.description,
      gallons: validated.gallons,
      startDate: new Date(validated.startDate),
      fermentationCompleted: validated.fermentationCompleted,
      fermentationCompletedAt: validated.fermentationCompletedAt ? new Date(validated.fermentationCompletedAt) : undefined,
      color: validated.color,
      labelUrl: validated.labelUrl,
      preferredVolumeUnitId: validated.preferredVolumeUnitId,
    };

    const result = await db.insert(meadBatches).values(newBatchData).returning();

    if (result.length === 0) {
      return c.json({ error: 'Failed to create batch' }, 500);
    }

    return c.json(result[0]);
  })
  .put('/:id', zValidator('json', updateBatchSchema), async (c) => {
    const user = c.get('user');
    const id = parseInt(c.req.param('id'));
    const validated = c.req.valid('json');

    const existingBatch = await db
      .select()
      .from(meadBatches)
      .where(eq(meadBatches.id, id))
      .limit(1);

    if (!existingBatch.length) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    if (existingBatch[0].userId !== user.id) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    if (validated.labelUrl && !isOwnUploadUrl(validated.labelUrl, user.id)) {
      return c.json({ error: 'labelUrl must point to one of your own uploads' }, 400);
    }

    const updatedBatch = await db.transaction(async (tx) => {
      if (validated.fermentationCompleted === false) {
        // Lock the batch first, as a final reading that completes it does, so the two run one
        // after the other and this clear can't miss a reading committed in between.
        await tx.select({ id: meadBatches.id }).from(meadBatches).where(eq(meadBatches.id, id)).for('update');
        // Reopened: no reading completed the batch any more, so deleting one later mustn't
        // undo a completion set after this (see the readings delete route).
        await tx.update(fermentationReadings)
          .set({ completedBatch: false })
          .where(and(eq(fermentationReadings.batchId, id), eq(fermentationReadings.completedBatch, true)));
      }
      return tx.update(meadBatches)
        .set({
          name: validated.name,
          description: validated.description,
          gallons: validated.gallons,
          fermentationCompleted: validated.fermentationCompleted,
          // Reopening a batch clears its completion date; otherwise it changes only when sent.
          fermentationCompletedAt: validated.fermentationCompleted === false
            ? null
            : validated.fermentationCompletedAt ? new Date(validated.fermentationCompletedAt) : undefined,
          startDate: validated.startDate ? new Date(validated.startDate) : undefined,
          updatedAt: new Date(),
          recipeInstructions: validated.recipeInstructions,
          color: validated.color,
          labelUrl: validated.labelUrl,
          preferredVolumeUnitId: validated.preferredVolumeUnitId,
        })
        .where(eq(meadBatches.id, id))
        .returning();
    });

    return c.json(updatedBatch[0]);
  })
  .delete('/:id', async (c) => {
    const user = c.get('user');
    const id = parseInt(c.req.param('id'));

    const batch = await db
      .select()
      .from(meadBatches)
      .where(eq(meadBatches.id, id))
      .limit(1);

    if (!batch.length) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    if (batch[0].userId !== user.id) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    await db.delete(meadBatches)
      .where(eq(meadBatches.id, id))
      .returning();

    return c.json({ message: 'Batch deleted successfully' });
  })
  .post('/:id/duplicate', zValidator('json', duplicateBatchSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('id'));
    const validated = c.req.valid('json');

    const originalBatch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!originalBatch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const newBatchData: NewBatchInsert = {
      name: validated.name || `${originalBatch.name} (copy)`,
      userId: user.id,
      description: originalBatch.description,
      gallons: originalBatch.gallons,
      recipeInstructions: originalBatch.recipeInstructions,
      startDate: validated.startDate ? new Date(validated.startDate) : new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
      color: originalBatch.color,
      preferredVolumeUnitId: originalBatch.preferredVolumeUnitId
    };

    const result = await db.transaction(async (tx) => {
      const [newBatch] = await tx.insert(meadBatches)
        .values(newBatchData)
        .returning();

      // Insert in id order so the copy lists ingredients as the original does.
      const originalIngredients = await tx.select()
        .from(batchIngredients)
        .where(eq(batchIngredients.batchId, batchId))
        .orderBy(asc(batchIngredients.id));

      if (originalIngredients.length > 0) {
        await tx.insert(batchIngredients)
          .values(originalIngredients.map(ing => ({
            batchId: newBatch.id,
            ingredientId: ing.ingredientId,
            amount: ing.amount,
            unitId: ing.unitId,
            notes: ing.notes
          })));
      }

      return newBatch;
    });

    return c.json(result, 201);
  })
  .post('/:publicBatchId/import', async (c) => {
    const user = c.get('user');
    const publicBatchId = Number(c.req.param('publicBatchId'));

    if (!Number.isFinite(publicBatchId)) {
      return c.json({ error: 'Invalid batch ID' }, 400);
    }

    const sourceBatch = await db.query.meadBatches.findFirst({
      where: eq(meadBatches.id, publicBatchId)
    });

    if (!sourceBatch || !sourceBatch.isPublic) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    if (sourceBatch.userId === user.id) {
      return c.json({ error: 'Cannot import your own batch' }, 400);
    }

    const newBatchData: NewBatchInsert = {
      name: `Imported: ${sourceBatch.name}`.slice(0, 50),
      userId: user.id,
      description: sourceBatch.description,
      gallons: sourceBatch.gallons,
      startDate: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
      recipeInstructions: sourceBatch.recipeInstructions,
      preferredVolumeUnitId: sourceBatch.preferredVolumeUnitId,
      fermentationCompleted: false,
      fermentationCompletedAt: null,
    };

    const created = await db.transaction(async (tx) => {
      const [createdBatch] = await tx.insert(meadBatches).values(newBatchData).returning();

      const originalIngredients = await tx
        .select()
        .from(batchIngredients)
        .where(eq(batchIngredients.batchId, publicBatchId));

      if (originalIngredients.length > 0) {
        const ingredientIds = await ingredientIdsFor(tx, user.id, originalIngredients.map((ing) => ing.ingredientId));
        await tx.insert(batchIngredients).values(
          originalIngredients.map((ing) => ({
            batchId: createdBatch.id,
            ingredientId: ingredientIds.get(ing.ingredientId) ?? ing.ingredientId,
            amount: ing.amount,
            unitId: ing.unitId,
            notes: ing.notes ?? null,
          }))
        );
      }

      await tx
        .update(meadBatches)
        .set({
          // Incremented in SQL: a value read before the transaction loses concurrent imports.
          // updatedAt is the source owner's "last edited", so an import doesn't touch it.
          publicImportCount: sql`coalesce(${meadBatches.publicImportCount}, 0) + 1`,
        })
        .where(eq(meadBatches.id, publicBatchId));

      return createdBatch;
    });

    return c.json(created, 201);
  })
  .patch('/:id/public', zValidator('json', togglePublicSchema), async (c) => {
    const id = parseInt(c.req.param('id'));
    if (isNaN(id)) {
      return c.json({ error: 'Invalid batch ID' }, 400);
    }

    const { isPublic } = c.req.valid('json');

    const batch = await db.query.meadBatches.findFirst({
      where: eq(meadBatches.id, id),
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    if (batch.userId !== c.get('user').id) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    // Making a batch private also removes it from the community feed.
    const updateData: { isPublic: boolean; showInCommunity?: boolean; updatedAt: Date } = {
      isPublic,
      updatedAt: new Date(),
    };

    if (!isPublic) {
      updateData.showInCommunity = false;
    }

    const updatedBatch = await db.update(meadBatches)
      .set(updateData)
      .where(eq(meadBatches.id, id))
      .returning();

    return c.json(updatedBatch[0]);
  })
  .patch('/:id/community', zValidator('json', toggleCommunitySchema), async (c) => {
    const id = parseInt(c.req.param('id'));
    if (isNaN(id)) {
      return c.json({ error: 'Invalid batch ID' }, 400);
    }

    const { showInCommunity } = c.req.valid('json');

    const batch = await db.query.meadBatches.findFirst({
      where: eq(meadBatches.id, id),
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    if (batch.userId !== c.get('user').id) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    // Sharing to community implies public visibility.
    const updateData: { showInCommunity: boolean; isPublic?: boolean; updatedAt: Date } = {
      showInCommunity,
      updatedAt: new Date(),
    };

    if (showInCommunity) {
      updateData.isPublic = true;
    }

    const updatedBatch = await db.update(meadBatches)
      .set(updateData)
      .where(eq(meadBatches.id, id))
      .returning();

    return c.json(updatedBatch[0]);
  })
  .get('/:id/recipe-pdf', pdfRateLimit, pdfCapacity, async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('id'));

    if (isNaN(batchId)) {
      return c.json({ error: 'Invalid batch ID' }, 400);
    }

    try {
      const batch = await db
        .select({
          id: meadBatches.id,
          name: meadBatches.name,
          description: meadBatches.description,
          gallons: meadBatches.gallons,
          recipeInstructions: meadBatches.recipeInstructions,
          isPublic: meadBatches.isPublic,
          preferredVolumeUnitId: meadBatches.preferredVolumeUnitId,
          unitKey: units.key,
          unitName: units.name,
          unitAbbreviation: units.abbreviation,
        })
        .from(meadBatches)
        .leftJoin(units, eq(meadBatches.preferredVolumeUnitId, units.id))
        .where(and(
          eq(meadBatches.id, batchId),
          eq(meadBatches.userId, user.id)
        ))
        .limit(1);

      if (batch.length === 0) {
        return c.json({ error: 'Batch not found' }, 404);
      }

      const batchData = batch[0];

      const batchIngredientsList = await db
        .select({
          id: batchIngredients.id,
          amount: batchIngredients.amount,
          notes: batchIngredients.notes,
          ingredientName: ingredients.name,
          unitName: units.name,
          unitAbbreviation: units.abbreviation,
        })
        .from(batchIngredients)
        .innerJoin(ingredients, eq(batchIngredients.ingredientId, ingredients.id))
        .innerJoin(units, eq(batchIngredients.unitId, units.id))
        .where(eq(batchIngredients.batchId, batchId))
        .orderBy(ingredients.name);

      const publicUrl = `${process.env.FRONTEND_URL || 'https://www.journal.example.test'}/share/batch/${batchId}`;

      const pdfBuffer = await generateRecipePDF({
        batch: batchData,
        ingredients: batchIngredientsList,
        publicUrl
      });

      c.header('Content-Type', 'application/pdf');
      c.header('Content-Disposition', `attachment; filename="${batchData.name.replace(/[^a-zA-Z0-9]/g, '_')}-recipe.pdf"`);
      return c.body(new Uint8Array(pdfBuffer));

    } catch (error) {
      console.error('Error generating recipe PDF:', errorCategory(error));
      return c.json({ error: 'Failed to generate PDF' }, 500);
    }
  });

export type BatchesType = typeof batchesRouter;
export default batchesRouter;
