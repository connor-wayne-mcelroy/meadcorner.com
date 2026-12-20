// Pre-bottling checklist (FG-29). Derives a few safety checks from data the
// batch already has: gravity readings, step feeds and journal ingredient
// additions.
//
// Only checks the data can support are returned. Where the data can't say
// (too few readings, additions logged on the same day, no carbonation plan
// logged yet), a check reports 'unknown' and describes what was logged rather
// than guessing. Matching by ingredient name never declares a batch ready, and
// an addition the helper can't positively classify as non-fermentable is
// assumed to carry sugar.

export type ChecklistStatus = 'ok' | 'warning' | 'unknown';

export type ChecklistItemId =
  | 'gravity-stable'
  | 'stabilized-before-sweetening'
  | 'sorbate-with-mlf'
  | 'sorbate-and-carbonation';

export interface ChecklistItem {
  id: ChecklistItemId;
  title: string;
  status: ChecklistStatus;
  detail: string;
}

export interface ChecklistReading {
  date: string;
  specificGravity: number;
  isFinal?: boolean | null;
}

export interface ChecklistAddition {
  date: string;
  ingredientName: string;
  categoryName?: string | null;
}

export interface ChecklistStepFeed {
  date: string;
}

export interface BottlingChecklistInput {
  // Pass only while the batch is marked fermentation complete: the date is
  // kept when the flag is unchecked.
  fermentationCompletedAt?: string | null;
  readings: ChecklistReading[];
  additions: ChecklistAddition[];
  stepFeeds?: ChecklistStepFeed[];
}

export type ChecklistSummaryTone = 'warning' | 'neutral' | 'ok';

