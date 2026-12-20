import { describe, expect, it } from 'vitest';
import { isReservedUsername } from './profile.js';

describe('isReservedUsername', () => {
  it('reserves the brand anywhere and staff words as whole parts', () => {
    for (const name of ['meadcorner', 'mead_corner_help', 'the_meadcorner', 'admin', 'admin1', 'support_team', 'official_mead']) {
      expect(isReservedUsername(name), name).toBe(true);
    }
  });

  it('leaves ordinary words that merely contain a staff word', () => {
    for (const name of ['badminton', 'staffordshire_mead', 'unofficial', 'modern_meads', 'teamaker', 'mead_team', 'mod_brewer']) {
      expect(isReservedUsername(name), name).toBe(false);
    }
  });
});
