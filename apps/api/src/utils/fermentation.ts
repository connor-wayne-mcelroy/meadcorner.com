import {
  ABV_FACTOR,
  finalObservation,
  elapsedDays,
  gravityPointsPerDay,
  signedABV as calculateABV,
  apparentAttenuation as calculateAttenuation,
  calculateOrderedFeedABV,
  type GravityFeed,
  type StepFedABVResult,
} from '@meadcorner/brewing/measurements';

export { calculateABV, calculateAttenuation, type StepFedABVResult };

export interface FermentationReading {
  date: string;
  specificGravity: number;
  isFinal: boolean;
}

export interface StepFeedInput extends GravityFeed {
  date: string;
}

// Where a gravity observation came from. A step feed contributes two: the
// pre-feeding SG (a genuine measurement of fermentation progress) and the
// post-feeding SG (the new baseline after sugar went in).
export type GravitySource = 'reading' | 'step-feed-pre' | 'step-feed-post';

export interface GravityPoint {
  // When the event happened, and the key the series is ordered by. For a step
  // feed point this stays the feed's own timestamp even if the gravity was
  // logged separately later — moving it would let a feed point sort past
  // readings taken in between, and the sugar bump would land on the wrong
  // transition.
  date: string;
  // When the gravity was actually taken, which is what an elapsed-time
  // calculation wants. Differs from date only for a feed point that absorbed a
  // duplicate reading logged before or after the feed itself.
  measuredAt: string;
  specificGravity: number;
  source: GravitySource;
  isFinal: boolean;
  // Whether the user logged this gravity as a standalone reading. Survives a
  // pairing: a feed point that absorbed a duplicate reading keeps the
  // provenance, because collapsing the duplicate must not erase the fact that
  // the value was independently measured. Only OG cares — see deriveOg.
  fromReading: boolean;
}

export interface FermentationStats {
  readings: FermentationReading[];
  gravitySeries: GravityPoint[];
  hasEnoughData: boolean;
  abv: number | null;
  attenuation: number | null;
  fermentationRate: number | null;
  effectiveOG: number | null;
  status: FermentationStatus;
  og: number | null;
  fg: number | null;
  lastDelta: number | null;
  daysSinceLastReading: number | null;
  stepFeedCount: number;
}

// Two gravity observations this close together are the same measurement
// recorded twice — a hydrometer reads to 0.001, so 0.0005 is below the
// resolution anyone can actually log.
const DUPLICATE_SG_EPSILON = 0.0005;

// How far apart a reading and a step feed measurement can sit and still be the
// same observation logged twice. Wide enough for the reading to be entered
// later in the brewing session, narrow enough that an independent check the
// same evening survives. A symmetric window rather than a calendar day: the
// date pickers stamp real wall-clock time, so a UTC day both over-matches
// entries 23 hours apart and under-matches an evening entry that crosses
// midnight UTC.
const DUPLICATE_WINDOW_MS = 12 * 60 * 60 * 1000;

// Average rate at which the yeast worked through sugar, in SG points per day.
// Uses effectiveOG for the same reason attenuation does.
//
// The interval ends where FG was measured, not at the end of the series: a
// batch with a flagged final reading can go on accumulating observations
// afterwards, and spanning the numerator's drop over that extra idle time
// understates the rate.
export function calculateFermentationRate(args: {
  series: GravityPoint[];
  startingGravity: number;
  fg: number;
}): number | null {
  const { series, startingGravity, fg } = args;

  const start = series[0];
  const end = deriveFgPoint(series);
  if (!start || !end) return null;

  return gravityPointsPerDay(startingGravity, fg, elapsedDays(start, end));
}

