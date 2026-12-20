import { describe, expect, it } from 'vitest';
import {
  identityBrands,
  parseHydrometerPayload,
  parseRequestBody,
  resolveBrand,
  type HydrometerBrand,
} from './hydrometerPayload.js';

// Fixtures mirror the payload shapes documented in
// docs/plans/hydrometer-integration.md. Add captured real payloads here as
// Phase 0 produces them.
const fixtures = {
  // TiltBridge "user-defined JSON target" (src/sendData.cpp). Values are
  // serialized from char buffers, so they arrive as strings.
  tiltBridgeJson: JSON.stringify({
    name: 'Purple',
    temp: '68.0',
    temp_unit: 'F',
    gravity: '1.0480',
    gravity_unit: 'G',
    device_source: 'TiltBridge',
  }),
  // Tilt "cloud URL" / Brew Status form shape.
  // Captured from the Tilt Android app (Pixel 8 Pro) on 2026-10-25, water at 69°F.
  tiltAppReal: 'Timepoint=46320.61410262731&SG=1.0000&Temp=69.0&Color=RED&Beer=Untitled&Comment=',
  tiltForm: 'SG=1.019&Temp=71.0&Color=ORANGE&Timepoint=43984.33630927084&Beer=Undefined&Comment=',
  // Legacy RAPT webhook template people use for Brewer's Friend.
  raptBrewersFriend: '{"name": "Red Pill", "temp": 19.5, "temp_unit": "C", "gravity": 1.052, "gravity_unit": "G", "battery": 87, "RSSI": -61}',
  // The template Batch Journal shows RAPT users.
  raptMeadCorner: '{"name": "Red Pill", "temperature": 18.25, "gravity": 1.0405, "battery": 92.5, "rssi": -70}',
};

function parse(brand: HydrometerBrand, text: string) {
  const body = parseRequestBody(text);
  if (!body) throw new Error('fixture did not parse');
  return parseHydrometerPayload(brand, body);
}

describe('parseRequestBody', () => {
  it('parses JSON objects', () => {
    expect(parseRequestBody('{"a": 1}')).toEqual({ a: 1 });
  });

  it('parses form-encoded bodies', () => {
    expect(parseRequestBody('SG=1.010&Color=RED')).toEqual({ SG: '1.010', Color: 'RED' });
  });

  it('rejects empty bodies, arrays and malformed JSON', () => {
    expect(parseRequestBody('   ')).toBeNull();
    expect(parseRequestBody('[1, 2]')).toBeNull();
    expect(parseRequestBody('{"gravity": @gravity}')).toBeNull();
  });
});

