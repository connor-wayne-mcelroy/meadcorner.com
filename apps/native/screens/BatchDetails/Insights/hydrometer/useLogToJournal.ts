import type { BatchHydrometerAttachment } from '@/api/hydrometers';
import { createReading } from '@/api/readings';
import { createTemperatureReading } from '@/api/temperatureReadings';
import type { CreateReading } from '@/schemas/readings';
import {
  createTemperatureReadingSchema,
  type CreateTemperatureReading,
  type TemperatureUnit,
} from '@/schemas/temperatureReadings';
import { invalidateReadingQueries, invalidateTemperatureReadingQueries } from '@/utils/queryInvalidation';
import { convertTemp } from '@/utils/temperature';
import { useMutation } from '@tanstack/react-query';

export interface JournalEntries {
  gravity: CreateReading;
  // Null when the device sent no temperature, or one the Journal doesn't accept.
  temperature: CreateTemperatureReading | null;
}

// The Journal entries for a hydrometer's latest reading: the calibrated
// gravity and the temperature as shown on the tile, dated when the device
// reported them.
export function journalEntriesFor(attachment: BatchHydrometerAttachment, unit: TemperatureUnit): JournalEntries | null {
  const { latest, hydrometer } = attachment;
  if (!latest) return null;
  const notes = `From ${hydrometer.name}`;
  const temperature =
    latest.temperatureC === null
      ? null
      : createTemperatureReadingSchema.safeParse({
          unit,
          temperature: Number(convertTemp(latest.temperatureC, 'C', unit).toFixed(1)),
          date: latest.recordedAt,
          notes,
        });
  return {
    gravity: { specificGravity: Number(latest.specificGravity.toFixed(3)), date: latest.recordedAt, notes },
    temperature: temperature?.success ? temperature.data : null,
  };
}

export function useLogToJournal(batchId: number) {
  return useMutation({
    mutationFn: async ({ gravity, temperature }: JournalEntries) => {
      await createReading(batchId, gravity);
      if (temperature) await createTemperatureReading(batchId, temperature);
    },
    // Settled, not success: the gravity may have saved before the temperature failed.
    onSettled: () => {
      invalidateReadingQueries(batchId);
      invalidateTemperatureReadingQueries(batchId);
    },
  });
}
