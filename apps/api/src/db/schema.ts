import { integer, pgTable, varchar, timestamp, text, numeric, boolean, uniqueIndex, check, pgEnum, primaryKey, uuid, index, bigint, jsonb } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const temperatureUnit = pgEnum("temperature_unit", ["F", "C"]);

export const users = pgTable('users', {
  id: text('id').primaryKey(),              // Firebase UID
  email: text('email').notNull(),                    // Can be null for anonymous users
  preferredVolumeUnitId: integer("preferred_volume_unit_id").references(() => units.id, { onDelete: 'restrict' }),
  emailLikesEnabled: boolean('email_likes_enabled').notNull().default(true),
  emailCommentsEnabled: boolean('email_comments_enabled').notNull().default(true),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  displayName: text('display_name'),
  username: text('username'),
  avatarUrl: text('avatar_url'),
  bio: text('bio'),
  isProfilePublic: boolean('is_profile_public').notNull().default(false)
}, (t) => [
  check('users_display_name_length_check', sql`length(${t.displayName}) <= 50`),
  check('users_username_length_check', sql`length(${t.username}) >= 3 AND length(${t.username}) <= 20`),
  check('users_username_format_check', sql`${t.username} ~ '^[a-z0-9_]+$'`),
  check('users_avatar_url_length_check', sql`length(${t.avatarUrl}) <= 1000`),
  check('users_bio_length_check', sql`length(${t.bio}) <= 280`),
  uniqueIndex('ux_users_username_lower').on(sql`lower(${t.username})`)
]);

export const meadBatches = pgTable("mead_batches", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  name: text("name").notNull(),
  description: varchar("description", { length: 500 }),
  gallons: numeric("gallons", { mode: 'number' }).notNull(), // total volume in gallons
  startDate: timestamp("start_date", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  isPublic: boolean('is_public').notNull().default(false),
  publicImportCount: integer('public_import_count').notNull().default(0),
  publicViewCount: integer('public_view_count').notNull().default(0),
  fermentationCompleted: boolean('fermentation_completed').notNull().default(false),
  fermentationCompletedAt: timestamp("fermentation_completed_at", { withTimezone: true }),
  // When the owner was last emailed about a like. Unliking deletes the like row, so
  // dedupe on this instead, or like/unlike loops could send an email each time.
  likeNotifiedAt: timestamp("like_notified_at", { withTimezone: true }),
  recipeInstructions: text("recipe_instructions"),
  color: varchar("color", { length: 50 }),
  labelUrl: text("label_url"),
  preferredVolumeUnitId: integer("preferred_volume_unit_id").references(() => units.id, { onDelete: 'restrict' }),
  showInCommunity: boolean('show_in_community').notNull().default(false)
}, (t) => [
  check("name_length_check_v2", sql`length(${t.name}) <= 50`),
  check("description_length_check", sql`length(${t.description}) <= 100`),
  check("recipe_instructions_length_check", sql`length(${t.recipeInstructions}) <= 10000`),
  check("label_url_length_check", sql`length(${t.labelUrl}) <= 1000`)

]);

export const fermentationReadings = pgTable("fermentation_readings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  date: timestamp("date", { withTimezone: true }).defaultNow().notNull(),
  specificGravity: numeric("specific_gravity", { mode: 'number' }).notNull(),
  isFinal: boolean("is_final").notNull().default(false),
  // True when logging this final reading is what completed the batch, so deleting it can
  // reopen exactly that completion and no other.
  completedBatch: boolean("completed_batch").notNull().default(false),
  notes: text("notes")
}, (t) => [
  uniqueIndex("ux_one_final_reading").on(t.batchId).where(sql`${t.isFinal} = true`),
  // The batch list loads every open batch's readings for its fermentation
  // status, in date order.
  index("ix_fermentation_readings_batch_date").on(t.batchId, t.date),
  check("fermentation_readings_notes_length_check", sql`length(${t.notes}) <= 10000`)
]);

