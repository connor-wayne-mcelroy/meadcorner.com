import { describe, expect, it } from 'vitest';
import { starterPlan, starterRows, starters } from '@meadcorner/brewing/recipe';
import { gallonsToLiters } from '@meadcorner/brewing/measurements';
import { PRESETS } from './constants';

const catalog = (keys: string[]) => keys.map((key, id) => ({ id: id + 1, key }));
const ingredients = catalog(['honey', 'applejuice', 'blueberries', 'cinnamonstick']);
const measures = catalog(['pounds', 'grams', 'gallons', 'liters']);

describe('starter recipes', () => {
  it('offers four distinct recipes', () => {
    expect(PRESETS.map(p => p.id)).toEqual(['traditional', 'cyser', 'melomel', 'metheglin']);
    expect(new Set(PRESETS.map(p => p.title)).size).toBe(4);
  });

  for (const starter of starters) {
    for (const unit of ['gallons', 'liters'] as const) {
      it(starter.title + ' in ' + unit + ' saves the amounts shown in the preview', () => {
        const plan = starterPlan(starter.id, unit);
        const rows = starterRows(plan, ingredients, measures);
        expect(plan.name).toBe(starter.title);
        expect(plan.description.length).toBeLessThanOrEqual(100);
        expect(plan.recipeInstructions.length).toBeLessThanOrEqual(10000);
        expect(plan.recipeInstructions).toContain(unit === 'liters' ? '4 L' : '1 US gal');
        if (unit === 'liters') expect(gallonsToLiters(plan.gallons)).toBeCloseTo(4);
        else expect(plan.gallons).toBe(1);
        expect(rows).toHaveLength(starter.id === 'traditional' ? 1 : 2);
        for (const [i, portion] of plan.portions.entries()) {
          const saved = rows[i];
          expect(ingredients[saved.ingredientId - 1].key).toBe(portion.key);
          expect(measures[saved.unitId - 1].key).toBe(
            { g: 'grams', lb: 'pounds', gal: 'gallons', L: 'liters' }[portion.unit]
          );
          expect(saved.amount).toBeGreaterThan(0);
          expect(plan.recipeInstructions).toContain(saved.amount + ' ' + portion.unit + ' ' + saved.notes);
        }
      });
    }
  }

  it('accepts legacy unit keys and never assigns a missing ingredient to another row', () => {
    const plan = starterPlan('melomel', 'gallons');
    const rows = starterRows(plan, catalog(['HONEY']), catalog(['pound']));
    expect(rows).toHaveLength(1);
    expect(rows[0].amount).toBe(2);
    expect(starterRows(plan, ingredients, [])).toEqual([]);
    expect(plan.recipeInstructions).toContain('blueberry purée');
  });
});
