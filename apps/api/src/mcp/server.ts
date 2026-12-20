import {
  McpServer,
  createMcpHandler,
  type AuthInfo,
  type CallToolResult,
  type ToolAnnotations,
  type ToolCallback,
} from '@modelcontextprotocol/server';
import { z } from 'zod';
import { ApiError, apiClientFor, ok, type ApiClient } from './apiClient.js';
import { ToolInputError, compact, compactForBatch, fromGallons, round, toApiDate, toGallons } from './format.js';
import type { InProcessUser } from './inProcess.js';
import { MCP_INSTRUCTIONS } from './instructions.js';
import type { McpCaller } from './oauth.js';
import { recordMcpToolCall } from './toolCallLog.js';
import type { Hono } from 'hono';

const READ: ToolAnnotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WRITE: ToolAnnotations = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
// Overwrites what's saved (a batch's recipe text, a profile field), so hosts may ask first.
const UPDATE: ToolAnnotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };
const CREATES_BATCH = new Set(['create_batch', 'duplicate_batch']);
const DELETE: ToolAnnotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

// Shared argument shapes. Descriptions are what the model reads, so they say units and formats.
const batchId = z.number().int().positive().describe('The batch id, from list_batches.');
const date = (what: string) =>
  z
    .string()
    .optional()
    .describe(`${what}: YYYY-MM-DD, or an ISO 8601 date-time with the user's UTC offset when they gave a time. Leave out for now.`);
const notes = z.string().max(10000).optional();
const specificGravity = (label: string) =>
  z.number().min(0.9).max(1.3).describe(`${label}, as specific gravity (e.g. 1.105).`);
const volumeUnit = z.enum(['gallons', 'liters']);

export const GET_BATCH_SECTIONS = [
  'stats',
  'ingredients',
  'readings',
  'stepFeeds',
  'nutrientAdditions',
  'notes',
  'tastingNotes',
  'bottlings',
  'phReadings',
  'temperatureReadings',
  'hydrometer',
] as const;
type BatchSection = (typeof GET_BATCH_SECTIONS)[number];

export const ENTRY_KINDS = [
  'reading',
  'note',
  'ingredient',
  'stepFeed',
  'nutrientAddition',
  'tastingNote',
  'bottling',
  'phReading',
  'temperatureReading',
] as const;
type EntryKind = (typeof ENTRY_KINDS)[number];

function textResult(value: unknown): CallToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(value) }] };
}

function errorResult(message: string): CallToolResult {
  return { content: [{ type: 'text', text: message }], isError: true };
}

/** Turns a failure into words the model can act on. */
function toolError(error: unknown): CallToolResult {
  if (error instanceof ToolInputError) return errorResult(error.message);
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return errorResult(`${error.message}. It may have been deleted, or the id is wrong: check with list_batches or get_batch.`);
    }
    if (error.status === 429) return errorResult('Batch Journal is rate-limiting this account. Wait a few minutes before trying again.');
    if (error.status >= 500) {
      return errorResult('Batch Journal hit an error on its side. Try once more; if it fails again, tell the user to try later.');
    }
    return errorResult(`Batch Journal rejected this: ${error.message}`);
  }
  return errorResult('Batch Journal hit an unexpected error. Try once more; if it fails again, tell the user to try later.');
}

type Volume = { volume: number; unit: string };

function batchVolume(batch: { gallons: number | string; unitKey?: string | null }): Volume {
  const unit = batch.unitKey === 'liters' ? 'liters' : 'gallons';
  return { volume: round(fromGallons(Number(batch.gallons), unit), 2), unit };
}

async function unitIdForKey(api: ApiClient, key: string): Promise<number> {
  const units = await ok(api.units.index.$get());
  const unit = units.find(u => u.key === key);
  if (!unit) throw new Error(`Unit with key "${key}" is missing`);
  return unit.id;
}

/**
 * The tools, for one verified user. A fresh server per request (stateless Streamable
 * HTTP): `app` is what the tools call in-process (./apiClient.ts); `oauthClientId` is the
 * AI app, for the usage log.
 */