export const phReadings = pgTable("ph_readings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  date: timestamp("date", { withTimezone: true }).defaultNow().notNull(),
  phValue: numeric("ph_value", { mode: 'number' }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("ph_readings_ph_value_range", sql`${t.phValue} >= 0 AND ${t.phValue} <= 14`),
  check("ph_readings_notes_length_check", sql`length(${t.notes}) <= 10000`)
]);

export const temperatureReadings = pgTable("temperature_readings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  date: timestamp("date", { withTimezone: true }).defaultNow().notNull(),
  temperature: numeric("temperature", { mode: 'number' }).notNull(),
  unit: temperatureUnit("unit").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check(
    "temperature_readings_value_range",
    sql`(${t.unit} = 'F' AND ${t.temperature} >= 20 AND ${t.temperature} <= 140) OR (${t.unit} = 'C' AND ${t.temperature} >= -7 AND ${t.temperature} <= 60)`
  ),
  check("temperature_readings_notes_length_check", sql`length(${t.notes}) <= 10000`)
]);

export const units = pgTable("units", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  abbreviation: varchar("abbreviation", { length: 10 }).notNull().unique(),
  key: varchar("key", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

export const ingredientCategories = pgTable("ingredient_categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("ingredient_categories_description_length_check", sql`length(${t.description}) <= 5000`)
]);

export const ingredients = pgTable("ingredients", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name", { length: 255 }).notNull(),
  categoryId: integer("category_id").references(() => ingredientCategories.id, { onDelete: 'restrict' }).notNull(),
  description: text("description"),
  key: varchar("key", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("ingredients_description_length_check", sql`length(${t.description}) <= 5000`)
]);

export const batchIngredients = pgTable("batch_ingredients", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  ingredientId: integer("ingredient_id").references(() => ingredients.id, { onDelete: 'cascade' }).notNull(),
  amount: numeric("amount", { mode: 'number' }).notNull(),
  unitId: integer("unit_id").references(() => units.id, { onDelete: 'cascade' }).notNull(),
  notes: text("notes")
}, (t) => [
  check("batch_ingredients_notes_length_check", sql`length(${t.notes}) <= 10000`)
]);

export const stepFeeds = pgTable("step_feeds", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  date: timestamp("date", { withTimezone: true }).notNull(),
  preFeedingSg: numeric("pre_feeding_sg", { mode: 'number' }).notNull(),
  postFeedingSg: numeric("post_feeding_sg", { mode: 'number' }).notNull(),
  volumeChange: numeric("volume_change", { mode: 'number' }),
  volumeChangeUnitId: integer("volume_change_unit_id").references(() => units.id, { onDelete: 'restrict' }),
  ingredientsNote: text("ingredients_note"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  // Loaded alongside readings for the batch list's fermentation status.
  index("ix_step_feeds_batch_date").on(t.batchId, t.date),
  check("step_feeds_pre_sg_range", sql`${t.preFeedingSg} >= 0.9 AND ${t.preFeedingSg} <= 1.3`),
  check("step_feeds_post_sg_range", sql`${t.postFeedingSg} >= 0.9 AND ${t.postFeedingSg} <= 1.3`),
  check("step_feeds_post_ge_pre", sql`${t.postFeedingSg} >= ${t.preFeedingSg}`),
  check("step_feeds_volume_change_positive", sql`${t.volumeChange} IS NULL OR ${t.volumeChange} >= 0`),
  check("step_feeds_ingredients_note_length_check", sql`length(${t.ingredientsNote}) <= 1000`),
  check("step_feeds_notes_length_check", sql`length(${t.notes}) <= 10000`)
]);

export const nutrientAdditions = pgTable("nutrient_additions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  ingredientId: integer("ingredient_id").references(() => ingredients.id).notNull(),
  unitId: integer("unit_id").references(() => units.id).notNull(),
  amount: numeric("amount", { mode: 'number' }).notNull(),
  date: timestamp("date", { withTimezone: true }).notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("nutrient_additions_note_length_check", sql`length(${t.note}) <= 10000`)
]);