// Merges gravity readings and step feed pre/post SGs into one chronological
// series. Step feeds carry real hydrometer measurements, so analytics that ask
// "what do we know about this batch's gravity over time" must see them —
// otherwise a batch whose only post-OG measurements came in via step feeds
// looks like it has no data at all.
//
// Callers that log a step feed *and* a matching manual reading for the same day
// would otherwise produce a duplicated point, and a spurious zero delta is
// enough to trip stall detection — so near-identical neighbours are collapsed.
export function buildGravitySeries(
  readings: FermentationReading[],
  stepFeeds: StepFeedInput[]
): GravityPoint[] {
  const sortedStepFeeds = [...stepFeeds].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Orders points that share a timestamp: a standalone reading describes the
  // state before any feed, then each feed's pre-feeding SG immediately followed
  // by its own post-feeding SG. Ranking by source alone would interleave two
  // feeds logged at the same instant as pre, pre, post, post — making the gap
  // between two separate feeds' pre-feeding SGs look like fermentation.
  const tieRank = new Map<GravityPoint, number>();
  const stepFeedPoints: GravityPoint[] = [];
  // How far from its feed each point may look for a duplicate reading: no
  // further than the neighbouring feeds. A reading taken after the next feed
  // was logged is on the far side of that feed's sugar, so whatever it
  // matches, it can't be this feed's post-feeding gravity — and the same goes
  // the other way for a pre-feeding one.
  const pairingBounds = new Map<GravityPoint, { after: number; until: number }>();

  sortedStepFeeds.forEach((step, index) => {
    const pre: GravityPoint = {
      date: step.date,
      measuredAt: step.date,
      specificGravity: step.preFeedingSg,
      source: 'step-feed-pre',
      isFinal: false,
      fromReading: false,
    };
    const post: GravityPoint = {
      date: step.date,
      measuredAt: step.date,
      specificGravity: step.postFeedingSg,
      source: 'step-feed-post',
      isFinal: false,
      fromReading: false,
    };

    tieRank.set(pre, 1 + index * 2);
    tieRank.set(post, 2 + index * 2);
    stepFeedPoints.push(pre, post);

    const previousFeed = sortedStepFeeds[index - 1];
    const nextFeed = sortedStepFeeds[index + 1];
    // A reading stamped with a feed's own time sorts ahead of that feed, so
    // it sits on the earlier side of it: excluded from the pre-feeding search
    // of the feed after, still in reach of the post-feeding one before.
    pairingBounds.set(pre, {
      after: previousFeed ? new Date(previousFeed.date).getTime() : -Infinity,
      until: Infinity,
    });
    pairingBounds.set(post, {
      after: -Infinity,
      until: nextFeed ? new Date(nextFeed.date).getTime() : Infinity,
    });
  });

  // Pairing runs before ordering: when a reading shares its timestamp with the
  // feed, sort order alone can't tell whether it was taken before or after.
  // Driven from the feed points so each one absorbs at most one reading —
  // otherwise two independent same-gravity readings both match the same feed
  // point and both disappear. The nearest in time wins.
  const pairedReadings = new Set<number>();

  for (const point of stepFeedPoints) {
    let nearestIndex = -1;
    let nearestDistance = Infinity;

    for (let i = 0; i < readings.length; i++) {
      if (pairedReadings.has(i)) continue;
      if (Math.abs(readings[i].specificGravity - point.specificGravity) > DUPLICATE_SG_EPSILON) continue;

      // Matching gravity within the window is not evidence enough on its own,
      // because a feed can return the batch to a gravity it already passed
      // through. Direction settles it: you measure before you feed and measure
      // again after, so a reading taken earlier cannot be the post-feeding
      // observation and one taken later cannot be the pre-feeding one. Without
      // this, an OG of 1.100 fed from 1.050 back up to 1.100 loses the OG
      // reading to the post point and the whole first segment vanishes.
      const readingTime = new Date(readings[i].date).getTime();
      const offset = readingTime - new Date(point.date).getTime();
      if (point.source === 'step-feed-pre' && offset > 0) continue;
      if (point.source === 'step-feed-post' && offset < 0) continue;

      const bounds = pairingBounds.get(point)!;
      if (readingTime <= bounds.after || readingTime > bounds.until) continue;

      const distance = Math.abs(offset);
      if (distance > DUPLICATE_WINDOW_MS) continue;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = i;
      }
    }

    if (nearestIndex === -1) continue;
    pairedReadings.add(nearestIndex);

    // The duplicated reading adds nothing but a zero delta, which is enough to
    // trip stall detection, so the feed point is the one that survives. Its
    // source is what keeps a post-feeding SG out of the fermentation deltas —
    // retaining the reading instead would leave the measurement tagged
    // 'reading', and the sugar bump leading into it would count as
    // fermentation. The final-gravity flag is the one thing the feed point
    // cannot express on its own, so carry it across — as is the fact that the
    // user measured this gravity themselves, which is what lets an OG reading
    // logged alongside a same-day first feed still establish the OG.
    //
    // The reading's timestamp is recorded as when the gravity was taken, but
    // only as measuredAt — the point keeps the feed's own date for ordering. A
    // duplicate can sit up to the window away from the feed, so overwriting
    // date would let the point sort past independent readings taken in
    // between, and the sugar bump would then be charged to the wrong
    // transition. The rate reads measuredAt, so it still spans the real
    // interval rather than a truncated one.
    point.fromReading = true;
    point.measuredAt = readings[nearestIndex].date;
    if (readings[nearestIndex].isFinal) point.isFinal = true;
  }

  const keptReadings: GravityPoint[] = readings
    .filter((_reading, index) => !pairedReadings.has(index))
    .map(reading => ({
      date: reading.date,
      measuredAt: reading.date,
      specificGravity: reading.specificGravity,
      source: 'reading' as const,
      isFinal: reading.isFinal,
      fromReading: true,
    }));

  const points = [...keptReadings, ...stepFeedPoints];

  return points
    .map((point, index) => ({ point, index }))
    .sort((a, b) => {
      const byDate =
        new Date(a.point.date).getTime() - new Date(b.point.date).getTime();
      if (byDate !== 0) return byDate;
      const byRank = (tieRank.get(a.point) ?? 0) - (tieRank.get(b.point) ?? 0);
      if (byRank !== 0) return byRank;
      return a.index - b.index;
    })
    .map(entry => entry.point);
}

