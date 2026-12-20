import { Bottling } from "@/api/bottlings";
import { Note } from "@/api/notes";
import { NutrientAddition } from "@/api/nutrientAdditions";
import { Photo } from "@/api/photos";
import { PhReading } from "@/api/phReadings";
import { Reading } from "@/api/readings";
import { StepFeed } from "@/api/stepFeeds";
import { TastingNote } from "@/api/tastingNotes";
import { TemperatureReading } from "@/api/temperatureReadings";
import type { HydrometerJournalEntry } from "@/utils/hydrometerJournal";

export type NutrientItem = NutrientAddition & {
  type: 'nutrient';
  ingredientName: string;
  unitName: string;
};

export type TastingItem = TastingNote & {
  type: 'tasting';
};

export type NoteItem = Note & {
  type: 'note';
};

export type ReadingItem = Reading & {
  type: 'reading';
};

export type PhReadingItem = PhReading & {
  type: 'ph-reading';
};

export type TemperatureReadingItem = TemperatureReading & {
  type: 'temperature-reading';
};

export type BottlingItem = Bottling & {
  type: 'bottling';
};

export type PhotoItem = Photo & {
  type: 'photo';
};

export type StepFeedItem = StepFeed & {
  type: 'step-feed';
};

// Attach, detach and backfill lines derived from the batch's hydrometer
// attachments. Their id is a string ("12-attached"), unique within the type.
export type HydrometerItem = HydrometerJournalEntry & {
  type: 'hydrometer';
};

export type JournalItem =
  | NutrientItem
  | TastingItem
  | NoteItem
  | ReadingItem
  | PhReadingItem
  | TemperatureReadingItem
  | BottlingItem
  | PhotoItem
  | StepFeedItem
  | HydrometerItem;