export const batchPhotos = pgTable("batch_photos", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  url: text("url").notNull(),
  caption: text("caption"),
  date: timestamp("date", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("batch_photos_url_length_check", sql`length(${t.url}) <= 1000`),
  check("batch_photos_caption_length_check", sql`length(${t.caption}) <= 10000`)
]);

export const tastingNotes = pgTable("tasting_notes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  date: timestamp("date", { withTimezone: true }).notNull(),
  rating: integer("rating").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("tasting_notes_notes_length_check", sql`length(${t.notes}) <= 10000`)
]);

export const bottlings = pgTable("bottlings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  date: timestamp("date", { withTimezone: true }).notNull(),
  bottleCount: integer("bottle_count").notNull(),
  bottleSize: integer("bottle_size").notNull(),
  unitId: integer("unit_id").references(() => units.id, { onDelete: 'restrict' }),
  carbonationTypeId: integer("carbonation_type_id").references(() => carbonationTypes.id, { onDelete: 'restrict' }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("bottlings_notes_length_check", sql`length(${t.notes}) <= 10000`)
]);

export const reminders = pgTable('reminders', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer('batch_id').notNull().references(() => meadBatches.id, { onDelete: 'cascade' }),
  remindDate: timestamp('remind_date', { withTimezone: true }).notNull(),
  message: text('message').notNull(),
  isComplete: boolean('is_complete').notNull().default(false),
  // Set when isComplete flips to true, cleared when it flips back.
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => [
  check("reminders_message_length_check", sql`length(${t.message}) <= 10000`),
  index("ix_reminders_batch_remind_date").on(t.batchId, t.remindDate)
]);

export const carbonationTypes = pgTable("carbonation_types", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 50 }).notNull().unique(), // e.g. 'Still', 'Sparkling', 'Forced Carbonation'
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("carbonation_types_description_length_check", sql`length(${t.description}) <= 5000`)
]);

export const tagSets = pgTable("tag_sets", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
});