// Gravity changes attributable to fermentation. The rise from a pre-feeding SG
// to its post-feeding SG is sugar being added, not fermentation running
// backwards, so that transition is skipped: the next real delta is measured
// from the post-feeding baseline. Assumes a series ordered by buildGravitySeries.
export function getFermentationDeltas(series: GravityPoint[]): number[] {
  const deltas: number[] = [];

  for (let i = 1; i < series.length; i++) {
    if (series[i].source === 'step-feed-post') continue;
    deltas.push(series[i].specificGravity - series[i - 1].specificGravity);
  }

  return deltas;
}

// A batch has enough data for analytics once we can observe at least one
// fermentation delta. Step feeds alone don't qualify: a pre/post pair tells us
// what was added, not how far fermentation got.
export function hasEnoughGravityData(series: GravityPoint[]): boolean {
  return getFermentationDeltas(series).length >= 1;
}

// The batch's original gravity, which only a gravity the user actually measured
// can establish. When the earliest point is a bare pre-feeding SG the true OG
// was never recorded — that value is mid-fermentation, and reporting it as the
// starting gravity would overstate attenuation and understate how much sugar
// the batch started with. Everything anchored to OG (ABV, attenuation, rate) is
// withheld in that case; trend, stall and chart data never needed an anchor.
//
// Keyed on provenance rather than source so that an OG reading collapsed into a
// same-day first feed still counts — the duplicate is dropped from the series,
// but the user did measure it.
export function deriveOg(series: GravityPoint[]): number | null {
  const first = series[0];
  if (!first || !first.fromReading) return null;
  return first.specificGravity;
}

// The measurement FG is read from — a flagged final reading if there is one,
// otherwise the most recent observation. Exposed as a point rather than a bare
// number because the rate calculation needs the date it was taken.
export function deriveFgPoint(series: GravityPoint[]): GravityPoint | null {
  return finalObservation(series);
}

export function deriveFg(series: GravityPoint[]): number | null {
  return deriveFgPoint(series)?.specificGravity ?? null;
}

// Recorded feeds can arrive out of order. The calculator already plans in sequence.
export function calculateStepFedABV(args: {
  initialVolumeGal: number;
  og: number;
  fg: number;
  stepFeeds: StepFeedInput[];
}): StepFedABVResult {
  return calculateOrderedFeedABV({ ...args, stepFeeds: sortStepFeeds(args.stepFeeds) });
}

function sortStepFeeds(stepFeeds: StepFeedInput[]): StepFeedInput[] {
  return [...stepFeeds].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}