describe('parseHydrometerPayload', () => {
  it('parses the TiltBridge JSON shape, converting °F', () => {
    expect(parse('tilt', fixtures.tiltBridgeJson)).toEqual({
      ok: true,
      reading: {
        externalKey: 'purple',
        defaultName: 'Purple Tilt',
        specificGravity: 1.048,
        temperatureC: 20,
        battery: null,
        rssi: null,
      },
    });
  });

  it('parses the Tilt form shape with no unit field as °F', () => {
    const result = parse('tilt', fixtures.tiltForm);
    expect(result).toMatchObject({
      ok: true,
      reading: { externalKey: 'orange', defaultName: 'Orange Tilt', specificGravity: 1.019, temperatureC: 21.67 },
    });
  });

  it('parses a real Tilt app post', () => {
    expect(parse('tilt', fixtures.tiltAppReal)).toEqual({
      ok: true,
      reading: { externalKey: 'red', defaultName: 'Red Tilt', specificGravity: 1, temperatureC: 20.56, battery: null, rssi: null },
    });
  });

  it('parses the legacy RAPT Brewer’s Friend template', () => {
    expect(parse('rapt_pill', fixtures.raptBrewersFriend)).toEqual({
      ok: true,
      reading: {
        externalKey: 'red pill',
        defaultName: 'Red Pill',
        specificGravity: 1.052,
        temperatureC: 19.5,
        battery: 87,
        rssi: -61,
      },
    });
  });

  it('defaults RAPT temperatures to °C when no unit is given', () => {
    expect(parse('rapt_pill', fixtures.raptMeadCorner)).toMatchObject({
      ok: true,
      reading: { specificGravity: 1.0405, temperatureC: 18.25, battery: 92.5, rssi: -70 },
    });
  });

  it('honours an explicit °F unit on RAPT payloads', () => {
    const result = parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.05, temp: 68, temp_unit: '°F' });
    expect(result).toMatchObject({ ok: true, reading: { temperatureC: 20 } });
  });

  it('accepts gravity in points', () => {
    const result = parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1050.5 });
    expect(result).toMatchObject({ ok: true, reading: { specificGravity: 1.0505 } });
  });

  it('converts degrees Plato', () => {
    const result = parseHydrometerPayload('tilt', { name: 'Red', gravity: '12', gravity_unit: 'P' });
    expect(result).toMatchObject({ ok: true, reading: { specificGravity: 1.0484 } });
  });

  it('allows a missing or blank temperature', () => {
    expect(parseHydrometerPayload('tilt', { Color: 'Blue', SG: 1.0 }))
      .toMatchObject({ ok: true, reading: { temperatureC: null } });
    expect(parseHydrometerPayload('tilt', { Color: 'Blue', SG: 1.0, Temp: '' }))
      .toMatchObject({ ok: true, reading: { temperatureC: null } });
    expect(parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.05, temperature: null }))
      .toMatchObject({ ok: true, reading: { temperatureC: null } });
  });

  it('treats a temperature that is present but not a number as unusable', () => {
    expect(parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.05, temperature: '@temperature' })).toEqual({
      ok: false,
      kind: 'unusable',
      reason: 'Temperature "@temperature" is not a number',
      externalKey: 'pill',
      defaultName: 'Pill',
    });
  });

  it('normalizes identity case and whitespace into one key', () => {
    const a = parseHydrometerPayload('tilt', { Color: ' PURPLE ', SG: 1.01 });
    const b = parseHydrometerPayload('tilt', { name: 'purple', gravity: 1.01 });
    expect(a.ok && b.ok && a.reading.externalKey === b.reading.externalKey).toBe(true);
  });

  it('marks payloads without an identity invalid', () => {
    expect(parseHydrometerPayload('rapt_pill', { gravity: 1.05 })).toEqual({
      ok: false,
      kind: 'invalid',
      reason: 'No device name or color in the payload',
    });
  });

  it('marks payloads without a usable gravity unusable, keeping the identity', () => {
    expect(parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 'n/a' })).toEqual({
      ok: false,
      kind: 'unusable',
      reason: 'No gravity value in the payload',
      externalKey: 'pill',
      defaultName: 'Pill',
    });
  });

  it('marks out-of-range gravity and temperature unusable', () => {
    expect(parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.35 })).toMatchObject({
      ok: false,
      kind: 'unusable',
      reason: 'Gravity 1.35 is outside 0.980–1.200; is the hydrometer floating in liquid?',
    });
    expect(parseHydrometerPayload('tilt', { name: 'Red', gravity: 1.05, temp: 160 })).toMatchObject({
      ok: false,
      kind: 'unusable',
      reason: 'Temperature 160°F is outside -10–60°C',
    });
  });

  it('drops implausible battery and signal values instead of rejecting', () => {
    const result = parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.05, battery: 3.9, rssi: 12 });
    expect(result).toMatchObject({ ok: true, reading: { battery: 3.9, rssi: null } });
    const voltage = parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.05, battery: 4100 });
    expect(voltage).toMatchObject({ ok: true, reading: { battery: null } });
  });

  it('ignores non-numeric strings and non-finite numbers', () => {
    expect(parseHydrometerPayload('tilt', { name: 'Red', gravity: '1.05abc' })).toMatchObject({ ok: false });
    expect(parseHydrometerPayload('tilt', { name: 'Red', gravity: Number.NaN })).toMatchObject({ ok: false });
  });
});