export interface ChecklistSummary {
  tone: ChecklistSummaryTone;
  label: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
// "Three days apart" with some slack for the time of day each reading was taken.
export const STABLE_MIN_DAYS = 3;
const STABLE_MIN_MS = STABLE_MIN_DAYS * DAY_MS - 12 * 60 * 60 * 1000;
// Readings within half a point (0.0005) count as the same gravity.
const SAME_GRAVITY_TOLERANCE = 0.0005 + 1e-9;

const SORBATE = /sorbate/i;
const SULFITE = /sulfite|sulphite|campden|k-?meta\b|\bso2\b/i;
const MLF = /malolactic|\bml[fb]\b|oenococcus|\bvp41\b|\bch16\b|ml prime/i;
// Sweeteners yeast can't ferment; safe to add without stabilizing.
const NON_FERMENTABLE =
  /lactose|xylitol|erythritol|stevia|sucralose|splenda|monk ?fruit|allulose|sorbitol|glycerin/i;
// Juices added for acidity carry little sugar.
const ACID_JUICE = /\b(lemon|lime)\b/i;
const FERMENTABLE_NAME =
  /\bhoney\b|sugar|syrup|dextrose|sucrose|glucose|fructose|molasses|agave|maple|concentrate|\bjuice\b|\bcider\b|\bmust\b|\bnectar\b/i;
const NOT_SWEETENER_CATEGORY = /^(nutrient|yeast)$/i;
// Additions positively known to add no fermentable sugar. Anything else
// (fruit, unrecognised names) is assumed to, so it restarts the gravity check.
const NON_FERMENTING_CATEGORY = /^(nutrient|yeast|herb|spice)$/i;
const ACID = /\bacids?\b|acid blend|citric|tartaric|\bmalic\b|ascorbic/i;
const TANNIN = /tannin/i;
const CLARIFIER =
  /bentonite|sparkalloid|chitosan|kieselsol|gelatin|pectic|pectinase|isinglass|super-?kleer|\bfinings?\b|clarifier/i;
const OAK = /\boak\b/i;
const SPICE_NAME = /cinnamon|vanilla|\bcloves?\b|nutmeg|cardamom|star anise|allspice|peppercorns?/i;
const WATER = /^\s*(?:(?:distilled|spring|filtered|tap|bottled|ro|reverse osmosis)\s+)?water\s*$/i;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const time = (iso: string) => new Date(iso).getTime();

export function isSorbate(addition: ChecklistAddition): boolean {
  return SORBATE.test(addition.ingredientName);
}

export function isSulfite(addition: ChecklistAddition): boolean {
  return SULFITE.test(addition.ingredientName);
}

export function isMlfCulture(addition: ChecklistAddition): boolean {
  return MLF.test(addition.ingredientName);
}

export function isFermentableSweetener(addition: ChecklistAddition): boolean {
  const name = addition.ingredientName;
  const category = addition.categoryName ?? '';
  // A blend that also names sugar ("stevia sugar blend") may still ferment.
  if (NON_FERMENTABLE.test(name) && !FERMENTABLE_NAME.test(name)) return false;
  if (isSorbate(addition) || isSulfite(addition)) return false;
  if (NOT_SWEETENER_CATEGORY.test(category.trim())) return false;
  if (/^honey$/i.test(category.trim())) return true;
  if (isAcidJuice(name)) return false;
  return FERMENTABLE_NAME.test(name);
}

function isAcidJuice(name: string): boolean {
  return ACID_JUICE.test(name) && !/concentrate|sugar|syrup|\bhoney\b/i.test(name);
}

// True only for additions known to add no fermentable sugar: nutrients, yeast,
// stabilizers, malolactic cultures, acids (including lemon and lime juice),
// tannin, clarifiers, oak, herbs and spices, non-fermentable sweeteners and
// water. Fruit and anything unrecognised return false.
export function isKnownNonFermentable(addition: ChecklistAddition): boolean {
  if (isFermentableSweetener(addition)) return false;
  const name = addition.ingredientName;
  if (NON_FERMENTING_CATEGORY.test((addition.categoryName ?? '').trim())) return true;
  return (
    NON_FERMENTABLE.test(name) ||
    isSorbate(addition) ||
    isSulfite(addition) ||
    isMlfCulture(addition) ||
    isAcidJuice(name) ||
    ACID.test(name) ||
    TANNIN.test(name) ||
    CLARIFIER.test(name) ||
    OAK.test(name) ||
    SPICE_NAME.test(name) ||
    WATER.test(name)
  );
}

function formatSg(sg: number): string {
  return sg.toFixed(3);
}

function pluralDays(days: number): string {
  return days === 1 ? '1 day' : `${days} days`;
}

// "over 4 days", or "within a day" for readings taken close together.
function overSpan(ms: number): string {
  const days = Math.round(ms / DAY_MS);
  return days < 1 ? 'within a day' : `over ${pluralDays(days)}`;
}

// Short local date, e.g. "Nov 12". Hand-rolled so the helper stays free of
// Intl differences between platforms.
function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

// Local calendar day as a sortable number. Ingredient forms capture a date,
// not a time, so additions are only ordered by day.
function dayKey(ms: number): number {
  const d = new Date(ms);
  return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
}

const additionDay = (a: ChecklistAddition) => dayKey(time(a.date));

function listDates(additions: ChecklistAddition[]): string {
  const dates = [
    ...new Set(
      [...additions].sort((a, b) => time(a.date) - time(b.date)).map((a) => formatDate(a.date))
    ),
  ];
  if (dates.length <= 1) return dates.join('');
  return `${dates.slice(0, -1).join(', ')} and ${dates[dates.length - 1]}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function joinAnd(parts: string[]): string {
  return parts.length <= 1
    ? parts.join('')
    : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

// When fermentation ended, as best the data says: the earlier of the
// "fermentation complete" timestamp and the reading marked final.
function fermentationEnd(input: BottlingChecklistInput): number | null {
  const marks: number[] = [];
  if (input.fermentationCompletedAt) marks.push(time(input.fermentationCompletedAt));
  for (const r of input.readings) if (r.isFinal) marks.push(time(r.date));
  const valid = marks.filter((m) => Number.isFinite(m));
  return valid.length ? Math.min(...valid) : null;
}

// Whether an addition was logged on or after the day fermentation ended.
// Compared by day: an addition on the same day as the end may have come after.
function onOrAfterEnd(a: ChecklistAddition, end: number): boolean {
  return additionDay(a) >= dayKey(end);
}

// Sweetener additions that look like backsweetening. Once the end of
// fermentation is known, sugar additions on earlier days are treated as feeds.
function sweeteningAdditions(input: BottlingChecklistInput): ChecklistAddition[] {
  const end = fermentationEnd(input);
  return input.additions
    .filter(isFermentableSweetener)
    .filter((a) => end === null || onOrAfterEnd(a, end))
    .sort((a, b) => time(a.date) - time(b.date));
}

function checkGravityStable(input: BottlingChecklistInput): ChecklistItem {
  const title = 'Gravity is stable';
  // Any sugar added after a reading resets the clock, feed or backsweetening:
  // only readings taken since the last step feed or possibly fermentable
  // addition say whether it has settled. Every addition counts unless it is
  // known to add no sugar, so fruit restarts the check too.
  // Forms capture a date, not a time, so a reading on the same day as an
  // addition may have been taken before it: only later days count.
  const resets: { at: number; label: string }[] = [
    ...(input.stepFeeds ?? []).map((f) => ({ at: time(f.date), label: 'sugar was last added' })),
    ...input.additions
      .filter((a) => !isKnownNonFermentable(a))
      .map((a) => ({
        at: time(a.date),
        label: isFermentableSweetener(a) ? 'sugar was last added' : `${a.ingredientName} was added`,
      })),
  ].filter((r) => Number.isFinite(r.at));
  const lastReset = resets.reduce<{ at: number; label: string } | null>(
    (latest, r) => (latest === null || r.at > latest.at ? r : latest),
    null
  );
  const sinceDay = lastReset ? dayKey(lastReset.at) : -Infinity;
  const readings = input.readings
    .filter((r) => Number.isFinite(r.specificGravity) && dayKey(time(r.date)) > sinceDay)
    .sort((a, b) => time(a.date) - time(b.date));
  const sinceSugar = lastReset ? ` since ${lastReset.label}` : '';

  if (readings.length < 2) {
    return {
      id: 'gravity-stable',
      title,
      status: 'unknown',
      detail: `Not enough readings${sinceSugar} to tell. Take two gravity readings at least ${STABLE_MIN_DAYS} days apart. Matching readings show no measured change over that time, but a stalled fermentation can look the same, so check the gravity is where you expect it to finish.`,
    };
  }

  const latest = readings[readings.length - 1];
  const latestTime = time(latest.date);
  const changed = (span: ChecklistReading[]): ChecklistItem => {
    const earlier = span[0];
    const values = span.map((r) => r.specificGravity);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const over = overSpan(latestTime - time(earlier.date));
    // Describe the end points only when they are the extremes; otherwise a
    // reading in between moved, so give the range.
    const endpointsSpanRange =
      Math.abs(latest.specificGravity - earlier.specificGravity) >= max - min - 1e-9;
    const observed = endpointsSpanRange
      ? `Gravity ${latest.specificGravity < earlier.specificGravity ? 'dropped' : 'rose'} from ${formatSg(earlier.specificGravity)} to ${formatSg(latest.specificGravity)} ${over}`
      : `Gravity readings ranged from ${formatSg(min)} to ${formatSg(max)} ${over}, most recently ${formatSg(latest.specificGravity)}`;
    return {
      id: 'gravity-stable',
      title,
      status: 'warning',
      detail: `${observed}, so fermentation may still be going. Bottling now risks pressure building in the bottles. Wait until readings ${STABLE_MIN_DAYS} days apart match.`,
    };
  };
  const spreadOf = (span: ChecklistReading[]) => {
    const values = span.map((r) => r.specificGravity);
    return Math.max(...values) - Math.min(...values);
  };

  // The most recent reading at least STABLE_MIN_DAYS before the latest one.
  let earlierIndex = -1;
  for (let i = readings.length - 2; i >= 0; i--) {
    if (latestTime - time(readings[i].date) >= STABLE_MIN_MS) {
      earlierIndex = i;
      break;
    }
  }
  if (earlierIndex === -1) {
    // Too close together to show it has settled, but enough to show it hasn't.
    if (spreadOf(readings) > SAME_GRAVITY_TOLERANCE) return changed(readings);
    return {
      id: 'gravity-stable',
      title,
      status: 'unknown',
      detail: `Your readings${sinceSugar} span less than ${STABLE_MIN_DAYS} days. Take another reading at least ${STABLE_MIN_DAYS} days after the first to confirm it has stopped changing.`,
    };
  }

  const span = readings.slice(earlierIndex);
  if (spreadOf(span) > SAME_GRAVITY_TOLERANCE) return changed(span);

  const days = Math.round((latestTime - time(span[0].date)) / DAY_MS);
  const stalledNote =
    latest.specificGravity > 1.015
      ? ' A steady reading this high can also mean a stalled fermentation, so check it is where you expect it to finish.'
      : '';
  return {
    id: 'gravity-stable',
    title,
    status: 'ok',
    detail: `Gravity has held at ${formatSg(latest.specificGravity)} over ${pluralDays(days)}.${stalledNote}`,
  };
}

function checkStabilizedBeforeSweetening(
  input: BottlingChecklistInput,
  sweetenings: ChecklistAddition[]
): ChecklistItem {
  const title = 'Stabilized before backsweetening';
  const end = fermentationEnd(input);
  const endKnown = end !== null;
  // Once the end of fermentation is known, only stabilizers added on or after
  // that day count as stabilizing for bottling: Campden in the must doesn't.
  const counts = (a: ChecklistAddition) => end === null || onOrAfterEnd(a, end);
  const allSorbates = input.additions.filter(isSorbate);
  const allSulfites = input.additions.filter(isSulfite);
  const sorbates = allSorbates.filter(counts);
  const sulfites = allSulfites.filter(counts);
  // Lactic bacteria turn sorbate into an off-aroma, so with a malolactic
  // culture logged the advice is sulfite alone (see checkSorbateWithMlf).
  const mlf = input.additions.some(isMlfCulture);
  const describe = (name: string, list: ChecklistAddition[]) =>
    list.length > 0 ? `${name} on ${listDates(list)}` : null;
  const logged = [describe('sorbate', sorbates), describe('sulfite', sulfites)].filter(
    (s): s is string => s !== null
  );
  const loggedSentence = logged.length ? ` Logged: ${joinAnd(logged)}.` : '';
  const early = [
    describe(
      'sorbate',
      allSorbates.filter((a) => !counts(a))
    ),
    describe(
      'sulfite',
      allSulfites.filter((a) => !counts(a))
    ),
  ].filter((s): s is string => s !== null);
  const earlyNote = early.length
    ? ` ${capitalize(joinAnd(early))} ${early.length > 1 ? 'were' : 'was'} logged before fermentation ended, so ${early.length > 1 ? "they don't" : "it doesn't"} count as stabilizing for bottling.`
    : '';

  if (sweetenings.length === 0) {
    if (logged.length > 0) {
      return {
        id: 'stabilized-before-sweetening',
        title,
        status: 'unknown',
        detail: `No backsweetening logged.${loggedSentence}${earlyNote} The journal can't show whether the doses were enough or that fermentation has stopped, so confirm the gravity holds steady after any sweetening.`,
      };
    }
    // Fruit or anything unrecognised added after fermentation may carry sugar.
    const unclassified =
      end === null
        ? []
        : input.additions
            .filter((a) => onOrAfterEnd(a, end) && !isKnownNonFermentable(a))
            .sort((a, b) => time(a.date) - time(b.date));
    if (unclassified.length > 0) {
      const names = joinAnd([...new Set(unclassified.map((a) => a.ingredientName))]);
      return {
        id: 'stabilized-before-sweetening',
        title,
        status: 'unknown',
        detail: `No backsweetening logged, but ${names} ${unclassified.length > 1 ? 'were' : 'was'} added after fermentation ended (${listDates(unclassified)}). If that added sugar, leftover yeast can ferment it in the bottle, so stabilize first and confirm the gravity holds steady before bottling.${earlyNote}`,
      };
    }
    return {
      id: 'stabilized-before-sweetening',
      title,
      status: 'ok',
      detail:
        (mlf
          ? "No backsweetening logged. With a malolactic culture logged, sorbate isn't an option, and sulfite alone may not stop leftover yeast fermenting added sugar. A non-fermentable sweetener avoids the risk."
          : 'No backsweetening logged. If you sweeten before bottling, add sorbate and sulfite first and wait a day before adding the sugar or honey.') +
        earlyNote,
    };
  }

  const first = sweetenings[0];
  const firstDay = additionDay(first);
  const feedNote = endKnown
    ? ''
    : ' If this was a feed during active fermentation rather than backsweetening, you can ignore this.';
  // By calendar day: the forms record a date, not a time, so a stabilizer
  // logged the same day as the sweetener may have gone in after it.
  const order = (list: ChecklistAddition[]) =>
    list.some((a) => additionDay(a) < firstDay)
      ? 'before'
      : list.some((a) => additionDay(a) === firstDay)
        ? 'tied'
        : 'missing';
  const needed: { name: string; list: ChecklistAddition[] }[] = mlf
    ? [{ name: 'sulfite', list: sulfites }]
    : [
        { name: 'sorbate', list: sorbates },
        { name: 'sulfite', list: sulfites },
      ];
  const status = needed.map((n) => ({ ...n, order: order(n.list) }));
  const missing = status.filter((s) => s.order === 'missing');
  const tied = status.filter((s) => s.order === 'tied');
  const mlfNote = mlf ? ' With a malolactic culture logged, use sulfite rather than sorbate.' : '';

  if (missing.length > 0) {
    const names = missing.map((m) => m.name).join(' or ');
    const neverLogged = missing.some((m) => m.list.length === 0);
    const detail = neverLogged
      ? `${first.ingredientName} was added with no ${names} logged before it. Without ${mlf ? 'it' : 'both'}, leftover yeast can ferment the new sugar in the bottle and over-carbonate it. Add ${mlf ? 'sulfite' : "what's missing"}, then confirm the gravity holds steady before bottling.${mlfNote}`
      : `${first.ingredientName} was added before any ${names} was logged. Yeast may have started on the new sugar in between, so confirm the gravity has held steady since before bottling.`;
    return {
      id: 'stabilized-before-sweetening',
      title,
      status: 'warning',
      detail: `${detail}${earlyNote}${feedNote}`,
    };
  }

  if (tied.length > 0) {
    const names = capitalize(joinAnd(tied.map((t) => t.name)));
    return {
      id: 'stabilized-before-sweetening',
      title,
      status: 'unknown',
      detail: `${names} ${tied.length > 1 ? 'were' : 'was'} logged on the same day as ${first.ingredientName}, so the journal can't show which went in first. Stabilizers should go in about a day before the sweetener; confirm the gravity holds steady before bottling.${earlyNote}${feedNote}`,
    };
  }

  if (mlf) {
    return {
      id: 'stabilized-before-sweetening',
      title,
      status: 'unknown',
      detail: `Sulfite was logged before ${first.ingredientName} was added. With a malolactic culture logged, sorbate isn't an option, and sulfite alone may not stop leftover yeast fermenting the new sugar, so confirm the gravity holds steady before bottling.${earlyNote}${feedNote}`,
    };
  }

  if (!endKnown) {
    // Without an end of fermentation the stabilizers may have gone in the
    // must, long before the sweetener, so they don't establish stabilization.
    return {
      id: 'stabilized-before-sweetening',
      title,
      status: 'unknown',
      detail: `Sorbate and sulfite were logged before ${first.ingredientName} was added.${loggedSentence} With no end of fermentation recorded, the journal can't show they were added to stabilize the finished mead, so confirm the gravity holds steady before bottling.${feedNote}`,
    };
  }

  return {
    id: 'stabilized-before-sweetening',
    title,
    status: 'ok',
    detail: `Sorbate and sulfite were logged after fermentation ended and before ${first.ingredientName} was added.${earlyNote}`,
  };
}

