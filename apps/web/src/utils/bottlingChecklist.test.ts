import { describe, expect, it } from 'vitest';
import {
  buildBottlingChecklist,
  countWarnings,
  isFermentableSweetener,
  isKnownNonFermentable,
  isMlfCulture,
  isSorbate,
  isSulfite,
  summarizeChecklist,
  type BottlingChecklistInput,
  type ChecklistAddition,
  type ChecklistItem,
  type ChecklistItemId,
} from './bottlingChecklist';

// Local time, so the calendar days (and the dates in the detail text) are the
// same in every time zone.
const day = (n: number, hour = 12) => new Date(2026, 10, 1 + n, hour).toISOString();

const reading = (n: number, specificGravity: number, isFinal = false) => ({ date: day(n), specificGravity, isFinal });
const addition = (n: number, ingredientName: string, categoryName: string | null = 'Other'): ChecklistAddition => ({
  date: day(n),
  ingredientName,
  categoryName,
});

function item(input: Partial<BottlingChecklistInput>, id: ChecklistItemId) {
  return buildBottlingChecklist({ readings: [], additions: [], ...input }).find((i) => i.id === id);
}

describe('ingredient matching', () => {
  it('recognises stabilizers by name', () => {
    expect(isSorbate(addition(0, 'Potassium Sorbate'))).toBe(true);
    expect(isSulfite(addition(0, 'Potassium Metabisulfite'))).toBe(true);
    expect(isSulfite(addition(0, 'Campden Tablets'))).toBe(true);
    expect(isSulfite(addition(0, 'K-meta'))).toBe(true);
    expect(isSulfite(addition(0, 'Potassium metabisulphite'))).toBe(true);
    expect(isSorbate(addition(0, 'Sorbitol'))).toBe(false);
  });

  it('recognises malolactic cultures', () => {
    expect(isMlfCulture(addition(0, 'Lalvin VP41'))).toBe(true);
    expect(isMlfCulture(addition(0, 'Malolactic bacteria'))).toBe(true);
    expect(isMlfCulture(addition(0, 'MLB culture'))).toBe(true);
    expect(isMlfCulture(addition(0, 'Fermaid O', 'Nutrient'))).toBe(false);
  });

  it('treats honey and sugars as fermentable sweeteners', () => {
    expect(isFermentableSweetener(addition(0, 'Orange Blossom', 'Honey'))).toBe(true);
    expect(isFermentableSweetener(addition(0, 'Wildflower honey', null))).toBe(true);
    expect(isFermentableSweetener(addition(0, 'Table sugar'))).toBe(true);
    expect(isFermentableSweetener(addition(0, 'Maple syrup'))).toBe(true);
    expect(isFermentableSweetener(addition(0, 'Apple juice concentrate', 'Fruit'))).toBe(true);
  });

  it('treats fermentable juice, cider and must as sweeteners', () => {
    expect(isFermentableSweetener(addition(0, 'Apple Juice', 'Fruit'))).toBe(true);
    expect(isFermentableSweetener(addition(0, 'Grape Juice'))).toBe(true);
    expect(isFermentableSweetener(addition(0, 'Fresh cider'))).toBe(true);
    expect(isFermentableSweetener(addition(0, 'Grape must'))).toBe(true);
  });

  it('ignores lemon and lime juice added for acidity', () => {
    expect(isFermentableSweetener(addition(0, 'Lemon juice'))).toBe(false);
    expect(isFermentableSweetener(addition(0, 'Lime Juice', 'Fruit'))).toBe(false);
  });

  it('ignores non-fermentable sweeteners, nutrients and look-alike names', () => {
    expect(isFermentableSweetener(addition(0, 'Lactose'))).toBe(false);
    expect(isFermentableSweetener(addition(0, 'Erythritol'))).toBe(false);
    expect(isFermentableSweetener(addition(0, 'Honeysuckle', 'Herb'))).toBe(false);
    expect(isFermentableSweetener(addition(0, 'Fermaid O', 'Nutrient'))).toBe(false);
    expect(isFermentableSweetener(addition(0, 'Potassium Sorbate'))).toBe(false);
    expect(isFermentableSweetener(addition(0, 'Raspberries', 'Fruit'))).toBe(false);
  });

  it('knows which additions add no fermentable sugar', () => {
    const known = [
      addition(0, 'Fermaid O', 'Nutrient'),
      addition(0, 'Lalvin 71B', 'Yeast'),
      addition(0, 'Potassium Sorbate'),
      addition(0, 'Campden tablet'),
      addition(0, 'Lalvin VP41'),
      addition(0, 'Acid blend'),
      addition(0, 'Citric acid'),
      addition(0, 'Lemon juice', 'Fruit'),
      addition(0, 'FT Rouge tannin'),
      addition(0, 'Bentonite'),
      addition(0, 'Sparkalloid'),
      addition(0, 'Chitosan'),
      addition(0, 'Kieselsol'),
      addition(0, 'Gelatin'),
      addition(0, 'Pectic enzyme'),
      addition(0, 'French oak cubes'),
      addition(0, 'Cinnamon stick'),
      addition(0, 'Honeysuckle', 'Herb'),
      addition(0, 'Cardamom', 'Spice'),
      addition(0, 'Lactose'),
      addition(0, 'Erythritol'),
      addition(0, 'Monk fruit'),
      addition(0, 'Water'),
      addition(0, 'Spring water'),
    ];
    for (const a of known) expect([a.ingredientName, isKnownNonFermentable(a)]).toEqual([a.ingredientName, true]);
  });

  it('assumes fruit, sweeteners and unrecognised additions may carry sugar', () => {
    const unknown = [
      addition(0, 'Raspberries', 'Fruit'),
      addition(0, 'Blackberry puree'),
      addition(0, 'Mango'),
      addition(0, 'Coconut water'),
      addition(0, 'Clover', 'Honey'),
      addition(0, 'Cinnamon syrup', 'Spice'),
      addition(0, 'Lemon juice concentrate'),
    ];
    for (const a of unknown) expect([a.ingredientName, isKnownNonFermentable(a)]).toEqual([a.ingredientName, false]);
  });
});

