import { useState, useEffect } from 'react';
import type { FieldValues, UseFormWatch } from 'react-hook-form';

// A submitted calculation is only valid until a field or unit changes.
export function useCalculation<T extends FieldValues, R>(watch: UseFormWatch<T>) {
  const [result, setResult] = useState<R | null>(null);
  useEffect(() => {
    const subscription = watch(() => setResult(null));
    return () => subscription.unsubscribe();
  }, [watch]);
  return [result, setResult] as const;
}