function checkSorbateWithMlf(input: BottlingChecklistInput): ChecklistItem | null {
  if (!input.additions.some(isMlfCulture)) return null;
  const title = 'No sorbate with malolactic bacteria';
  if (input.additions.some(isSorbate)) {
    return {
      id: 'sorbate-with-mlf',
      title,
      status: 'warning',
      detail:
        'A malolactic culture and sorbate are both logged. Lactic bacteria break sorbate down into a geranium-like off-aroma. Stabilize with sulfite alone once malolactic fermentation has finished.',
    };
  }
  return {
    id: 'sorbate-with-mlf',
    title,
    status: 'ok',
    detail:
      'A malolactic culture is logged and no sorbate. Keep it that way: stabilize with sulfite alone once malolactic fermentation has finished.',
  };
}

function checkSorbateAndCarbonation(input: BottlingChecklistInput): ChecklistItem | null {
  if (!input.additions.some(isSorbate)) return null;
  return {
    id: 'sorbate-and-carbonation',
    title: 'Carbonation plan',
    status: 'unknown',
    detail:
      "Sorbate is logged. It stops yeast multiplying but not yeast that is already active, so bottle conditioning with priming sugar is unpredictable. That's fine for a still mead. For a sparkling one, force-carbonating in a keg is more reliable.",
  };
}

