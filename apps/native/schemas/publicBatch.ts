import { z } from 'zod';
import { batchSchema } from './batch';
import { batchIngredientSchema } from './batchIngredients';
import { readingSchema } from './readings';
import { phReadingSchema } from './phReadings';
import { photoSchema } from './photos';
import { tastingNoteSchema } from './tastingNotes';
import { nutrientAdditionSchema } from './nutrientAdditions';
import { bottlingSchema } from './bottlings';
import { noteSchema } from './notes';

// Public batch response schema
export const publicBatchSchema = z.object({
  batch: batchSchema.omit({
    publicImportCount: true,
    publicViewCount: true,
  }),
  batchIngredients: z.array(batchIngredientSchema),
  readings: z.array(readingSchema),
  phReadings: z.array(phReadingSchema),
  photos: z.array(photoSchema),
  tastingNotes: z.array(tastingNoteSchema),
  notes: z.array(noteSchema),
  additions: z.array(nutrientAdditionSchema),
  bottlings: z.array(bottlingSchema),
});


