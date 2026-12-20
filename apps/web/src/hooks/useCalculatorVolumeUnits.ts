import { useEffect, useMemo, useRef } from 'react';
import { useMe } from './useMe';
import { useAccountReady } from './useAccountReady';
import { useUnits } from '../pages/batch-details/useUnits';
import type { Unit } from '../api/units';

// Gallons and liters for the calculators, plus the visitor's default: their
// saved preference when signed in, otherwise gallons. preferredUnit stays
// undefined until units (and, for a verified account, the profile) have
// loaded, so a default is never picked from partial data.
export function useCalculatorVolumeUnits() {
  const accountReady = useAccountReady();
  const { data: user, isPending: mePending } = useMe();
  const unitsQuery = useUnits();

  const volumeUnits = useMemo(
    () => (unitsQuery.data ?? []).filter((unit) => unit.key === 'gallons' || unit.key === 'liters'),
    [unitsQuery.data],
  );

  // A disabled query reports isPending, so only wait on the profile when it
  // can actually load.
  const profileSettled = !accountReady || !mePending;
  const gallons = volumeUnits.find((unit) => unit.key === 'gallons');
  const saved = user?.preferredVolumeUnitId
    ? volumeUnits.find((unit) => unit.id === user.preferredVolumeUnitId)
    : undefined;
  const preferredUnit = profileSettled ? saved ?? gallons ?? volumeUnits[0] : undefined;
  // A catalog with no gallons or liters (an unseeded database) would leave
  // Calculate disabled with no explanation, so report it like a failed load.
  const noVolumeUnits = unitsQuery.isSuccess && volumeUnits.length === 0;

  return {
    volumeUnits,
    preferredUnit,
    unitsError: unitsQuery.isError || noVolumeUnits,
    retryUnits: () => void unitsQuery.refetch(),
  };
}

// React Hook Form only reads defaultValues on the first render, and on a cold
// visit units arrive after it. Fill the unit once the default is known, unless
// the visitor has already picked one. Without this, a form could calculate
// with no unit selected and silently treat the volume as the wrong unit.
export function useFillDefaultVolumeUnit(
  preferredUnit: Unit | undefined,
  currentUnitId: number | undefined,
  fill: (unit: Unit) => void,
) {
  const fillRef = useRef(fill);
  useEffect(() => {
    fillRef.current = fill;
  });

  useEffect(() => {
    if (preferredUnit && currentUnitId == null) {
      fillRef.current(preferredUnit);
    }
  }, [preferredUnit, currentUnitId]);
}