// The batch's ABV and, when it was step fed, its effective OG — what the stats
// endpoint reports. Both null without a measured OG to anchor to, or without a
// second gravity observation: a single reading would otherwise make og and fg
// equal and report the step feed bumps alone as though they were fermented
// alcohol.
//
// atLatestGravity gives the ABV so far instead, which is what the fermentation
// status judges a sweet finish by. It measures to the latest observation
// rather than a flagged final reading, because a batch reopened after a
// reading was flagged final has fermented on past it. And it counts sugar
// that went in without a step feed being logged — a rise of more than two
// points, as getFermentationStatus reads one — as though it had been: a
// backsweetened batch has still made all the alcohol it made before the honey
// went in, and measuring OG to the latest gravity alone would net the addition
// off against it. The added sugar carries no volume, which honey stirred into
// a batch barely does.
export function calculateBatchAbv(args: {
  series: GravityPoint[];
  stepFeeds: StepFeedInput[];
  initialVolumeGal: number;
  atLatestGravity?: boolean;
}): { abv: number | null; effectiveOG: number | null } {
  const { series, stepFeeds, initialVolumeGal } = args;
  const og = deriveOg(series);
  if (!hasEnoughGravityData(series) || og === null) {
    return { abv: null, effectiveOG: null };
  }

  if (args.atLatestGravity) {
    const segments = splitFermentationSegments(series);
    const lastSegment = segments[segments.length - 1]?.points ?? [];
    const latest = lastSegment[lastSegment.length - 1];
    if (!latest) return { abv: null, effectiveOG: null };

    const sortedSteps = sortStepFeeds(stepFeeds);
    const result = calculateOrderedFeedABV({
      initialVolumeGal,
      og,
      fg: latest.specificGravity,
      stepFeeds: sortedSteps,
    });

    // Each unlogged addition is weighted by the volume it went into, as a
    // logged feed's bump is: the volume after however many feeds preceded it.
    const volumes = [initialVolumeGal];
    for (const step of sortedSteps) {
      volumes.push(volumes[volumes.length - 1] + (step.volumeChangeGal ?? 0));
    }
    let addedVolPoints = 0;
    for (const segment of segments) {
      if (segment.unloggedAddition === null) continue;
      addedVolPoints += segment.unloggedAddition * volumes[segment.feedsBefore];
    }
    const added = addedVolPoints / result.finalVolumeGal;

    return {
      abv: result.abv + added * ABV_FACTOR,
      effectiveOG: stepFeeds.length > 0 || added > 0 ? result.effectiveOG + added : null,
    };
  }

  const fg = deriveFg(series);
  if (fg === null) return { abv: null, effectiveOG: null };

  if (stepFeeds.length > 0) {
    const result = calculateStepFedABV({ initialVolumeGal, og, fg, stepFeeds });
    return { abv: result.abv, effectiveOG: result.effectiveOG };
  }
  return { abv: calculateABV(og, fg), effectiveOG: null };
}

// Gravity is logged to three decimals, but subtracting those decimals in
// binary floating point overshoots — 1.010 − 1.009 lands on 0.0010000000000000009.
// Without slack a batch that moved exactly one point reads as more than one
// point and slips past the no-drop threshold.
const SG_COMPARISON_TOLERANCE = 1e-9;

const DAY_MS = 1000 * 60 * 60 * 24;
// One point (0.001) is a hydrometer's resolution, so movement within it is no
// movement at all.
const NO_DROP_MAX_SG = 0.001;
// How long gravity has to hold before it counts as stopped — the usual "same
// reading three days running" rule. Measured in elapsed time rather than in
// readings, so a RAPT Pill forwarding every few hours and a manual reading
// every few days are judged over the same stretch.
const HOLD_DAYS = 3;
// The longest stretch a rate is worked out over. Readings a week apart are a
// common manual routine; an average over more than that could hide a batch
// that stopped weeks ago, so it says what the batch did, not what it is doing.
const MAX_RATE_WINDOW_DAYS = 7;
// Under two points a day the yeast is winding down.
const FERMENTING_MIN_DROP_PER_DAY = 0.002;
// A batch that holds at or below this gravity has fermented out to at least
// semi-sweet, so holding there reads as finished rather than stuck.
const STABLE_MAX_SG = 1.01;
// ...as does one that has already made this much alcohol. That is around the
// tolerance of the common mead yeasts, and it is how a sweet mead ends: the
// yeast gives out with sugar left over, by design.
const STABLE_MIN_ABV = 12;
// A rise of more than this between two observations is sugar going in — honey
// or backsweetening the user didn't log as a step feed — so, like a feed, it
// starts the question afresh. Smaller rises are left as hydrometer noise.
const UNLOGGED_ADDITION_MIN_RISE_SG = 0.002;

function measuredTime(point: GravityPoint): number {
  return new Date(point.measuredAt).getTime();
}

export type FermentationState =
  | 'fermenting'
  | 'slowing'
  | 'stalled'
  | 'stable'
  | 'complete'
  | 'unknown';