describe('RAPT Brew Data Streams', () => {
  // Captured from a real RAPT Pill on 2026-10-17 (webhook.site). The Pill was
  // lying on a bench, hence the impossible gravity.
  const realBenchReading = `{
    "event": "telemetry",
    "deviceId": "ec-64-c9-3c-a2-ec_HASH46C67075",
    "deviceType": "PillHydrometer",
    "name": "RAPT Pill",
    "timestamp": "2026-10-17T23:46:00.858Z",
    "data": { "temperature": 31.06, "gravity": 1.4219, "rssi": -41 }
  }`;
  // RAPT's "Send a test" sample, same device.
  const sample = `{
    "event": "telemetry",
    "deviceId": "ec-64-c9-3c-a2-ec_HASH46C67075",
    "deviceType": "PillHydrometer",
    "name": "RAPT Pill",
    "timestamp": "2026-10-17T23:44:14.952Z",
    "data": { "temperature": 20, "gravity": 1.05, "battery": 100, "rssi": -60 }
  }`;

  it('reads the nested data and keys the device by its stable deviceId', () => {
    expect(parse('rapt_pill', sample)).toEqual({
      ok: true,
      reading: {
        externalKey: 'ec-64-c9-3c-a2-ec_hash46c67075',
        defaultName: 'RAPT Pill',
        specificGravity: 1.05,
        temperatureC: 20,
        battery: 100,
        rssi: -60,
      },
    });
  });

  it('flags the real bench reading as unusable but keeps the device identity', () => {
    expect(parse('rapt_pill', realBenchReading)).toEqual({
      ok: false,
      kind: 'unusable',
      reason: 'Gravity 1.4219 is outside 0.980–1.200; is the hydrometer floating in liquid?',
      externalKey: 'ec-64-c9-3c-a2-ec_hash46c67075',
      defaultName: 'RAPT Pill',
    });
  });

  it('keeps the same identity when the Pill is renamed in RAPT', () => {
    const renamed = parseRequestBody(sample.replace('"RAPT Pill"', '"Red Pill"'))!;
    const before = parseHydrometerPayload('rapt_pill', parseRequestBody(sample)!);
    const after = parseHydrometerPayload('rapt_pill', renamed);
    expect(before.ok && after.ok && before.reading.externalKey === after.reading.externalKey).toBe(true);
    expect(after.ok && after.reading.defaultName).toBe('Red Pill');
  });

  it('ignores other event types and non-Pill devices', () => {
    const base = parseRequestBody(sample)!;
    expect(parseHydrometerPayload('rapt_pill', { ...base, event: 'alert' }))
      .toEqual({ ok: false, kind: 'ignored', reason: 'Ignored "alert" event' });
    expect(parseHydrometerPayload('rapt_pill', { ...base, deviceType: 'TemperatureController' }))
      .toEqual({ ok: false, kind: 'ignored', reason: 'Ignored TemperatureController device' });
  });

  it('applies the event and device-type filters to RAPT only', () => {
    const tilt = parseHydrometerPayload('tilt', { Color: 'Red', SG: '1.040', event: 'reading', deviceType: 'Tilt' });
    expect(tilt).toMatchObject({ ok: true, reading: { externalKey: 'red', specificGravity: 1.04 } });
  });

  it('lets top-level fields win over nested ones with the same name', () => {
    const result = parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.04, data: { gravity: 1.09 } });
    expect(result).toMatchObject({ ok: true, reading: { specificGravity: 1.04 } });
  });
});

