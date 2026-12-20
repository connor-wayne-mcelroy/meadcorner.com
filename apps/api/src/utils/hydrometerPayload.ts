import { brixToGravity, fToC } from '@meadcorner/brewing/measurements';
// Parses readings posted to /hooks/<brand>/<token>.
//
// Known shapes:
// - RAPT Brew Data Streams (captured from a real Pill, 2026-10-17):
//   { event: "telemetry", deviceId, deviceType: "PillHydrometer", name,
//     timestamp, data: { temperature, gravity, battery?, rssi } }
// - Legacy RAPT webhook templates and TiltBridge's JSON target: flat
//   { name, temp, temp_unit, gravity, gravity_unit, battery, RSSI }
// - Tilt app / TiltPi / Brew Status form posts: SG, Temp, Color, ...
// - Custom streams (/hooks/custom): Brewfather's "Custom Stream" flat JSON
//   { name, temp, temp_unit (C/F/K), gravity, gravity_unit (G/P), battery
//   (volts), pressure, bpm, ... } from GravityMon, Node-RED, Home
//   Assistant and other DIY senders, and iSpindel's own HTTP format
//   { name, ID, angle, temperature, temp_units, battery (volts), gravity,
//   interval, RSSI }, which GravityMon extends with "gravity-unit".
// Relay formats have no official spec, so parsing stays lenient: field names
// are matched case-insensitively across aliases (hyphens read as
// underscores), a nested `data` object is flattened, and numbers may arrive
// as JSON numbers or strings. Fields Batch Journal has no column for
// (pressure, bpm, angle, aux temperatures, ...) are kept only in raw_payload.
// See docs/plans/hydrometer-integration.md → "How the devices deliver data".

export type HydrometerBrand = 'rapt_pill' | 'tilt' | 'ispindel' | 'custom';

// The URL path a sender posts to. It decides the brand, except that the
// custom path covers two brands: iSpindel (recognised by its own payload) and
// everything else. See resolveBrand.
export type HookSource = 'rapt' | 'tilt' | 'custom';

export type ParsedReading = {
  // Identity used to find or create the hydrometer: normalized, lowercase.
  externalKey: string;
  // Default display name for a newly discovered hydrometer.
  defaultName: string;
  specificGravity: number;
  temperatureC: number | null;
  battery: number | null;
  rssi: number | null;
};

export type ParseResult =
  | { ok: true; reading: ParsedReading }
  // Can't tell which device sent it: a misconfigured sender.
  | { ok: false; kind: 'invalid'; reason: string }
  // Not a hydrometer reading (another RAPT event or device type): skip quietly.
  | { ok: false; kind: 'ignored'; reason: string }
  // From an identifiable device, but no usable reading (e.g. a Pill lying on
  // the bench reports gravity 1.42). The device is still discovered so setup
  // can say what's wrong; the reading isn't stored.
  | { ok: false; kind: 'unusable'; reason: string; externalKey: string; defaultName: string };

export const GRAVITY_MIN = 0.98;
export const GRAVITY_MAX = 1.2;
export const TEMPERATURE_C_MIN = -10;
export const TEMPERATURE_C_MAX = 60;

const EXTERNAL_KEY_MAX = 100;
const NAME_MAX = 50;

const ALIASES = {
  // A stable device id beats a user-editable name: renaming a Pill in RAPT
  // must not create a second hydrometer.
  identity: ['deviceid', 'device_id', 'name', 'device_name', 'devicename', 'color', 'colour'],
  // Custom streams are keyed by name only, as Brewfather keys them: a relay
  // that adds its own id field must neither merge two named streams nor split
  // one when the field comes and goes.
  customIdentity: ['name', 'device_name', 'devicename'],
  displayName: ['name', 'device_name', 'devicename', 'color', 'colour'],
  gravity: ['gravity', 'sg', 'specific_gravity', 'specificgravity'],
  gravityUnit: ['gravity_unit', 'gravityunit'],
  temperature: ['temp', 'temperature'],
  temperatureUnit: ['temp_unit', 'temp_units', 'temperature_unit', 'temperature_units', 'tempunit'],
  // Generic, so it may name another reading's unit (kPa, say): never refused.
  genericUnit: ['unit'],
  batteryPercent: ['battery_percent', 'batterypercent'],
  battery: ['battery'],
  rssi: ['rssi'],
} as const;

const DEFAULT_TEMPERATURE_UNIT: Record<HydrometerBrand, 'C' | 'F'> = {
  rapt_pill: 'C', // RAPT's cloud reports Celsius
  tilt: 'F',      // Tilt relays report Fahrenheit
  ispindel: 'C',  // iSpindel's default; it sends temp_units anyway
  custom: 'C',    // Brewfather's custom stream defaults to Celsius
};