describe('gravity stable', () => {
  it('is unknown with fewer than two readings', () => {
    expect(item({ readings: [] }, 'gravity-stable')?.status).toBe('unknown');
    expect(item({ readings: [reading(0, 1.1)] }, 'gravity-stable')?.status).toBe('unknown');
  });

  it('does not say matching readings prove fermentation has finished', () => {
    const result = item({ readings: [reading(0, 1.1)] }, 'gravity-stable');
    expect(result?.detail).toMatch(/no measured change/);
    expect(result?.detail).toMatch(/stalled fermentation can look the same/);
    expect(result?.detail).not.toMatch(/finished/);
  });

  it('is unknown when readings span less than three days', () => {
    const result = item({ readings: [reading(10, 1.0), reading(12, 1.0)] }, 'gravity-stable');
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/less than 3 days/);
  });

  it('warns when readings less than three days apart already show a drop', () => {
    const result = item({ readings: [reading(10, 1.01), reading(12, 1.004)] }, 'gravity-stable');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/dropped from 1.010 to 1.004 over 2 days/);
  });

  it('warns about a drop between readings taken the same day', () => {
    const readings = [
      { date: new Date(Date.UTC(2026, 10, 5, 8)).toISOString(), specificGravity: 1.01 },
      { date: new Date(Date.UTC(2026, 10, 5, 18)).toISOString(), specificGravity: 1.006 },
    ];
    const result = item({ readings }, 'gravity-stable');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/within a day/);
  });

  it('is ok when readings three days apart match', () => {
    const result = item({ readings: [reading(0, 1.1), reading(20, 0.998), reading(23, 0.998)] }, 'gravity-stable');
    expect(result?.status).toBe('ok');
    expect(result?.detail).toBe('Gravity has held at 0.998 over 3 days.');
  });

  it('tolerates a different time of day on the third day', () => {
    const readings = [
      { date: new Date(Date.UTC(2026, 10, 1, 20)).toISOString(), specificGravity: 1.0 },
      { date: new Date(Date.UTC(2026, 10, 4, 9)).toISOString(), specificGravity: 1.0 },
    ];
    expect(item({ readings }, 'gravity-stable')?.status).toBe('ok');
  });

  it('warns when gravity is still dropping', () => {
    const result = item({ readings: [reading(0, 1.01), reading(4, 1.004)] }, 'gravity-stable');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/dropped from 1.010 to 1.004 over 4 days/);
  });

  it('warns when gravity moved in between matching end points, giving the range', () => {
    const result = item({ readings: [reading(0, 1.0), reading(2, 1.003), reading(4, 1.0)] }, 'gravity-stable');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/^Gravity readings ranged from 1.000 to 1.003 over 4 days, most recently 1.000,/);
    expect(result?.detail).not.toMatch(/from 1.000 to 1.000/);
  });

  it('says gravity rose when it went up', () => {
    const result = item({ readings: [reading(0, 1.0), reading(4, 1.004)] }, 'gravity-stable');
    expect(result?.detail).toMatch(/^Gravity rose from 1.000 to 1.004 over 4 days/);
  });

  it('uses the closest reading at least three days back', () => {
    // Day 0 → 5 dropped, but days 5 → 9 held steady.
    const result = item({ readings: [reading(0, 1.02), reading(5, 1.002), reading(7, 1.002), reading(9, 1.002)] }, 'gravity-stable');
    expect(result?.status).toBe('ok');
    expect(result?.detail).toMatch(/over 4 days/);
  });

  it('accepts readings in any order', () => {
    expect(item({ readings: [reading(23, 0.998), reading(20, 0.998)] }, 'gravity-stable')?.status).toBe('ok');
  });

  it('notes that a high steady gravity may be a stall', () => {
    const result = item({ readings: [reading(0, 1.03), reading(5, 1.03)] }, 'gravity-stable');
    expect(result?.status).toBe('ok');
    expect(result?.detail).toMatch(/stalled/);
  });

  it('only counts readings since the last step feed', () => {
    const result = item(
      { readings: [reading(0, 1.0), reading(4, 1.0)], stepFeeds: [{ date: day(5) }] },
      'gravity-stable',
    );
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/since sugar was last added/);
  });

  it('does not count a reading on the same day as an addition, whatever its hidden time', () => {
    const result = item(
      {
        readings: [{ date: day(5, 18), specificGravity: 1.0, isFinal: false }, reading(9, 1.0)],
        additions: [addition(5, 'Honey', 'Honey')],
      },
      'gravity-stable',
    );
    expect(result?.status).toBe('unknown');
  });

  it('treats a sweetener blend that names sugar as fermentable', () => {
    const blend = addition(5, 'Stevia sugar blend');
    expect(isFermentableSweetener(blend)).toBe(true);
    expect(isKnownNonFermentable(blend)).toBe(false);
    expect(isKnownNonFermentable(addition(5, 'Stevia'))).toBe(true);
    const result = item({ readings: [reading(0, 1.0), reading(4, 1.0)], additions: [blend] }, 'gravity-stable');
    expect(result?.status).toBe('unknown');
  });

  it('only counts readings since a sugar feed logged before fermentation ended', () => {
    const input = {
      fermentationCompletedAt: day(10),
      readings: [reading(0, 1.0), reading(4, 1.0), reading(6, 1.0)],
      additions: [addition(5, 'Clover', 'Honey')],
    };
    const result = item(input, 'gravity-stable');
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/since sugar was last added/);
  });

  it('only counts readings since juice was added', () => {
    const input = {
      readings: [reading(0, 1.0), reading(4, 1.0), reading(6, 1.0)],
      additions: [addition(5, 'Apple Juice', 'Fruit')],
    };
    expect(item(input, 'gravity-stable')?.status).toBe('unknown');
  });

  it('restarts after fruit, which may carry sugar', () => {
    const input = {
      readings: [reading(0, 1.0), reading(4, 1.0), reading(6, 1.0)],
      additions: [addition(5, 'Raspberries', 'Fruit')],
    };
    const result = item(input, 'gravity-stable');
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/^Not enough readings since Raspberries was added to tell\./);
  });

  it('restarts after an unrecognised addition', () => {
    const input = {
      readings: [reading(0, 1.0), reading(4, 1.0)],
      additions: [addition(5, 'Mystery blend')],
    };
    expect(item(input, 'gravity-stable')?.status).toBe('unknown');
  });

  it('does not restart after additions known to add no sugar', () => {
    const input = {
      readings: [reading(0, 1.0), reading(4, 1.0)],
      additions: [
        addition(1, 'Fermaid O', 'Nutrient'),
        addition(2, 'Bentonite'),
        addition(2, 'Lemon juice'),
        addition(3, 'Medium toast oak'),
        addition(3, 'Vanilla bean', 'Spice'),
      ],
    };
    expect(item(input, 'gravity-stable')?.status).toBe('ok');
  });

  it('only counts readings since backsweetening', () => {
    const input = {
      fermentationCompletedAt: day(10),
      readings: [reading(8, 0.998), reading(12, 0.998), reading(15, 1.012), reading(19, 1.012)],
      additions: [addition(14, 'Honey', 'Honey')],
    };
    const result = item(input, 'gravity-stable');
    expect(result?.status).toBe('ok');
    expect(result?.detail).toMatch(/held at 1.012 over 4 days/);
  });
});