describe('custom streams (/hooks/custom)', () => {
  // Real-world formats, from each project's documentation and source.
  const samples = {
    // Stock iSpindel firmware, "HTTP" service. The gravity is whatever the
    // user's formula yields, here °Plato, with no unit field. Battery is volts.
    iSpindelPlato: '{"name":"iSpindel000","ID":2032321,"token":"","angle":63.43086,"temperature":22.0625,"temp_units":"C","battery":4.129181,"gravity":15.33689,"interval":900,"RSSI":-71}',
    // The same with an SG formula.
    iSpindelSg: '{"name":"iSpindel001","ID":1234567,"token":"","angle":38.8,"temperature":68.9,"temp_units":"F","battery":3.71,"gravity":1.0123,"interval":900,"RSSI":-80}',
    // GravityMon's iSpindel-compatible HTTP format, which adds a hyphenated
    // gravity-unit and corr-gravity.
    gravityMon: '{"name":"gravmon","ID":"e5d4b3","token":"","interval":900,"temperature":20.5,"temp_units":"C","gravity":4.2,"angle":45.34,"battery":3.95,"RSSI":-75,"corr-gravity":4.1,"gravity-unit":"P","run-time":6.1}',
    // GravityMon's Brewfather custom stream preset.
    gravityMonBrewfather: '{"name":"gravmon","temp":20.5,"aux_temp":0,"ext_temp":0,"temp_unit":"C","gravity":1.0123,"gravity_unit":"G","pressure":0,"pressure_unit":"PSI","ph":0,"bpm":0,"comment":"","beer":"","battery":3.95}',
    // Brewfather's documented custom stream example.
    brewfather: '{"name":"YourDeviceName","temp":20.32,"aux_temp":15.61,"ext_temp":6.51,"temp_unit":"C","gravity":1.042,"gravity_unit":"G","pressure":10,"pressure_unit":"PSI","ph":4.12,"bpm":123,"comment":"Hello World","beer":"Pale Ale","battery":4.98}',
  };

  it('labels iSpindel-format posts iSpindel and everything else custom', () => {
    expect(resolveBrand('custom', parseRequestBody(samples.iSpindelPlato))).toBe('ispindel');
    expect(resolveBrand('custom', parseRequestBody(samples.gravityMon))).toBe('ispindel');
    expect(resolveBrand('custom', parseRequestBody(samples.gravityMonBrewfather))).toBe('custom');
    expect(resolveBrand('custom', parseRequestBody(samples.brewfather))).toBe('custom');
    expect(resolveBrand('custom', null)).toBe('custom');
  });

  it('never lets the payload change the RAPT or Tilt brand', () => {
    expect(resolveBrand('rapt', parseRequestBody(samples.iSpindelPlato))).toBe('rapt_pill');
    expect(resolveBrand('tilt', parseRequestBody(samples.iSpindelPlato))).toBe('tilt');
  });

  it('shares identities between iSpindel and custom, never with RAPT or Tilt', () => {
    expect(identityBrands('ispindel')).toEqual(['ispindel', 'custom']);
    expect(identityBrands('custom')).toEqual(['ispindel', 'custom']);
    expect(identityBrands('rapt_pill')).toEqual(['rapt_pill']);
    expect(identityBrands('tilt')).toEqual(['tilt']);
  });

  it('rejects stock iSpindel °Plato without a unit, with a hint, keeping the device', () => {
    expect(parse('ispindel', samples.iSpindelPlato)).toEqual({
      ok: false,
      kind: 'unusable',
      reason: 'Gravity 15.3369 looks like °Plato; send gravity_unit "P" or use an SG formula',
      externalKey: 'ispindel000',
      defaultName: 'iSpindel000',
    });
  });

  it('reads stock iSpindel battery volts as a percentage', () => {
    const body = { ...parseRequestBody(samples.iSpindelPlato)!, gravity: 1.0626 };
    expect(parseHydrometerPayload('ispindel', body)).toEqual({
      ok: true,
      reading: {
        externalKey: 'ispindel000',
        defaultName: 'iSpindel000',
        specificGravity: 1.0626,
        temperatureC: 22.06,
        battery: 90,
        rssi: -71,
      },
    });
  });

  it('reads an iSpindel SG formula and temp_units °F', () => {
    expect(parse('ispindel', samples.iSpindelSg)).toMatchObject({
      ok: true,
      reading: { externalKey: 'ispindel001', specificGravity: 1.0123, temperatureC: 20.5, battery: 30, rssi: -80 },
    });
  });

  it('honours GravityMon’s hyphenated gravity-unit', () => {
    expect(parse('ispindel', samples.gravityMon)).toMatchObject({
      ok: true,
      reading: { externalKey: 'gravmon', specificGravity: 1.0165, temperatureC: 20.5, battery: 64, rssi: -75 },
    });
  });

  it('reads the Brewfather custom stream format, ignoring fields it has no use for', () => {
    expect(parse('custom', samples.gravityMonBrewfather)).toEqual({
      ok: true,
      reading: {
        externalKey: 'gravmon',
        defaultName: 'gravmon',
        specificGravity: 1.0123,
        temperatureC: 20.5,
        battery: 64,
        rssi: null,
      },
    });
    // Pressure, pH, bpm and the extra temperatures aren't stored; 4.98 V is
    // above a full cell, so it reads as 100%.
    expect(parse('custom', samples.brewfather)).toEqual({
      ok: true,
      reading: {
        externalKey: 'yourdevicename',
        defaultName: 'YourDeviceName',
        specificGravity: 1.042,
        temperatureC: 20.32,
        battery: 100,
        rssi: null,
      },
    });
  });

  it('converts a declared °Plato, °F and K', () => {
    expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 12.5, gravity_unit: 'P', temp: 68, temp_unit: 'F' }))
      .toMatchObject({ ok: true, reading: { specificGravity: 1.0505, temperatureC: 20 } });
    expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 293.15, temp_unit: 'K' }))
      .toMatchObject({ ok: true, reading: { temperatureC: 20 } });
    expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 293.15, temp_unit: 'kelvin' }))
      .toMatchObject({ ok: true, reading: { temperatureC: 20 } });
    for (const label of ['° F', 'ºF', 'deg F', 'degrees Fahrenheit', 'F.']) {
      expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 59, temp_unit: label }))
        .toMatchObject({ ok: true, reading: { temperatureC: 15 } });
      expect(parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.05, temp: 59, temp_unit: label }))
        .toMatchObject({ ok: true, reading: { temperatureC: 15 } });
    }
    // An unrecognised explicit unit is refused on the custom path...
    expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 59, temp_unit: 'Rankine' }))
      .toMatchObject({ ok: false, kind: 'unusable', reason: 'Temperature unit "Rankine" is not supported; send C, F or K' });
    expect(parseHydrometerPayload('ispindel', { name: 'Spin', gravity: 1.05, temperature: 20, temp_units: 'X' }))
      .toMatchObject({ ok: false, kind: 'unusable' });
    for (const label of ['C/F', 'Fahrenheit or Celsius', 'Ft']) {
      expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 20, temp_unit: label }))
        .toMatchObject({ ok: false, kind: 'unusable' });
    }
    // A generic `unit` naming something else falls back to °C on the custom path
    expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 20, unit: 'ft' }))
      .toMatchObject({ ok: true, reading: { temperatureC: 20 } });
    expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 20, temp_unit: 'Celsius' }))
      .toMatchObject({ ok: true, reading: { temperatureC: 20 } });
    // ...and falls back to the brand default on RAPT and Tilt, as it always has
    expect(parseHydrometerPayload('tilt', { name: 'Red', gravity: 1.05, temp: 68, temp_unit: 'Rankine' }))
      .toMatchObject({ ok: true, reading: { temperatureC: 20 } });
    // and keep their prefix match ("Fahr", "Cels")
    expect(parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 1.05, temp: 68, temp_unit: 'Fahr' }))
      .toMatchObject({ ok: true, reading: { temperatureC: 20 } });
    // A generic `unit` that names another reading falls back to the default
    expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 20, unit: 'kPa' }))
      .toMatchObject({ ok: true, reading: { temperatureC: 20 } });
    expect(parseHydrometerPayload('tilt', { name: 'Red', gravity: 1.05, temp: 68, unit: 'kPa' }))
      .toMatchObject({ ok: true, reading: { temperatureC: 20 } });
    expect(parseHydrometerPayload('custom', { name: 'Float', gravity: 1.05, temp: 400, temp_unit: 'K' }))
      .toMatchObject({ ok: false, kind: 'unusable', reason: 'Temperature 400 K is outside -10–60°C' });
  });

  it('never guesses °Plato: undeclared values are SG, out-of-range ones unusable', () => {
    const iSpindel = { name: 'Spin', ID: 1, angle: 50 };
    expect(parseHydrometerPayload('ispindel', { ...iSpindel, gravity: 1.1 }))
      .toMatchObject({ ok: true, reading: { specificGravity: 1.1 } });
    // A low SG reading must not turn into a plausible Plato value
    expect(parseHydrometerPayload('ispindel', { ...iSpindel, gravity: 0.975 })).toMatchObject({
      ok: false,
      kind: 'unusable',
      reason: 'Gravity 0.975 is outside 0.980–1.200; is the hydrometer floating in liquid?',
    });
    expect(parseHydrometerPayload('ispindel', { ...iSpindel, gravity: -1.3 }))
      .toMatchObject({ ok: false, kind: 'unusable', reason: expect.stringContaining('looks like °Plato') });
    expect(parseHydrometerPayload('custom', { name: 'Stream', gravity: 1.3 }))
      .toMatchObject({ ok: false, kind: 'unusable', reason: expect.stringContaining('floating in liquid') });
    // Gravity points still count
    expect(parseHydrometerPayload('ispindel', { ...iSpindel, gravity: 1050 }))
      .toMatchObject({ ok: true, reading: { specificGravity: 1.05 } });
    // RAPT and Tilt get the generic reason
    expect(parseHydrometerPayload('rapt_pill', { name: 'Pill', gravity: 15 }))
      .toMatchObject({ ok: false, kind: 'unusable', reason: expect.stringContaining('floating in liquid') });
    // An iSpindel lying flat reads absurd gravity
    expect(parseHydrometerPayload('ispindel', { ...iSpindel, gravity: 80, gravity_unit: 'P' }))
      .toMatchObject({ ok: false, kind: 'unusable', reason: 'Gravity 80 is outside 0.980–1.200; is the hydrometer floating in liquid?' });
  });

  it('accepts SG and Plato unit spellings and rejects other explicit units', () => {
    for (const unit of ['G', 'sg', 'Specific Gravity', 'specific_gravity', '']) {
      expect(parseHydrometerPayload('custom', { name: 'A', gravity: 1.05, gravity_unit: unit }))
        .toMatchObject({ ok: true, reading: { specificGravity: 1.05 } });
    }
    for (const unit of ['P', '°P', 'plato']) {
      expect(parseHydrometerPayload('custom', { name: 'A', gravity: 12, gravity_unit: unit }))
        .toMatchObject({ ok: true, reading: { specificGravity: 1.0484 } });
    }
    expect(parseHydrometerPayload('custom', { name: 'A', gravity: 1.1, gravity_unit: 'Brix' })).toEqual({
      ok: false,
      kind: 'unusable',
      reason: 'Gravity unit "Brix" is not supported; send G (SG) or P (°Plato)',
      externalKey: 'a',
      defaultName: 'A',
    });
    expect(parseHydrometerPayload('tilt', { Color: 'Red', SG: 1.05, gravity_unit: 'brix' }))
      .toMatchObject({ ok: false, kind: 'unusable' });
    for (const unit of ['°Bx', 'SG/Plato', 'degrees', '°', 42]) {
      expect(parseHydrometerPayload('custom', { name: 'A', gravity: 1.05, gravity_unit: unit }))
        .toMatchObject({ ok: false, kind: 'unusable' });
    }
  });

  it('keeps converting labelled °Plato on the RAPT and Tilt routes', () => {
    const labels = ['P', 'p', '°P', 'ºP', 'plato', 'Plato', 'PLATO', '°Plato', 'Plato (°P)', 'degrees Plato', 'deg P'];
    for (const brand of ['rapt_pill', 'tilt', 'custom', 'ispindel'] as const) {
      for (const unit of labels) {
        expect(parseHydrometerPayload(brand, { name: 'Red', gravity: '12', gravity_unit: unit }))
          .toMatchObject({ ok: true, reading: { specificGravity: 1.0484 } });
      }
    }
    // The legacy RAPT template and TiltBridge JSON shapes with a Plato label
    expect(parse('rapt_pill', fixtures.raptBrewersFriend.replace('"gravity": 1.052, "gravity_unit": "G"', '"gravity": 12, "gravity_unit": "Plato (°P)"')))
      .toMatchObject({ ok: true, reading: { externalKey: 'red pill', specificGravity: 1.0484 } });
    expect(parse('tilt', fixtures.tiltBridgeJson.replace('"gravity":"1.0480","gravity_unit":"G"', '"gravity":"12","gravity_unit":"°P"')))
      .toMatchObject({ ok: true, reading: { externalKey: 'purple', specificGravity: 1.0484 } });
    for (const unit of ['Specific Gravity (SG)', 'S.G.', 's.g', 'Specific Gravity (S.G.)']) {
      for (const brand of ['rapt_pill', 'tilt', 'custom'] as const) {
        expect(parseHydrometerPayload(brand, { name: 'Red Pill', gravity: 1.05, gravity_unit: unit }))
          .toMatchObject({ ok: true, reading: { specificGravity: 1.05 } });
      }
    }
    expect(parseHydrometerPayload('rapt_pill', { name: 'Red Pill', gravity: 12, gravity_unit: 'Brix' }))
      .toMatchObject({ ok: false, kind: 'unusable', reason: 'Gravity unit "Brix" is not supported; send G (SG) or P (°Plato)' });
  });

  it('detects iSpindel fields nested under data', () => {
    expect(resolveBrand('custom', { data: { name: 'Spin', ID: 1, angle: 50, gravity: 1.05 } })).toBe('ispindel');
  });

  it('prefers an explicit battery percentage, and treats larger battery values as a percentage', () => {
    expect(parseHydrometerPayload('custom', { name: 'A', gravity: 1.05, battery: 3.9, battery_percent: 55 }))
      .toMatchObject({ ok: true, reading: { battery: 55 } });
    expect(parseHydrometerPayload('custom', { name: 'A', gravity: 1.05, battery: 87 }))
      .toMatchObject({ ok: true, reading: { battery: 87 } });
    expect(parseHydrometerPayload('custom', { name: 'A', gravity: 1.05, battery: 3.2 }))
      .toMatchObject({ ok: true, reading: { battery: 0 } });
  });

  it('keeps battery ahead of battery_percent on the RAPT and Tilt routes', () => {
    for (const brand of ['rapt_pill', 'tilt'] as const) {
      expect(parseHydrometerPayload(brand, { name: 'Red', gravity: 1.05, battery: 80, battery_percent: 10 }))
        .toMatchObject({ ok: true, reading: { battery: 80 } });
      expect(parseHydrometerPayload(brand, { name: 'Red', gravity: 1.05, battery: 80, battery_percent: 150 }))
        .toMatchObject({ ok: true, reading: { battery: 80 } });
      expect(parseHydrometerPayload(brand, { name: 'Red', gravity: 1.05, battery_percent: 55 }))
        .toMatchObject({ ok: true, reading: { battery: 55 } });
      // A small value is a percentage here, never volts
      expect(parseHydrometerPayload(brand, { name: 'Red', gravity: 1.05, battery: 4 }))
        .toMatchObject({ ok: true, reading: { battery: 4 } });
    }
  });

  it('keys custom streams by name, ignoring device id and color fields', () => {
    const a = parseHydrometerPayload('custom', { name: 'Fermenter 1', device_id: 'relay-7', gravity: 1.05 });
    const b = parseHydrometerPayload('custom', { name: 'Fermenter 2', device_id: 'relay-7', gravity: 1.05 });
    const c = parseHydrometerPayload('custom', { name: 'Fermenter 1', gravity: 1.05 });
    expect(a.ok && a.reading.externalKey).toBe('fermenter 1');
    expect(b.ok && b.reading.externalKey).toBe('fermenter 2');
    expect(c.ok && c.reading.externalKey).toBe('fermenter 1');
    expect(parseHydrometerPayload('custom', { color: 'Red', gravity: 1.05 })).toMatchObject({ ok: false, kind: 'invalid' });
  });

  it('refuses custom stream names too long to key in full instead of truncating them', () => {
    const longName = `Fermenter ${'x'.repeat(90)}`; // exactly 100 characters
    expect(parseHydrometerPayload('custom', { name: longName, gravity: 1.05 }))
      .toMatchObject({ ok: true, reading: { externalKey: longName.toLowerCase() } });
    // Emoji count once each, as Postgres counts them
    expect(parseHydrometerPayload('custom', { name: '🍯'.repeat(100), gravity: 1.05 }))
      .toMatchObject({ ok: true, reading: { externalKey: '🍯'.repeat(100) } });
    for (const brand of ['custom', 'ispindel'] as const) {
      for (const name of [`${longName}-a`, `${longName}-b`, '🍯'.repeat(101)]) {
        expect(parseHydrometerPayload(brand, { name, gravity: 1.05 })).toEqual({
          ok: false,
          kind: 'invalid',
          reason: 'Device name is longer than 100 characters; use a shorter name in the sender',
        });
      }
    }
    // RAPT and Tilt identities keep the historical truncation
    expect(parseHydrometerPayload('tilt', { name: `${longName}-a`, gravity: 1.05 }))
      .toMatchObject({ ok: true, reading: { externalKey: longName.toLowerCase() } });
  });

  it('needs a name: iSpindel’s chip ID alone is not an identity', () => {
    expect(parseHydrometerPayload('ispindel', { ID: 2032321, angle: 60, gravity: 1.05 })).toMatchObject({
      ok: false,
      kind: 'invalid',
    });
  });
});