export function buildBottlingChecklist(input: BottlingChecklistInput): ChecklistItem[] {
  const sweetenings = sweeteningAdditions(input);
  return [
    checkGravityStable(input),
    checkStabilizedBeforeSweetening(input, sweetenings),
    checkSorbateWithMlf(input),
    checkSorbateAndCarbonation(input),
  ].filter((item): item is ChecklistItem => item !== null);
}

export function countWarnings(items: ChecklistItem[]): number {
  return items.filter((i) => i.status === 'warning').length;
}

// The collapsed card's one-line summary. Only all-ok items read as
// "Nothing flagged"; anything the data couldn't verify is called out.
export function summarizeChecklist(items: ChecklistItem[]): ChecklistSummary {
  const warnings = countWarnings(items);
  if (warnings > 0) {
    return {
      tone: 'warning',
      label: warnings === 1 ? '1 thing to check' : `${warnings} things to check`,
    };
  }
  if (items.some((i) => i.id === 'gravity-stable' && i.status === 'unknown')) {
    return { tone: 'neutral', label: 'Gravity not yet verified' };
  }
  const unknown = items.filter((i) => i.status === 'unknown').length;
  if (unknown > 0) {
    return {
      tone: 'neutral',
      label: unknown === 1 ? '1 thing unverified' : `${unknown} things unverified`,
    };
  }
  return { tone: 'ok', label: 'Nothing flagged' };
}