export function buildMcpServer(app: Pick<Hono<any>, 'request'>, user: InProcessUser, oauthClientId: string | null): McpServer {
  const api = apiClientFor(app, user);
  const server = new McpServer(
    { name: 'meadcorner', title: 'Batch Journal', version: '0.1.0' },
    { instructions: MCP_INSTRUCTIONS }
  );

  /**
   * Registers a tool whose body returns plain data. Failures become `isError` results, and
   * every call is logged after it answers (never awaited).
   */
  function tool<I extends z.ZodObject>(
    name: string,
    config: { title: string; description: string; input: I; annotations: ToolAnnotations },
    run: (args: z.infer<I>) => Promise<unknown>
  ) {
    server.registerTool(
      name,
      { title: config.title, description: config.description, inputSchema: config.input, annotations: config.annotations },
      (async (rawArgs: unknown): Promise<CallToolResult> => {
        const args = rawArgs as z.infer<I>;
        const started = Date.now();
        let result: CallToolResult;
        let error: string | null = null;
        let output: unknown;
        try {
          output = await run(args);
          result = textResult(output);
        } catch (caught) {
          if (!(caught instanceof ToolInputError) && !(caught instanceof ApiError && caught.status < 500)) {
            console.error(`[MCP] ${name} failed`);
          }
          // Provider and validation messages may contain journal data. Persist categories only.
          error = caught instanceof ApiError ? `HTTP ${caught.status}`
            : caught instanceof ToolInputError ? 'Invalid input' : 'Internal error';
          result = toolError(caught);
        }
        if (oauthClientId !== null) {
          // A batch the call created is the one to log (duplicate_batch's argument is its source).
          const id = CREATES_BATCH.has(name)
            ? (output as { created?: { id?: unknown } } | undefined)?.created?.id
            : (args as { batchId?: unknown }).batchId;
          recordMcpToolCall({
            userId: user.id,
            oauthClientId,
            tool: name,
            batchId: typeof id === 'number' && Number.isInteger(id) && id > 0 && id < 2 ** 31 ? id : null,
            outcome: result.isError ? 'error' : 'ok',
            error,
            durationMs: Date.now() - started,
          });
        }
        return result;
      }) as ToolCallback<I>
    );
  }

  // ---------------------------------------------------------------- read

  tool(
    'get_account',
    {
      title: 'Get account',
      description:
        "The signed-in user's Batch Journal profile and preferred volume unit, plus how to use these tools. Call this first in a conversation.",
      input: z.object({}),
      annotations: READ,
    },
    async () => {
      const [me, units] = await Promise.all([ok(api.users.me.$get()), ok(api.units.index.$get())]);
      const preferred = units.find(u => u.id === me.preferredVolumeUnitId);
      return {
        account: compact({
          email: me.email,
          displayName: me.displayName,
          username: me.username,
          bio: me.bio,
          isProfilePublic: me.isProfilePublic,
          preferredVolumeUnit: preferred?.key ?? 'gallons',
          emailOnLikes: me.emailLikesEnabled,
        }),
        // UTC: the user's own calendar day can differ. See the date guidance in howToUse.
        nowUtc: new Date().toISOString(),
        howToUse: MCP_INSTRUCTIONS,
      };
    }
  );

  tool(
    'list_batches',
    {
      title: 'List batches',
      description:
        "The user's batches, newest first: id, name, start date, volume and whether fermentation is complete. Use it to find a batch's id.",
      input: z.object({
        status: z
          .enum(['active', 'completed', 'all'])
          .optional()
          .describe('active = still fermenting, completed = fermentation marked complete. Default all.'),
        search: z.string().optional().describe('Only batches whose name contains this text (case-insensitive).'),
      }),
      annotations: READ,
    },
    async ({ status = 'all', search }) => {
      const batches = await ok(api.batches.index.$get());
      const needle = search?.trim().toLowerCase();
      const rows = batches
        .filter(b => status === 'all' || (status === 'completed') === b.fermentationCompleted)
        .filter(b => !needle || b.name.toLowerCase().includes(needle))
        .sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)))
        .map(b =>
          compact({
            id: b.id,
            name: b.name,
            description: b.description,
            startDate: b.startDate,
            ...batchVolume(b),
            fermentationCompleted: b.fermentationCompleted,
            fermentationCompletedAt: b.fermentationCompletedAt,
            isPublic: b.isPublic,
          })
        );
      return { count: rows.length, batches: rows };
    }
  );

  tool(
    'get_batch',
    {
      title: 'Get batch',
      description:
        "Everything about one batch: details, recipe instructions, fermentation stats (ABV, attenuation, OG/FG, stall detection), ingredients and every journal entry. Pass `sections` to fetch only part of it. Entry ids are what delete_batch_entry needs.",
      input: z.object({
        batchId,
        sections: z
          .array(z.enum(GET_BATCH_SECTIONS))
          .optional()
          .describe('Only these sections; [] for the batch details alone. Default all. "hydrometer" is the attached digital hydrometer\'s gravity and temperature series.'),
      }),
      annotations: READ,
    },
    async ({ batchId: id, sections }) => {
      const param = { batchId: String(id) };
      const batch = await ok(api.batches[':id'].$get({ param: { id: String(id) } }));
      // Omitted means everything; an empty list means just the batch's own details.
      const wanted = new Set<BatchSection>(sections ?? GET_BATCH_SECTIONS);
      const b = api.batches[':batchId'];
      const loaders: Record<BatchSection, () => Promise<unknown>> = {
        stats: () => ok(b['fermentation-stats'].$get({ param })),
        ingredients: () => ok(b.ingredients.$get({ param })),
        readings: () => ok(b.readings.$get({ param })),
        stepFeeds: () => ok(b['step-feeds'].$get({ param })),
        nutrientAdditions: () => ok(b['nutrient-additions'].$get({ param })),
        notes: () => ok(b.notes.$get({ param })),
        tastingNotes: () => ok(b['tasting-notes'].$get({ param })),
        bottlings: () => ok(b.bottlings.$get({ param })),
        phReadings: () => ok(b['ph-readings'].$get({ param })),
        temperatureReadings: () => ok(b['temperature-readings'].$get({ param })),
        hydrometer: () => ok(b['hydrometer-readings'].$get({ param, query: { maxPoints: '48' } })),
      };
      const entries = await Promise.all(
        GET_BATCH_SECTIONS.filter(s => wanted.has(s)).map(async s => [s, compactForBatch(await loaders[s]())] as const)
      );
      return {
        batch: compact({
          id: batch.id,
          name: batch.name,
          description: batch.description,
          startDate: batch.startDate,
          ...batchVolume(batch),
          fermentationCompleted: batch.fermentationCompleted,
          fermentationCompletedAt: batch.fermentationCompletedAt,
          recipeInstructions: batch.recipeInstructions,
          color: batch.color,
          isPublic: batch.isPublic,
          showInCommunity: batch.showInCommunity,
          likeCount: batch.likeCount,
        }),
        ...Object.fromEntries(entries),
      };
    }
  );

  tool(
    'list_ingredients',
    {
      title: 'List ingredients',
      description:
        "Ingredients the user can add to a batch: Batch Journal's shared list plus their own (custom: true). Ids are what add_batch_ingredient and log_nutrient_addition need. Search by name; if nothing fits, create_ingredient adds one.",
      input: z.object({
        search: z.string().optional().describe('Only ingredients whose name contains this text (case-insensitive).'),
        category: z.string().optional().describe('Only this category, by name (see get_reference_data).'),
      }),
      annotations: READ,
    },
    async ({ search, category }) => {
      const [ingredients, categories] = await Promise.all([
        ok(api.ingredients.index.$get()),
        ok(api.ingredientCategories.index.$get()),
      ]);
      const categoryName = new Map(categories.map(c => [c.id, c.name]));
      const needle = search?.trim().toLowerCase();
      const wantedCategory = category?.trim().toLowerCase();
      const rows = ingredients
        .map(i => ({ id: i.id, name: i.name, category: categoryName.get(i.categoryId) ?? null, custom: i.userId !== null }))
        .filter(i => !needle || i.name.toLowerCase().includes(needle))
        .filter(i => !wantedCategory || i.category?.toLowerCase() === wantedCategory);
      const LIMIT = 100;
      return {
        count: rows.length,
        ingredients: rows.slice(0, LIMIT),
        ...(rows.length > LIMIT ? { note: `Showing ${LIMIT} of ${rows.length}. Search to narrow it.` } : {}),
      };
    }
  );

  tool(
    'get_reference_data',
    {
      title: 'Get reference data',
      description:
        'The ids write tools need: units (for ingredient amounts, nutrient additions and bottle sizes), ingredient categories and carbonation types.',
      input: z.object({}),
      annotations: READ,
    },
    async () => {
      const [units, categories, carbonationTypes] = await Promise.all([
        ok(api.units.index.$get()),
        ok(api.ingredientCategories.index.$get()),
        ok(api.carbonationTypes.index.$get()),
      ]);
      return {
        units: units.map(u => compact({ id: u.id, name: u.name, abbreviation: u.abbreviation })),
        ingredientCategories: categories.map(c => ({ id: c.id, name: c.name })),
        carbonationTypes: carbonationTypes.map(c => compact({ id: c.id, name: c.name, description: c.description })),
      };
    }
  );

  tool(
    'get_insights',
    {
      title: 'Get insights',
      description:
        "Across all the user's batches: totals (volume brewed, batches, bottles, average rating), fermentation results per batch, most-used ingredients and tasting ratings.",
      input: z.object({}),
      annotations: READ,
    },
    async () => {
      const [overview, fermentation, ingredientUsage, tasting] = await Promise.all([
        ok(api.insights.overview.$get()),
        ok(api.insights['fermentation-trends'].$get()),
        ok(api.insights['ingredient-usage'].$get()),
        ok(api.insights['tasting-feedback'].$get()),
      ]);
      return compact({ overview, fermentation, ingredientUsage, tasting });
    }
  );

  tool(
    'list_hydrometers',
    {
      title: 'List hydrometers',
      description:
        "The user's digital hydrometers (RAPT Pill, Tilt): status, when each last reported, battery, and which batch it is attached to. For an attached device's gravity and temperature, use get_batch's hydrometer section. Attaching and calibrating happen in the app.",
      input: z.object({}),
      annotations: READ,
    },
    async () => ({ hydrometers: compact(await ok(api.hydrometers.index.$get())) })
  );

  // ---------------------------------------------------------------- write

  tool(
    'create_batch',
    {
      title: 'Create batch',
      description: 'Start a new batch. Returns its id; add ingredients and readings with the other tools.',
      input: z.object({
        name: z.string().min(1).max(50),
        description: z.string().max(100).optional().describe('One line, e.g. the style.'),
        volume: z.number().positive().describe('Batch volume, in volumeUnit.'),
        volumeUnit: volumeUnit.describe("The unit volume is in. Use the user's preferred unit (get_account) unless they said otherwise."),
        startDate: date('Brew day'),
        color: z.string().max(50).optional(),
      }),
      annotations: WRITE,
    },
    async ({ name, description, volume, volumeUnit: unit, startDate, color }) => {
      const gallons = toGallons(volume, unit);
      if (gallons > 1000) throw new ToolInputError('Batches can be at most 1000 gallons.');
      const created = await ok(
        api.batches.index.$post({
          json: {
            name,
            description,
            gallons,
            startDate: toApiDate(startDate, 'startDate'),
            color,
            preferredVolumeUnitId: await unitIdForKey(api, unit),
          },
        })
      );
      return { created: compact({ id: created.id, name: created.name, startDate: created.startDate, volume, volumeUnit: unit }) };
    }
  );

  tool(
    'update_batch',
    {
      title: 'Update batch',
      description:
        "Change a batch's details, write its recipe instructions, or mark fermentation complete. Only the fields given change.",
      input: z.object({
        batchId,
        name: z.string().min(1).max(50).optional(),
        description: z.string().max(100).optional(),
        volume: z.number().positive().optional(),
        volumeUnit: volumeUnit
          .optional()
          .describe("The unit volume is in, and the unit the apps show this batch in. Alone, it only changes the display unit. Default: the batch's current unit."),
        startDate: date('Brew day'),
        fermentationCompleted: z.boolean().optional(),
        fermentationCompletedAt: date('When fermentation finished (with fermentationCompleted: true)'),
        recipeInstructions: z.string().max(10000).optional().describe('Replaces the whole recipe text. Read it with get_batch first to edit it.'),
        color: z.string().max(50).optional(),
      }),
      annotations: UPDATE,
    },
    async args => {
      let gallons: number | undefined;
      let preferredVolumeUnitId: number | undefined;
      const needsCurrent = args.volume !== undefined || (args.fermentationCompleted && args.fermentationCompletedAt === undefined);
      const current = needsCurrent ? await ok(api.batches[':id'].$get({ param: { id: String(args.batchId) } })) : undefined;
      if (args.volume !== undefined && current) {
        const unit = args.volumeUnit ?? (current.unitKey === 'liters' ? 'liters' : 'gallons');
        gallons = toGallons(args.volume, unit);
        if (gallons > 1000) throw new ToolInputError('Batches can be at most 1000 gallons.');
      }
      // The unit alone changes only how the apps show the volume; the stored gallons stay.
      if (args.volumeUnit) preferredVolumeUnitId = await unitIdForKey(api, args.volumeUnit);
      // Marking a batch complete defaults its date to now; one already complete keeps its date.
      const completedAt =
        args.fermentationCompletedAt !== undefined
          ? toApiDate(args.fermentationCompletedAt, 'fermentationCompletedAt')
          : !args.fermentationCompleted
            ? undefined
            : current?.fermentationCompleted && current.fermentationCompletedAt
              ? String(current.fermentationCompletedAt) // the route wants a date with `true`; resend the saved one
              : toApiDate(undefined);
      const updated = await ok(
        api.batches[':id'].$put({
          param: { id: String(args.batchId) },
          json: {
            name: args.name,
            description: args.description,
            gallons,
            preferredVolumeUnitId,
            startDate: args.startDate === undefined ? undefined : toApiDate(args.startDate, 'startDate'),
            fermentationCompleted: args.fermentationCompleted,
            fermentationCompletedAt: args.fermentationCompleted === false ? undefined : completedAt,
            recipeInstructions: args.recipeInstructions,
            color: args.color,
          },
        })
      );
      return { updated: compact({ id: updated.id, name: updated.name, fermentationCompleted: updated.fermentationCompleted }) };
    }
  );

  tool(
    'duplicate_batch',
    {
      title: 'Duplicate batch',
      description: 'Start a new batch from an existing one: same volume, recipe instructions and ingredients, with a new name and brew day. Journal entries are not copied.',
      input: z.object({ batchId, name: z.string().min(1).max(50), startDate: date('Brew day of the new batch') }),
      annotations: WRITE,
    },
    async ({ batchId: id, name, startDate }) => {
      const created = await ok(
        api.batches[':id'].duplicate.$post({
          param: { id: String(id) },
          json: { name, startDate: toApiDate(startDate, 'startDate') },
        })
      );
      return { created: compact(created) };
    }
  );

  const param = (id: number) => ({ batchId: String(id) });

  tool(
    'log_gravity_reading',
    {
      title: 'Log gravity reading',
      description:
        'Log a hydrometer or refractometer gravity reading on a batch. Mark the reading that ends fermentation as final: that also marks the batch complete as of the reading date, as the apps do (a batch already complete keeps its date).',
      input: z.object({
        batchId,
        specificGravity: specificGravity('The reading'),
        date: date('When it was taken'),
        isFinal: z.boolean().optional().describe('True for the final gravity reading.'),
        notes,
      }),
      annotations: WRITE,
    },
    async ({ batchId: id, specificGravity: sg, date: when, isFinal, notes: text }) => {
      // Same as the web app: a final reading completes the batch on the reading's date. The
      // route does both in one transaction, so a failure leaves neither.
      const logged = await ok(
        api.batches[':batchId'].readings.$post({
          param: param(id),
          json: { specificGravity: sg, date: toApiDate(when), isFinal, notes: text, completeBatch: isFinal },
        })
      );
      // Complete either way: by this reading, or already (keeping its own completion date).
      return isFinal ? { logged: compactForBatch(logged), batchComplete: true } : { logged: compactForBatch(logged) };
    }
  );

  tool(
    'log_ph_reading',
    {
      title: 'Log pH reading',
      description: 'Log a pH reading on a batch.',
      input: z.object({ batchId, ph: z.number().min(0).max(14), date: date('When it was taken'), notes }),
      annotations: WRITE,
    },
    async ({ batchId: id, ph, date: when, notes: text }) => ({
      logged: compactForBatch(
        await ok(api.batches[':batchId']['ph-readings'].$post({ param: param(id), json: { phValue: ph, date: toApiDate(when), notes: text } }))
      ),
    })
  );

  tool(
    'log_temperature_reading',
    {
      title: 'Log temperature reading',
      description: 'Log a fermentation temperature on a batch.',
      input: z.object({
        batchId,
        temperature: z.number().describe('20–140 °F or -7–60 °C.'),
        unit: z.enum(['F', 'C']),
        date: date('When it was taken'),
        notes,
      }),
      annotations: WRITE,
    },
    async ({ batchId: id, temperature, unit, date: when, notes: text }) => {
      const json = { temperature, unit, date: toApiDate(when), notes: text };
      return { logged: compactForBatch(await ok(api.batches[':batchId']['temperature-readings'].$post({ param: param(id), json }))) };
    }
  );

  tool(
    'add_note',
    {
      title: 'Add note',
      description: "Add a journal note to a batch (racking, degassing, observations, anything that isn't a reading).",
      input: z.object({
        batchId,
        content: z.string().min(1).max(10000),
        title: z.string().max(255).optional(),
        date: date('When it happened'),
      }),
      annotations: WRITE,
    },
    async ({ batchId: id, content, title, date: when }) => ({
      added: compactForBatch(await ok(api.batches[':batchId'].notes.$post({ param: param(id), json: { content, title, date: toApiDate(when) } }))),
    })
  );

  tool(
    'add_batch_ingredient',
    {
      title: 'Add batch ingredient',
      description:
        "Add an ingredient to a batch's recipe (honey, fruit, yeast, spices…). For nutrients added during fermentation use log_nutrient_addition instead.",
      input: z.object({
        batchId,
        ingredientId: z.number().int().positive().describe('From list_ingredients.'),
        amount: z.number().positive(),
        unitId: z.number().int().positive().describe('From get_reference_data units.'),
        notes,
      }),
      annotations: WRITE,
    },
    async ({ batchId: id, ingredientId, amount, unitId, notes: text }) => ({
      added: compactForBatch(await ok(api.batches[':batchId'].ingredients.$post({ param: param(id), json: { ingredientId, amount, unitId, notes: text } }))),
    })
  );

  tool(
    'create_ingredient',
    {
      title: 'Create ingredient',
      description:
        "Add a custom ingredient to the user's own list, when list_ingredients has nothing that fits. Search first to avoid duplicates.",
      input: z.object({
        name: z.string().min(1).max(255),
        categoryId: z.number().int().positive().describe('From get_reference_data ingredientCategories.'),
        description: z.string().max(5000).optional(),
      }),
      annotations: WRITE,
    },
    async ({ name, categoryId, description }) => {
      const created = await ok(api.ingredients.index.$post({ json: { name, categoryId, description } }));
      return { created: compact({ id: created.id, name: created.name, categoryId: created.categoryId }) };
    }
  );

  tool(
    'log_step_feed',
    {
      title: 'Log step feed',
      description:
        'Log a step feed (more honey or sugar added mid-fermentation): gravity before and after. Batch Journal uses these to compute ABV across feeds.',
      input: z.object({
        batchId,
        preFeedingSg: specificGravity('Gravity just before feeding'),
        postFeedingSg: specificGravity('Gravity just after feeding; at least preFeedingSg'),
        date: date('When it was fed'),
        volumeAdded: z.number().nonnegative().optional().describe('Volume the feed added, if any.'),
        volumeAddedUnit: volumeUnit.optional().describe('Unit of volumeAdded. Default: gallons.'),
        ingredientsNote: z.string().max(1000).optional().describe('What was added, e.g. "1 lb wildflower honey".'),
        notes,
      }),
      annotations: WRITE,
    },
    async args => {
      if (args.postFeedingSg < args.preFeedingSg) {
        throw new ToolInputError('postFeedingSg must be at least preFeedingSg: feeding raises gravity.');
      }
      const json = {
        date: toApiDate(args.date),
        preFeedingSg: args.preFeedingSg,
        postFeedingSg: args.postFeedingSg,
        volumeChange: args.volumeAdded,
        volumeChangeUnitId: args.volumeAdded === undefined ? undefined : await unitIdForKey(api, args.volumeAddedUnit ?? 'gallons'),
        ingredientsNote: args.ingredientsNote,
        notes: args.notes,
      };
      return { logged: compactForBatch(await ok(api.batches[':batchId']['step-feeds'].$post({ param: param(args.batchId), json }))) };
    }
  );

  tool(
    'log_nutrient_addition',
    {
      title: 'Log nutrient addition',
      description: 'Log a yeast nutrient addition (Fermaid-O, Fermaid-K, DAP…) on a batch.',
      input: z.object({
        batchId,
        ingredientId: z.number().int().positive().describe('The nutrient, from list_ingredients.'),
        amount: z.number().positive(),
        unitId: z.number().int().positive().describe('From get_reference_data units, e.g. grams.'),
        date: date('When it was added'),
        note: z.string().max(10000).optional(),
      }),
      annotations: WRITE,
    },
    async ({ batchId: id, ingredientId, amount, unitId, date: when, note }) => {
      const json = { ingredientId, amount, unitId, date: toApiDate(when), note };
      return { logged: compactForBatch(await ok(api.batches[':batchId']['nutrient-additions'].$post({ param: param(id), json }))) };
    }
  );

  tool(
    'add_tasting_note',
    {
      title: 'Add tasting note',
      description: 'Record a tasting of a batch with a 1–5 rating.',
      input: z.object({
        batchId,
        rating: z.number().int().min(1).max(5),
        notes: z.string().max(10000).optional().describe('Aroma, flavor, mouthfeel…'),
        date: date('When it was tasted'),
      }),
      annotations: WRITE,
    },
    async ({ batchId: id, rating, notes: text, date: when }) => ({
      added: compactForBatch(await ok(api.batches[':batchId']['tasting-notes'].$post({ param: param(id), json: { rating, notes: text, date: toApiDate(when) } }))),
    })
  );

  tool(
    'record_bottling',
    {
      title: 'Record bottling',
      description: 'Record bottling a batch: how many bottles, their size and the carbonation.',
      input: z.object({
        batchId,
        bottleCount: z.number().int().positive(),
        bottleSize: z.number().int().positive().describe('Size of each bottle, in unitId, e.g. 750 with a milliliters unit.'),
        unitId: z.number().int().positive().describe('Unit of bottleSize, from get_reference_data units.'),
        carbonationTypeId: z.number().int().positive().describe('From get_reference_data carbonationTypes.'),
        date: date('Bottling day'),
        notes,
      }),
      annotations: WRITE,
    },
    async ({ batchId: id, date: when, notes: text, ...rest }) => ({
      recorded: compactForBatch(await ok(api.batches[':batchId'].bottlings.$post({ param: param(id), json: { ...rest, notes: text, date: toApiDate(when) } }))),
    })
  );

  tool(
    'update_profile',
    {
      title: 'Update profile',
      description:
        "Change the user's display name, username, bio, preferred volume unit or like-notification emails. Making the profile public is done in the app.",
      input: z.object({
        displayName: z.string().trim().min(1).max(50).optional(),
        username: z
          .string()
          .trim()
          .min(3)
          .max(20)
          .regex(/^[a-z0-9_]+$/)
          .optional()
          .describe('Lowercase letters, numbers and underscores.'),
        bio: z.string().max(280).optional(),
        preferredVolumeUnit: volumeUnit.optional(),
        emailOnLikes: z.boolean().optional().describe('Email the user when someone likes their batch.'),
      }),
      annotations: UPDATE,
    },
    async ({ displayName, username, bio, preferredVolumeUnit, emailOnLikes }) => {
      const updated = await ok(
        api.users.me.$patch({
          json: {
            displayName,
            username,
            bio,
            emailLikesEnabled: emailOnLikes,
            preferredVolumeUnitId: preferredVolumeUnit ? await unitIdForKey(api, preferredVolumeUnit) : undefined,
          },
        })
      );
      return {
        updated: compact({
          displayName: updated.displayName,
          username: updated.username,
          bio: updated.bio,
          preferredVolumeUnit,
          emailOnLikes: updated.emailLikesEnabled,
        }),
      };
    }
  );

  // ---------------------------------------------------------------- delete

  tool(
    'delete_batch_entry',
    {
      title: 'Delete batch entry',
      description:
        'Permanently delete one journal entry from a batch (a reading, note, ingredient line, step feed, nutrient addition, tasting note or bottling), e.g. one logged by mistake. Get the entry id from get_batch. Confirm with the user first. Batches themselves cannot be deleted here.',
      input: z.object({
        batchId,
        kind: z.enum(ENTRY_KINDS).describe('reading = gravity reading.'),
        entryId: z.number().int().positive().describe('The entry id, from get_batch.'),
      }),
      annotations: DELETE,
    },
    async ({ batchId: id, kind, entryId }) => {
      const b = api.batches[':batchId'];
      const p = { batchId: String(id), id: String(entryId) };
      const deleters: Record<EntryKind, () => Promise<unknown>> = {
        reading: () => ok(b.readings[':readingId'].$delete({ param: { batchId: String(id), readingId: String(entryId) } })),
        note: () => ok(b.notes[':id'].$delete({ param: p })),
        ingredient: () => ok(b.ingredients[':id'].$delete({ param: p })),
        stepFeed: () => ok(b['step-feeds'][':id'].$delete({ param: p })),
        nutrientAddition: () => ok(b['nutrient-additions'][':id'].$delete({ param: p })),
        tastingNote: () => ok(b['tasting-notes'][':id'].$delete({ param: p })),
        bottling: () => ok(b.bottlings[':id'].$delete({ param: p })),
        phReading: () => ok(b['ph-readings'][':id'].$delete({ param: p })),
        temperatureReading: () => ok(b['temperature-readings'][':id'].$delete({ param: p })),
      };
      await deleters[kind]();
      return { deleted: { batchId: id, kind, entryId } };
    }
  );

  return server;
}

/** The verified caller travels to the server factory on the SDK's pass-through AuthInfo. */
export function mcpAuthInfo(caller: McpCaller): AuthInfo {
  return { token: 'verified', clientId: caller.oauthClientId, scopes: [], extra: { user: caller.user } };
}

/**
 * Stateless Streamable HTTP: a fresh server per request, built for the user the door
 * verified (./oauth.ts). `app` is the API the tools call in-process.
 */
export function makeMcpRequestHandler(app: Pick<Hono<any>, 'request'>) {
  const handler = createMcpHandler(
    ({ authInfo }) => {
      const user = authInfo?.extra?.user as InProcessUser | undefined;
      if (!user?.id) throw new Error('MCP request reached the server without a verified user');
      return buildMcpServer(app, user, authInfo?.clientId ?? 'unknown');
    },
    { onerror: () => console.warn('[MCP] Handler error') }
  );
  return (request: Request, caller: McpCaller, parsedBody?: unknown) =>
    handler.fetch(request, { authInfo: mcpAuthInfo(caller), parsedBody });
}