// Senders on the custom path follow Brewfather's custom stream and iSpindel,
// which report battery in volts.
function isCustomStream(brand: HydrometerBrand): boolean {
  return brand === 'ispindel' || brand === 'custom';
}

// Brands that share device identities. A device posting to the custom URL is
// one hydrometer whichever of the two formats it uses, so ingest looks it up
// across both. RAPT and Tilt stay apart: the same name there is two devices.
export function identityBrands(brand: HydrometerBrand): HydrometerBrand[] {
  return isCustomStream(brand) ? ['ispindel', 'custom'] : [brand];
}

// The path decides the brand. On the custom path, iSpindel's own HTTP format
// (and GravityMon's iSpindel preset) is recognised by the tilt `angle` it
// reports alongside its chip `ID`, so the device is labelled iSpindel; any
// other sender is a custom stream. The label is cosmetic: identity is shared
// across both (see identityBrands).
export function resolveBrand(source: HookSource, body: Record<string, unknown> | null): HydrometerBrand {
  if (source === 'rapt') return 'rapt_pill';
  if (source === 'tilt') return 'tilt';
  if (!body) return 'custom';
  const fields = flattenFields(body);
  return fields.has('angle') && fields.has('id') ? 'ispindel' : 'custom';
}

// Accepts a JSON object or a form-encoded body. Content-Type is not trusted:
// relays vary in what they declare.
export function parseRequestBody(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Malformed JSON (e.g. a RAPT template whose placeholder wasn't filled)
    }
    return null;
  }

  if (!trimmed.includes('=')) return null;
  const params = new URLSearchParams(trimmed);
  const entries = [...params.entries()];
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

// Normalized field names to values. Top-level fields win over ones nested
// under `data`, where RAPT Data Streams put the reading.
function flattenFields(body: Record<string, unknown>): Map<string, unknown> {
  const fields = new Map<string, unknown>();
  const addFields = (source: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(source)) {
      const normalizedKey = normalizeKey(key);
      if (!fields.has(normalizedKey)) fields.set(normalizedKey, value);
    }
  };
  addFields(body);
  const nested = body.data;
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    addFields(nested as Record<string, unknown>);
  }
  return fields;
}

