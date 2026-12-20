export interface FortificationResult {
  spiritVol: number;
  newAbv: number;
  newVol: number;
}

export type FortificationOutcome =
  | { kind: 'ok'; result: FortificationResult }
  | { kind: 'noop'; message: string }
  | { kind: 'unreachable'; message: string };

/**
 * Solve for the spirit volume required to bring a batch from `currentAbv` up to
 * `targetAbv` using a spirit at `spiritAbv`. Volumes are unit-agnostic — the
 * result is in the same unit as `batchVol`.
 */
export function solveSpiritVolume(
  batchVol: number,
  currentAbv: number,
  spiritAbv: number,
  targetAbv: number
): FortificationOutcome {
  if (targetAbv <= currentAbv) {
    return {
      kind: 'noop',
      message: 'Target ABV is at or below the current ABV — no fortification needed.',
    };
  }
  if (targetAbv >= spiritAbv) {
    return {
      kind: 'unreachable',
      message:
        'The spirit is not strong enough to reach this target ABV. Use a higher-proof spirit or lower the target.',
    };
  }
  const spiritVol = (batchVol * (targetAbv - currentAbv)) / (spiritAbv - targetAbv);
  return {
    kind: 'ok',
    result: { spiritVol, newAbv: targetAbv, newVol: batchVol + spiritVol },
  };
}

/**
 * Compute the resulting ABV when blending `spiritVol` of a `spiritAbv` spirit
 * into a batch of `batchVol` at `currentAbv`. All volumes use the same unit.
 */
export function solveResultingAbv(
  batchVol: number,
  currentAbv: number,
  spiritAbv: number,
  spiritVol: number
): FortificationResult {
  const newVol = batchVol + spiritVol;
  const newAbv = (currentAbv * batchVol + spiritAbv * spiritVol) / newVol;
  return { spiritVol, newAbv, newVol };
}