describe('stabilized before backsweetening', () => {
  const done = { fermentationCompletedAt: day(10) };

  it('is ok with no backsweetening and no stabilizers', () => {
    const result = item({ ...done }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('ok');
    expect(result?.detail).toMatch(/No backsweetening logged/);
  });

  it('reports logged stabilizers without declaring the batch ready', () => {
    const result = item({ ...done, additions: [addition(11, 'Potassium Sorbate'), addition(12, 'Campden tablet')] }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/^No backsweetening logged\. Logged: sorbate on Nov 12 and sulfite on Nov 13\./);
    expect(result?.detail).not.toMatch(/ready/);
  });

  it('describes stabilizers logged before fermentation ended separately', () => {
    const result = item(
      { ...done, additions: [addition(0, 'Campden tablet'), addition(11, 'Potassium Sorbate')] },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(
      /^No backsweetening logged\. Logged: sorbate on Nov 12\. Sulfite on Nov 1 was logged before fermentation ended, so it doesn't count as stabilizing for bottling\./,
    );
  });

  it('is ok when sorbate and sulfite came after fermentation ended and before the honey', () => {
    const result = item(
      {
        ...done,
        additions: [addition(11, 'Potassium Sorbate'), addition(11, 'Potassium Metabisulfite'), addition(12, 'Clover', 'Honey')],
      },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('ok');
    expect(result?.detail).toBe('Sorbate and sulfite were logged after fermentation ended and before Clover was added.');
  });

  it('counts stabilizers logged on the day fermentation ended', () => {
    const result = item(
      {
        ...done,
        additions: [addition(10, 'Potassium Sorbate', 'Other'), addition(10, 'Campden tablet'), addition(12, 'Clover', 'Honey')],
      },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('ok');
  });

  it('does not count sulfite from before fermentation ended', () => {
    const result = item(
      {
        ...done,
        additions: [addition(0, 'Campden tablet'), addition(11, 'Potassium Sorbate'), addition(12, 'Clover', 'Honey')],
      },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/^Clover was added with no sulfite logged before it\./);
    expect(result?.detail).toMatch(/Sulfite on Nov 1 was logged before fermentation ended/);
  });

  it('does not confirm stabilizers when the end of fermentation is unknown', () => {
    const result = item(
      { additions: [addition(0, 'Campden tablet'), addition(1, 'Potassium Sorbate'), addition(12, 'Clover', 'Honey')] },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/^Sorbate and sulfite were logged before Clover was added\. Logged: sorbate on Nov 2 and sulfite on Nov 1\./);
    expect(result?.detail).toMatch(/no end of fermentation recorded/);
  });

  it('treats stabilizers logged on the same day as the sweetener as unverified order', () => {
    const result = item(
      {
        ...done,
        additions: [addition(12, 'Potassium Sorbate'), addition(12, 'Campden tablet'), addition(12, 'Clover', 'Honey')],
      },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/^Sorbate and sulfite were logged on the same day as Clover/);
  });

  it('compares by day, not by the hidden time of each entry', () => {
    // The forms record a date only, so an earlier time on the same day proves nothing.
    const result = item(
      {
        ...done,
        additions: [
          { date: day(12, 8), ingredientName: 'Potassium Sorbate', categoryName: 'Other' },
          { date: day(12, 9), ingredientName: 'Campden tablet', categoryName: 'Other' },
          { date: day(12, 20), ingredientName: 'Clover', categoryName: 'Honey' },
        ],
      },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('unknown');
  });

  it('flags fruit added after fermentation ended without declaring it fine', () => {
    const result = item({ ...done, additions: [addition(12, 'Raspberries', 'Fruit')] }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/^No backsweetening logged, but Raspberries was added after fermentation ended \(Nov 13\)\./);
  });

  it('ignores fruit added before fermentation ended in the stabilizer check', () => {
    const result = item({ ...done, additions: [addition(2, 'Raspberries', 'Fruit')] }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('ok');
  });

  it('names only the stabilizer whose order is unverified', () => {
    const result = item(
      {
        ...done,
        additions: [addition(11, 'Potassium Sorbate'), addition(12, 'Campden tablet'), addition(12, 'Clover', 'Honey')],
      },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/^Sulfite was logged on the same day as Clover/);
  });

  it('warns about juice added after fermentation without stabilizers', () => {
    const result = item({ ...done, additions: [addition(12, 'Apple Juice', 'Fruit')] }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/^Apple Juice was added/);
  });

  it('warns when sweetened with no stabilizers', () => {
    const result = item({ ...done, additions: [addition(12, 'Clover', 'Honey')] }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/^Clover was added with no sorbate or sulfite logged before it\./);
    expect(result?.detail).not.toMatch(/feed during active fermentation/);
  });

  it('names only the missing stabilizer', () => {
    const result = item(
      { ...done, additions: [addition(11, 'Campden tablet'), addition(12, 'Clover', 'Honey')] },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/no sorbate logged/);
  });

  it('warns when stabilizers were logged only after sweetening', () => {
    const result = item(
      {
        ...done,
        additions: [addition(12, 'Clover', 'Honey'), addition(13, 'Potassium Sorbate'), addition(13, 'Campden tablet')],
      },
      'stabilized-before-sweetening',
    );
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/before any sorbate or sulfite was logged/);
  });

  it('treats sugar added before fermentation ended as a feed', () => {
    const result = item({ ...done, additions: [addition(3, 'Clover', 'Honey')] }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('ok');
  });

  it('uses the final reading as the end of fermentation', () => {
    const input = {
      readings: [reading(9, 0.998, true)],
      additions: [addition(3, 'Clover', 'Honey'), addition(12, 'Sugar')],
    };
    const result = item(input, 'stabilized-before-sweetening');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/^Sugar was added/);
  });

  it('without an end of fermentation, counts any sweetener and says it may be a feed', () => {
    const result = item({ additions: [addition(3, 'Clover', 'Honey')] }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/feed during active fermentation/);
  });

  it('ignores non-fermentable sweeteners', () => {
    const result = item({ ...done, additions: [addition(12, 'Lactose')] }, 'stabilized-before-sweetening');
    expect(result?.status).toBe('ok');
  });

  it('ignores a stale completion date when none is passed', () => {
    // The containers pass the date only while the batch is marked complete.
    const result = item({ additions: [addition(12, 'Clover', 'Honey')] }, 'stabilized-before-sweetening');
    expect(result?.detail).toMatch(/feed during active fermentation/);
  });

  describe('with a malolactic culture logged', () => {
    const mlf = addition(1, 'Lalvin VP41');

    it('does not suggest sorbate when nothing is sweetened', () => {
      const result = item({ ...done, additions: [mlf] }, 'stabilized-before-sweetening');
      expect(result?.status).toBe('ok');
      expect(result?.detail).not.toMatch(/add sorbate/i);
      expect(result?.detail).toMatch(/non-fermentable sweetener/);
    });

    it('asks only for sulfite when sweetened without stabilizers', () => {
      const result = item({ ...done, additions: [mlf, addition(12, 'Clover', 'Honey')] }, 'stabilized-before-sweetening');
      expect(result?.status).toBe('warning');
      expect(result?.detail).toMatch(/with no sulfite logged before it/);
      expect(result?.detail).toMatch(/Add sulfite/);
      expect(result?.detail).not.toMatch(/what's missing|no sorbate/);
    });

    it('does not confirm sulfite alone', () => {
      const result = item(
        { ...done, additions: [mlf, addition(11, 'Campden tablet'), addition(12, 'Clover', 'Honey')] },
        'stabilized-before-sweetening',
      );
      expect(result?.status).toBe('unknown');
      expect(result?.detail).toMatch(/^Sulfite was logged before Clover was added\./);
    });
  });
});

describe('sorbate with malolactic fermentation', () => {
  it('is left out when no malolactic culture is logged', () => {
    expect(item({ additions: [addition(1, 'Potassium Sorbate')] }, 'sorbate-with-mlf')).toBeUndefined();
  });

  it('warns when sorbate and a malolactic culture are both logged', () => {
    const result = item({ additions: [addition(1, 'Lalvin VP41'), addition(20, 'Potassium Sorbate')] }, 'sorbate-with-mlf');
    expect(result?.status).toBe('warning');
    expect(result?.detail).toMatch(/geranium/);
  });

  it('is ok with a malolactic culture and no sorbate', () => {
    expect(item({ additions: [addition(1, 'Lalvin VP41')] }, 'sorbate-with-mlf')?.status).toBe('ok');
  });
});

describe('sorbate and carbonation', () => {
  it('is left out when no sorbate is logged', () => {
    expect(item({}, 'sorbate-and-carbonation')).toBeUndefined();
  });

  it('flags that bottle conditioning is unpredictable after sorbate', () => {
    const result = item({ additions: [addition(1, 'Potassium Sorbate')] }, 'sorbate-and-carbonation');
    expect(result?.status).toBe('unknown');
    expect(result?.detail).toMatch(/bottle conditioning with priming sugar is unpredictable/);
    expect(result?.detail).not.toMatch(/won't carbonate/);
  });
});

describe('buildBottlingChecklist', () => {
  it('always returns the gravity and stabilizing checks, in order', () => {
    const items = buildBottlingChecklist({ readings: [], additions: [] });
    expect(items.map((i) => i.id)).toEqual(['gravity-stable', 'stabilized-before-sweetening']);
  });

  it('counts warnings', () => {
    const items = buildBottlingChecklist({
      fermentationCompletedAt: day(10),
      readings: [reading(0, 1.01), reading(4, 1.004)],
      additions: [addition(1, 'VP41'), addition(12, 'Clover', 'Honey'), addition(13, 'Potassium sorbate')],
    });
    expect(items.map((i) => i.id)).toEqual([
      'gravity-stable',
      'stabilized-before-sweetening',
      'sorbate-with-mlf',
      'sorbate-and-carbonation',
    ]);
    expect(countWarnings(items)).toBe(2);
  });
});

describe('summarizeChecklist', () => {
  const make = (id: ChecklistItemId, status: ChecklistItem['status']): ChecklistItem => ({ id, title: id, status, detail: '' });

  it('counts warnings first', () => {
    expect(summarizeChecklist([make('gravity-stable', 'unknown'), make('sorbate-with-mlf', 'warning')])).toEqual({
      tone: 'warning',
      label: '1 thing to check',
    });
  });

  it('calls out unverified gravity instead of "Nothing flagged"', () => {
    expect(summarizeChecklist([make('gravity-stable', 'unknown'), make('stabilized-before-sweetening', 'ok')])).toEqual({
      tone: 'neutral',
      label: 'Gravity not yet verified',
    });
  });

  it('calls out other unverified checks', () => {
    expect(
      summarizeChecklist([make('gravity-stable', 'ok'), make('stabilized-before-sweetening', 'unknown'), make('sorbate-and-carbonation', 'unknown')]),
    ).toEqual({ tone: 'neutral', label: '2 things unverified' });
  });

  it('says nothing is flagged only when every check is ok', () => {
    expect(summarizeChecklist([make('gravity-stable', 'ok'), make('stabilized-before-sweetening', 'ok')])).toEqual({
      tone: 'ok',
      label: 'Nothing flagged',
    });
  });
});