export function parseHydrometerPayload(brand: HydrometerBrand, body: Record<string, unknown>): ParseResult {
  const fields = flattenFields(body);
  const pick = (aliases: readonly string[]): unknown => {
    for (const alias of aliases) {
      if (fields.has(alias)) return fields.get(alias);
    }
    return undefined;
  };

  // RAPT-only: Data Streams also carry other events and other RAPT device
  // types. Tilt relays don't use these fields that way, so never filter them.
  if (brand === 'rapt_pill') {
    const event = pick(['event']);
    if (typeof event === 'string' && event.trim().toLowerCase() !== 'telemetry') {
      return { ok: false, kind: 'ignored', reason: `Ignored "${event.slice(0, 40)}" event` };
    }
    const deviceType = pick(['devicetype', 'device_type']);
    if (typeof deviceType === 'string' && !/pill/i.test(deviceType)) {
      return { ok: false, kind: 'ignored', reason: `Ignored ${deviceType.slice(0, 40)} device` };
    }
  }

  const identity = normalizeIdentity(pick(isCustomStream(brand) ? ALIASES.customIdentity : ALIASES.identity));
  if (!identity) {
    const reason = isCustomStream(brand) ? 'No device name in the payload' : 'No device name or color in the payload';
    return { ok: false, kind: 'invalid', reason };
  }
  // Custom streams are keyed by the whole name, so one that doesn't fit is
  // refused rather than truncated: truncating would let two senders that
  // share a long prefix merge into one hydrometer. Counted in code points, as
  // Postgres counts the column. RAPT and Tilt identities (a device id, a
  // color) are short, and keep the historical truncation.
  const lowercased = identity.toLowerCase();
  if (isCustomStream(brand) && [...lowercased].length > EXTERNAL_KEY_MAX) {
    return {
      ok: false,
      kind: 'invalid',
      reason: `Device name is longer than ${EXTERNAL_KEY_MAX} characters; use a shorter name in the sender`,
    };
  }
  const externalKey = isCustomStream(brand) ? lowercased : lowercased.slice(0, EXTERNAL_KEY_MAX);
  const name = defaultName(brand, normalizeIdentity(pick(ALIASES.displayName)) ?? identity);
  const unusable = (reason: string): ParseResult => ({ ok: false, kind: 'unusable', reason, externalKey, defaultName: name });

  const rawGravity = toNumber(pick(ALIASES.gravity));
  if (rawGravity === null) {
    return unusable('No gravity value in the payload');
  }
  // An undeclared unit means SG (Brewfather's default). iSpindel's own format
  // never declares one, and its value is whatever the user's formula yields,
  // often °Plato; guessing per reading would let an out-of-range SG through
  // as a plausible Plato value, so a likely Plato value is rejected with a
  // hint instead.
  const gravityUnit = pick(ALIASES.gravityUnit);
  const unit = toGravityUnit(gravityUnit);
  if (unit === 'unsupported') {
    return unusable(`Gravity unit ${JSON.stringify(gravityUnit).slice(0, 20)} is not supported; send G (SG) or P (°Plato)`);
  }
  const specificGravity = round(toSpecificGravity(rawGravity, unit), 4);
  if (specificGravity < GRAVITY_MIN || specificGravity > GRAVITY_MAX) {
    // 2–40 or just below 0: a plausible must in °Plato, and no SG formula's.
    const looksLikePlato = isCustomStream(brand) && isBlank(gravityUnit)
      && ((rawGravity >= 2 && rawGravity < 40) || (rawGravity > -5 && rawGravity < 0));
    return unusable(
      looksLikePlato
        ? `Gravity ${formatNumber(rawGravity)} looks like °Plato; send gravity_unit "P" or use an SG formula`
        : `Gravity ${formatNumber(rawGravity)} is outside ${GRAVITY_MIN.toFixed(3)}–${GRAVITY_MAX.toFixed(3)}; is the hydrometer floating in liquid?`,
    );
  }

  let temperatureC: number | null = null;
  const suppliedTemperature = pick(ALIASES.temperature);
  const rawTemperature = toNumber(suppliedTemperature);
  // Absent (or blank, as in a form post's "Temp=") means no temperature. A
  // value that is present but not a number — typically an unfilled template
  // placeholder like "@temperature" — means a broken sender.
  if (rawTemperature === null && !isBlank(suppliedTemperature)) {
    return unusable(`Temperature ${JSON.stringify(suppliedTemperature).slice(0, 40)} is not a number`);
  }
  if (rawTemperature !== null) {
    // A dedicated temperature-unit field that custom streams fill with
    // something unrecognisable is refused rather than read as the default,
    // which could store °F as °C. RAPT and Tilt keep their historical
    // fallback to the brand default.
    const declaredUnit = pick(ALIASES.temperatureUnit);
    const suppliedUnit = isBlank(declaredUnit) ? pick(ALIASES.genericUnit) : declaredUnit;
    const parsedUnit = toTemperatureUnit(suppliedUnit, isCustomStream(brand));
    if (parsedUnit === null && isCustomStream(brand) && !isBlank(declaredUnit)) {
      return unusable(`Temperature unit ${JSON.stringify(declaredUnit).slice(0, 20)} is not supported; send C, F or K`);
    }
    const unit = parsedUnit ?? DEFAULT_TEMPERATURE_UNIT[brand];
    temperatureC = round(toCelsius(rawTemperature, unit), 2);
    if (temperatureC < TEMPERATURE_C_MIN || temperatureC > TEMPERATURE_C_MAX) {
      return unusable(
        `Temperature ${formatNumber(rawTemperature)}${unit === 'K' ? ' K' : `°${unit}`} is outside ${TEMPERATURE_C_MIN}–${TEMPERATURE_C_MAX}°C`,
      );
    }
  }

  // Battery and signal are diagnostics only: drop implausible values rather
  // than rejecting an otherwise good reading.
  // RAPT and Tilt keep their historical precedence (`battery` first, read as
  // a percentage); only custom streams prefer an explicit battery_percent.
  const battery = isCustomStream(brand)
    ? toBatteryPercent(toNumber(pick(ALIASES.batteryPercent)), toNumber(pick(ALIASES.battery)))
    : asBatteryPercent(toNumber(pick([...ALIASES.battery, ...ALIASES.batteryPercent])));
  const rawRssi = toNumber(pick(ALIASES.rssi));
  const rssi = rawRssi !== null && rawRssi >= -150 && rawRssi <= 0 ? Math.round(rawRssi) : null;

  return {
    ok: true,
    reading: {
      externalKey,
      defaultName: name,
      specificGravity,
      temperatureC,
      battery,
      rssi,
    },
  };
}

function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/-/g, '_');
}

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function normalizeIdentity(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const normalized = String(value).trim().replace(/\s+/g, ' ');
  return normalized.length > 0 ? normalized : null;
}