// One row per Stripe purchase that has been fulfilled (a Checkout Session id
// or a PaymentIntent id). Claimed in the same transaction that creates the tag
// set, so a redelivered or concurrent webhook can't fulfill a purchase twice.
export const stripeFulfillments = pgTable("stripe_fulfillments", {
  purchaseId: text("purchase_id").primaryKey(),
  // No foreign key: adding one would lock tag_sets, and this is an audit link.
  tagSetId: integer("tag_set_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tags = pgTable("tags", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token: varchar("token", { length: 32 }).notNull().unique(),
  assignedBatchId: integer("assigned_batch_id").references(() => meadBatches.id, { onDelete: 'set null' }),
  tagSetId: integer("tag_set_id").references(() => tagSets.id, { onDelete: 'set null' }),
  recipientName: varchar("recipient_name", { length: 100 }),
  personalNote: text("personal_note"),
  reviewText: text("review_text"),
  reviewCreatedAt: timestamp("review_created_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  assignedAt: timestamp("assigned_at", { withTimezone: true })
}, (t) => [
  uniqueIndex("ix_tags_token").on(t.token),
  check("tags_review_text_length_check", sql`length(${t.reviewText}) <= 10000`),
  check("tags_personal_note_length_check", sql`length(${t.personalNote}) <= 10000`)
]);

export const promoCodes = pgTable("promo_codes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  code: varchar("code", { length: 100 }).notNull().unique(),
  maxRedemptions: integer("max_redemptions"),
  currentRedemptions: integer("current_redemptions").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  durationInDays: integer("duration_in_days"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const promoRedemptions = pgTable("promo_redemptions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  promoCodeId: integer("promo_code_id").references(() => promoCodes.id, { onDelete: 'cascade' }).notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }).defaultNow().notNull(),
  // 'pending' from the moment the slot is claimed until RevenueCat confirms the
  // grant ('granted'). A pending row whose grant failed ambiguously needs a
  // manual check: see routes/promo.ts.
  status: text("status").notNull().default('granted'),
}, (t) => [
  uniqueIndex("ux_promo_redemptions_user_code").on(t.promoCodeId, t.userId),
]);

export const batchLikes = pgTable("batch_likes", {
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  primaryKey({ columns: [t.batchId, t.userId] })
]);

export const notes = pgTable("notes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: varchar("title", { length: 255 }),
  content: text("content").notNull(),
  date: timestamp("date", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  check("notes_title_length_check", sql`length(${t.title}) <= 255`),
  check("notes_content_length_check", sql`length(${t.content}) <= 10000`)
]);

export const batchComments = pgTable("batch_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true })
}, (t) => [
  check("batch_comments_content_length_check", sql`length(${t.content}) >= 1 AND length(${t.content}) <= 2000`),
  index("batch_comments_batch_idx").on(t.batchId, t.createdAt)
]);

// --- Hydrometers (see docs/plans/hydrometer-integration.md) ---

// "ispindel" and "custom" both arrive on /hooks/custom and share identities
// (see identityBrands in utils/hydrometerPayload.ts).
export const hydrometerBrand = pgEnum("hydrometer_brand", ["rapt_pill", "tilt", "ispindel", "custom"]);

// One active token per account. Every sender (RAPT Data Stream, Tilt relay,
// custom stream) posts to /hooks/<rapt|tilt|custom>/<token>. The hash is what
// ingest looks up; the ciphertext lets setup show the same URL again without
// rotating it.
export const hydrometerIngestTokens = pgTable("hydrometer_ingest_tokens", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  tokenHash: text("token_hash").notNull(),
  tokenCiphertext: text("token_ciphertext").notNull(),
  // Rejections that can't be pinned on a hydrometer (no device name in the
  // payload, device limit reached) are surfaced here for setup diagnostics.
  lastRejectionAt: timestamp("last_rejection_at", { withTimezone: true }),
  lastRejectionReason: text("last_rejection_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true })
}, (t) => [
  uniqueIndex("ux_hydrometer_ingest_tokens_hash").on(t.tokenHash),
  uniqueIndex("ux_hydrometer_ingest_tokens_active_user").on(t.userId).where(sql`${t.revokedAt} IS NULL`),
  check("hydrometer_ingest_tokens_rejection_reason_length_check", sql`length(${t.lastRejectionReason}) <= 200`)
]);

// Created automatically the first time a device reports, keyed by brand plus
// the identity in its payload (RAPT device id, Tilt color, custom stream or
// iSpindel name). Archived, never deleted, so attachments and calibration
// history survive.
export const hydrometers = pgTable("hydrometers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  brand: hydrometerBrand("brand").notNull(),
  externalKey: text("external_key").notNull(),
  name: text("name").notNull(),
  lastReadingAt: timestamp("last_reading_at", { withTimezone: true }),
  lastBattery: numeric("last_battery", { mode: 'number' }),
  lastRssi: integer("last_rssi"),
  lastRejectionAt: timestamp("last_rejection_at", { withTimezone: true }),
  lastRejectionReason: text("last_rejection_reason"),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  uniqueIndex("ux_hydrometers_user_brand_external_key").on(t.userId, t.brand, t.externalKey),
  check("hydrometers_name_length_check", sql`length(${t.name}) >= 1 AND length(${t.name}) <= 50`),
  check("hydrometers_external_key_length_check", sql`length(${t.externalKey}) >= 1 AND length(${t.externalKey}) <= 100`),
  check("hydrometers_rejection_reason_length_check", sql`length(${t.lastRejectionReason}) <= 200`)
]);

// A hydrometer feeding a batch over [started_at, ended_at). At most one open
// attachment per hydrometer; overlap of closed ones is prevented by the attach
// transaction, which holds the hydrometer row lock.
export const hydrometerAttachments = pgTable("hydrometer_attachments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  hydrometerId: integer("hydrometer_id").references(() => hydrometers.id, { onDelete: 'cascade' }).notNull(),
  batchId: integer("batch_id").references(() => meadBatches.id, { onDelete: 'cascade' }).notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  gravityOffset: numeric("gravity_offset", { mode: 'number' }).notNull().default(0),
  isBackfill: boolean("is_backfill").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
}, (t) => [
  uniqueIndex("ux_hydrometer_attachments_open").on(t.hydrometerId).where(sql`${t.endedAt} IS NULL`),
  index("ix_hydrometer_attachments_batch").on(t.batchId),
  index("ix_hydrometer_attachments_hydrometer_started").on(t.hydrometerId, t.startedAt),
  check("hydrometer_attachments_interval_check", sql`${t.endedAt} IS NULL OR ${t.endedAt} >= ${t.startedAt}`),
  check("hydrometer_attachments_offset_range_check", sql`${t.gravityOffset} >= -0.020 AND ${t.gravityOffset} <= 0.020`)
]);