export interface FermentationStatus {
  state: FermentationState;
  // Gravity drop per day across the last few days, in SG (0.004 = four
  // points). Set for fermenting and slowing.
  dropPerDay: number | null;
  // Whole days the gravity has held within a point. Set for stalled and stable.
  daysWithoutDrop: number | null;
  // The latest gravity observed, so a client can say what it stalled at.
  currentSg: number | null;
  // When that gravity was taken. A timestamp rather than an age, so a client
  // holding a cached status can still tell how old the readings behind it are.
  lastReadingAt: string | null;
}

// A stretch of fermentation between two sugar additions.
interface FermentationSegment {
  // In the order the gravities were measured.
  points: GravityPoint[];
  // How many logged step feeds came before it, which is what says how much
  // liquid it fermented in.
  feedsBefore: number;
  // The rise that opened it, when that was an unlogged addition. Null for the
  // first segment and for one opened by a logged feed, whose bump the feed
  // itself records.
  unloggedAddition: number | null;
}

// Splits the series wherever sugar went in. Logged step feeds are found first,
// in the series' own order: those boundaries are certain. Each stretch between
// them is then put in measurement order before it is checked for unlogged
// additions, because the series is ordered by event date, which for a feed
// point that absorbed a reading taken later is not when its gravity was
// measured. Checked in event order, the rise from that feed point to a
// standalone reading taken before it would run backward in time.
function splitFermentationSegments(series: GravityPoint[]): FermentationSegment[] {
  const betweenFeeds: GravityPoint[][] = [[]];
  for (const point of series) {
    if (point.source === 'step-feed-post') betweenFeeds.push([]);
    betweenFeeds[betweenFeeds.length - 1].push(point);
  }

  const segments: FermentationSegment[] = [];
  betweenFeeds.forEach((points, feedsBefore) => {
    if (points.length === 0) return;

    const measured = points
      .map((point, index) => ({ point, index }))
      .sort((a, b) => measuredTime(a.point) - measuredTime(b.point) || a.index - b.index)
      .map(entry => entry.point);

    let current: FermentationSegment = { points: [measured[0]], feedsBefore, unloggedAddition: null };
    for (let i = 1; i < measured.length; i++) {
      const rise = measured[i].specificGravity - measured[i - 1].specificGravity;
      if (rise > UNLOGGED_ADDITION_MIN_RISE_SG + SG_COMPARISON_TOLERANCE) {
        segments.push(current);
        current = { points: [measured[i]], feedsBefore, unloggedAddition: rise };
      } else {
        current.points.push(measured[i]);
      }
    }
    segments.push(current);
  });

  return segments;
}