function defaultName(brand: HydrometerBrand, identity: string): string {
  if (brand === 'tilt') {
    // Tilt relays send the color ("PURPLE", "Purple"); show "Purple Tilt".
    const color = identity.charAt(0).toUpperCase() + identity.slice(1).toLowerCase();
    return `${color} Tilt`.slice(0, NAME_MAX);
  }
  return identity.slice(0, NAME_MAX);
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

// Words that may make up a gravity unit label once degree signs and
// punctuation are dropped: "G", "SG", "Specific Gravity (SG)", "P", "°P",
// "Plato", "Plato (°P)", "degrees Plato". Absent or blank means SG. Any other
// explicit unit (Brix, say) is refused with a reason instead of being stored
// as SG.
const SG_UNIT_WORDS = new Set(['g', 'sg', 'specific', 'gravity']);
const PLATO_UNIT_WORDS = new Set(['p', 'plato', 'deg', 'degree', 'degrees']);

function toGravityUnit(value: unknown): 'SG' | 'P' | 'unsupported' {
  if (isBlank(value)) return 'SG';
  if (typeof value !== 'string') return 'unsupported';
  // Dots go first so "S.G." reads as SG.
  const words = value.toLowerCase().replace(/\./g, '').replace(/[°º]/g, ' ').split(/[^a-z]+/).filter(Boolean);
  if (words.length === 0) return 'unsupported';
  if (words.every((word) => SG_UNIT_WORDS.has(word))) return 'SG';
  if (words.every((word) => PLATO_UNIT_WORDS.has(word)) && words.some((word) => word === 'p' || word === 'plato')) return 'P';
  return 'unsupported';
}

function toSpecificGravity(value: number, unit: 'SG' | 'P'): number {
  if (unit === 'P') {
    // Degrees Plato → SG
    return brixToGravity(value);
  }
  // Gravity points (1050 instead of 1.050)
  if (value >= 100) return value / 1000;
  return value;
}

const TEMPERATURE_UNIT_LABELS: Record<string, 'C' | 'F' | 'K'> = {
  C: 'C', CELSIUS: 'C', CENTIGRADE: 'C',
  F: 'F', FAHRENHEIT: 'F',
  K: 'K', KELVIN: 'K',
};

// "° F", "deg C", "degrees Fahrenheit" and "C." all count. Custom streams
// need a complete label, so "ft" (a level, under the generic `unit`) or
// "C/F" isn't mistaken for a temperature unit. RAPT and Tilt keep their
// historical prefix match for F and C; K is always matched whole.
function toTemperatureUnit(value: unknown, exact: boolean): 'C' | 'F' | 'K' | null {
  if (typeof value !== 'string') return null;
  const normalized = value.toUpperCase().replace(/[°º\s.]/g, '').replace(/^DEG(REES?)?/, '');
  const label = TEMPERATURE_UNIT_LABELS[normalized];
  if (label) return label;
  if (exact) return null;
  if (normalized.startsWith('F')) return 'F';
  if (normalized.startsWith('C')) return 'C';
  return null;
}

function toCelsius(value: number, unit: 'C' | 'F' | 'K'): number {
  if (unit === 'F') return fToC(value);
  if (unit === 'K') return value - 273.15;
  return value;
}

// Single-cell LiPo/Li-ion range used by iSpindel-style hydrometers: about
// 4.2 V full and 3.5 V when they are close to shutting down. A rough linear
// estimate, good enough to show "charge me soon".
const BATTERY_VOLTS_EMPTY = 3.5;
const BATTERY_VOLTS_FULL = 4.2;

function asBatteryPercent(value: number | null): number | null {
  return value !== null && value >= 0 && value <= 100 ? round(value, 1) : null;
}

// Custom streams send volts (Brewfather's spec, iSpindel), so a battery value
// up to 5 is read as volts and estimated as a percentage, and larger ones as
// a percentage; an explicit battery_percent always wins. Stored as a
// percentage, as RAPT and Tilt relays send it.
function toBatteryPercent(percent: number | null, battery: number | null): number | null {
  if (percent !== null) return asBatteryPercent(percent);
  if (battery === null) return null;
  if (battery > 0 && battery <= 5) {
    const fraction = (battery - BATTERY_VOLTS_EMPTY) / (BATTERY_VOLTS_FULL - BATTERY_VOLTS_EMPTY);
    return round(Math.min(1, Math.max(0, fraction)) * 100, 0);
  }
  return asBatteryPercent(battery);
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function formatNumber(value: number): string {
  return String(round(value, 4));
}