// Raw device readings. Calibration is applied when reading, never stored.
// attachment_id NULL = unattached. Deleting a batch deletes its attachments,
// which deletes their readings, so nothing becomes unattached by accident.
export const hydrometerReadings = pgTable("hydrometer_readings", {
  id: bigint("id", { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
  hydrometerId: integer("hydrometer_id").references(() => hydrometers.id, { onDelete: 'cascade' }).notNull(),
  attachmentId: integer("attachment_id").references(() => hydrometerAttachments.id, { onDelete: 'cascade' }),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
  specificGravityRaw: numeric("specific_gravity_raw", { mode: 'number' }).notNull(),
  temperatureC: numeric("temperature_c", { mode: 'number' }),
  battery: numeric("battery", { mode: 'number' }),
  rssi: integer("rssi"),
  rawPayload: jsonb("raw_payload").notNull()
}, (t) => [
  index("ix_hydrometer_readings_attachment_recorded").on(t.attachmentId, t.recordedAt),
  index("ix_hydrometer_readings_hydrometer_recorded").on(t.hydrometerId, t.recordedAt),
  index("ix_hydrometer_readings_unattached_recorded").on(t.recordedAt).where(sql`${t.attachmentId} IS NULL`),
  check("hydrometer_readings_gravity_range_check", sql`${t.specificGravityRaw} >= 0.980 AND ${t.specificGravityRaw} <= 1.200`),
  check("hydrometer_readings_temperature_range_check", sql`${t.temperatureC} IS NULL OR (${t.temperatureC} >= -10 AND ${t.temperatureC} <= 60)`)
]);



// One row per MCP tool call (docs/plans/mcp-server.md, "Usage log"): who, through
// which AI app (the OAuth client id), what, and how it went. Written fail-soft after
// the call answers (src/mcp/toolCallLog.ts). No arguments or results are stored.
// WorkOS keeps the same consent id across access token refreshes.
export const mcpConsents = pgTable('mcp_consents', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  consentHash: text('consent_hash').notNull(),
  firstIssuedAt: timestamp('first_issued_at', { withTimezone: true }).notNull(),
}, t => [primaryKey({ columns: [t.userId, t.consentHash] })]);

export const mcpToolCalls = pgTable("mcp_tool_calls", {
  id: bigint("id", { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
  calledAt: timestamp("called_at", { withTimezone: true }).defaultNow().notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  oauthClientId: text("oauth_client_id").notNull(),
  tool: text("tool").notNull(),
  batchId: integer("batch_id"),
  outcome: text("outcome").notNull(),
  error: text("error"),
  durationMs: integer("duration_ms").notNull()
}, (t) => [
  index("ix_mcp_tool_calls_user_called").on(t.userId, t.calledAt),
  check("mcp_tool_calls_outcome_check", sql`${t.outcome} IN ('ok', 'error')`),
  check("mcp_tool_calls_oauth_client_id_length_check", sql`length(${t.oauthClientId}) <= 500`),
  check("mcp_tool_calls_tool_length_check", sql`length(${t.tool}) <= 100`),
  check("mcp_tool_calls_error_length_check", sql`length(${t.error}) <= 1000`)
]);