// Where the batch is right now: fermenting, slowing, stalled, stable (holding
// at a plausible finish), complete (the user said so) or unknown (too little
// data to tell). A function of the readings alone, never of the clock.
//
// abv is the batch's ABV so far, as calculateBatchAbv reports it with
// atLatestGravity, or null when there is no measured OG to work it out from.
// It is what tells a sweet mead that fermented out to the yeast's tolerance
// from one that stuck early.
//
// Only the stretch since the latest sugar addition is judged, logged as a
// step feed or not. An addition resets the question — the gravity after it is
// the new baseline, the bump leading into it is not fermentation running
// backwards, and a batch that held before it says nothing about whether the
// yeast picked the new sugar up.
export function getFermentationStatus(
  series: GravityPoint[],
  options: { fermentationCompleted: boolean; abv: number | null }
): FermentationStatus {
  const segments = splitFermentationSegments(series);
  const segment = segments[segments.length - 1]?.points ?? [];

  const last = segment[segment.length - 1];
  const base = {
    dropPerDay: null,
    daysWithoutDrop: null,
    currentSg: last?.specificGravity ?? null,
    lastReadingAt: last?.measuredAt ?? null,
  };

  // The user's call outranks the readings: a sweet mead they've declared done
  // must not go on being reported as stuck.
  if (options.fermentationCompleted) return { ...base, state: 'complete' };

  if (segment.length < 2) return { ...base, state: 'unknown' };

  const lastAt = measuredTime(last);

  // Walk back over the run of points gravity hasn't dropped more than a point
  // from since — measured to the lowest point after each, not just the
  // latest, so a rebound at the end can't hide a real drop in the middle. A
  // point below a later one is allowed as noise only up to the same two points
  // that would otherwise count as an addition, measured to the highest point
  // after it, so neither a steady creep upward nor a dip at the end can hide a
  // bigger rise inside the hold.
  let runStart = segment.length - 1;
  let runMin = last.specificGravity;
  let runMax = last.specificGravity;
  while (runStart > 0) {
    const candidate = segment[runStart - 1].specificGravity;
    if (candidate - runMin > NO_DROP_MAX_SG + SG_COMPARISON_TOLERANCE) break;
    if (runMax - candidate > UNLOGGED_ADDITION_MIN_RISE_SG + SG_COMPARISON_TOLERANCE) break;
    runMin = Math.min(runMin, candidate);
    runMax = Math.max(runMax, candidate);
    runStart--;
  }
  const heldDays = (lastAt - measuredTime(segment[runStart])) / DAY_MS;

  if (heldDays >= HOLD_DAYS) {
    const looksFinished =
      last.specificGravity <= STABLE_MAX_SG + SG_COMPARISON_TOLERANCE ||
      (options.abv !== null && options.abv >= STABLE_MIN_ABV);
    if (!looksFinished) {
      return { ...base, state: 'stalled', daysWithoutDrop: Math.floor(heldDays) };
    }
    // A rise of up to two points is noise for a stall, but a finish has to
    // have held within one point: measure the latest stretch that did. Short
    // of HOLD_DAYS of that there is no verdict yet.
    let finishStart = segment.length - 1;
    let finishMin = last.specificGravity;
    let finishMax = last.specificGravity;
    while (finishStart > runStart) {
      const candidate = segment[finishStart - 1].specificGravity;
      const min = Math.min(finishMin, candidate);
      const max = Math.max(finishMax, candidate);
      if (max - min > NO_DROP_MAX_SG + SG_COMPARISON_TOLERANCE) break;
      finishMin = min;
      finishMax = max;
      finishStart--;
    }
    const finishedDays = (lastAt - measuredTime(segment[finishStart])) / DAY_MS;
    if (finishedDays < HOLD_DAYS) return { ...base, state: 'unknown' };
    return { ...base, state: 'stable', daysWithoutDrop: Math.floor(finishedDays) };
  }

  // Nothing has dropped yet and it hasn't been long enough to say it won't —
  // a fresh batch in its lag phase, or one just fed.
  if (runStart === 0) return { ...base, state: 'unknown' };

  // The rate over roughly the last HOLD_DAYS: measured from the latest point
  // at least that old, or from the start of the segment if none is. When that
  // is more than MAX_RATE_WINDOW_DAYS back, from the earliest point inside
  // the window instead, so a long gap before recent readings doesn't hide
  // them; with no earlier point inside it there is no current rate to give.
  let reference = segment[0];
  for (let i = segment.length - 2; i >= 0; i--) {
    if (measuredTime(segment[i]) <= lastAt - HOLD_DAYS * DAY_MS) {
      reference = segment[i];
      break;
    }
  }
  const windowStart = lastAt - MAX_RATE_WINDOW_DAYS * DAY_MS;
  if (measuredTime(reference) < windowStart) {
    const inWindow = segment
      .slice(0, -1)
      .find(point => measuredTime(point) >= windowStart);
    if (!inWindow) return { ...base, state: 'unknown' };
    reference = inWindow;
  }
  const elapsedDays = (lastAt - measuredTime(reference)) / DAY_MS;
  const drop = reference.specificGravity - last.specificGravity;
  // Two observations at one instant say nothing about a rate, and gravity
  // that went up rather than down over the window is no trend either.
  if (elapsedDays <= 0 || drop <= NO_DROP_MAX_SG + SG_COMPARISON_TOLERANCE) {
    return { ...base, state: 'unknown' };
  }
  // A window under a day is stretched to one, so two readings an hour apart
  // can't extrapolate a couple of points into a runaway rate.
  const dropPerDay = drop / Math.max(elapsedDays, 1);

  return {
    ...base,
    state:
      dropPerDay >= FERMENTING_MIN_DROP_PER_DAY - SG_COMPARISON_TOLERANCE
        ? 'fermenting'
        : 'slowing',
    dropPerDay,
  };
}

export function getLastDelta(series: GravityPoint[]): number | null {
  const deltas = getFermentationDeltas(series);
  return deltas.length > 0 ? deltas[deltas.length - 1] : null;
}

// Days since the most recent gravity observation of any kind — logging a step
// feed counts as checking in on the batch. Measured from measuredAt like every
// other elapsed-time figure: a point that absorbed a duplicate reading keeps
// the feed's date for ordering, which can sit a day away from when the gravity
// was actually taken.
export function getDaysSinceLastReading(series: GravityPoint[]): number | null {
  const last = series[series.length - 1];
  if (!last) return null;

  const diffTime = Math.abs(Date.now() - new Date(last.measuredAt).getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}
