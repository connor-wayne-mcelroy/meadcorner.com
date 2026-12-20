import {
  Box,
  Typography,
  Paper,
  Fade,
  useTheme,
  alpha,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useState } from 'react';
import { formatDate } from '../../../../utils/formatDate';
import { JournalEventRow } from './JournalEventRow';
import { useBatchJournalData } from './useBatchJournalData';
import { filterJournalEvents, useJournalFilterBar } from './JournalFilterBar';
import { useCarbonationTypes } from '../useCarbonationTypes';
import type { Reading } from '../../../../api/readings';
import type { PhReading } from '../../../../api/phReadings';
import type { TemperatureReading } from '../../../../api/temperatureReadings';
import type { TastingNote } from '../../../../api/tastingNotes';
import type { Note } from '../../../../api/notes';
import type { Bottling } from '../../../../api/bottlings';
import type { Unit } from '../../../../api/units';
import type { NutrientAddition } from '../../../../api/nutrientAdditions';
import type { Photo } from '../../../../api/photos';
import type { StepFeedRow } from '../../../../api/stepFeeds';
import { Icons } from '../../../../components/Icons';
import { UpdateTastingNoteDialog } from './UpdateTastingNoteDialog';
import { UpdateReadingDialog } from './UpdateReadingDialog';
import { UpdatePhReadingDialog } from './UpdatePhReadingDialog';
import { UpdateTemperatureReadingDialog } from './UpdateTemperatureReadingDialog';
import { UpdateBottlingDialog } from './UpdateBottlingDialog';
import { UpdateIngredientDialog } from './UpdateIngredientDialog';
import { UpdatePhotoDialog } from './UpdatePhotoDialog';
import { UpdateNoteDialog } from './UpdateNoteDialog';
import { UpdateStepFeedDialog } from './UpdateStepFeedDialog';
import { getResizedUrl } from '../../../../utils/imageUtils';
import Sensors from '@mui/icons-material/Sensors';
import { describeHydrometerEntry, type HydrometerJournalEntry } from './hydrometerJournalEntries';

type JournalEventMap = {
  reading: Reading;
  'ph-reading': PhReading;
  'temperature-reading': TemperatureReading;
  ingredient: NutrientAddition;
  photo: Photo;
  'tasting-note': TastingNote;
  note: Note;
  bottling: Bottling;
  'step-feed': StepFeedRow;
  hydrometer: HydrometerJournalEntry;
};

export type JournalEvent = {
  [K in keyof JournalEventMap]: {
    type: K;
    date: string;
    data: JournalEventMap[K];
  };
}[keyof JournalEventMap];

interface JournalTimelineProps {
  batchId: number;
  units: Unit[];
}

export function JournalTimeline({ batchId, units }: JournalTimelineProps) {
  const theme = useTheme();
  const { data: carbonationTypes = [] } = useCarbonationTypes();

  // Dialog states for update dialogs
  const [bottlingDialogOpen, setBottlingDialogOpen] = useState(false);
  const [readingDialogOpen, setReadingDialogOpen] = useState(false);
  const [phReadingDialogOpen, setPhReadingDialogOpen] = useState(false);
  const [temperatureReadingDialogOpen, setTemperatureReadingDialogOpen] = useState(false);
  const [tastingNoteDialogOpen, setTastingNoteDialogOpen] = useState(false);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [ingredientDialogOpen, setIngredientDialogOpen] = useState(false);
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [stepFeedDialogOpen, setStepFeedDialogOpen] = useState(false);

  // Editing data states
  const [editingBottling, setEditingBottling] = useState<Bottling | undefined>(undefined);
  const [editingReading, setEditingReading] = useState<Reading | undefined>(undefined);
  const [editingPhReading, setEditingPhReading] = useState<PhReading | undefined>(undefined);
  const [editingTemperatureReading, setEditingTemperatureReading] = useState<
    TemperatureReading | undefined
  >(undefined);
  const [editingTastingNote, setEditingTastingNote] = useState<TastingNote | undefined>(undefined);
  const [editingNote, setEditingNote] = useState<Note | undefined>(undefined);
  const [editingIngredient, setEditingIngredient] = useState<NutrientAddition | undefined>(
    undefined
  );
  const [editingPhoto, setEditingPhoto] = useState<Photo | undefined>(undefined);
  const [editingStepFeed, setEditingStepFeed] = useState<StepFeedRow | undefined>(undefined);

  // Close handlers that clear editing data
  const handleCloseBottlingDialog = () => {
    setBottlingDialogOpen(false);
    setEditingBottling(undefined);
  };

  const handleCloseReadingDialog = () => {
    setReadingDialogOpen(false);
    setEditingReading(undefined);
  };

  const handleClosePhReadingDialog = () => {
    setPhReadingDialogOpen(false);
    setEditingPhReading(undefined);
  };

  const handleCloseTemperatureReadingDialog = () => {
    setTemperatureReadingDialogOpen(false);
    setEditingTemperatureReading(undefined);
  };

  const handleCloseTastingNoteDialog = () => {
    setTastingNoteDialogOpen(false);
    setEditingTastingNote(undefined);
  };
  const handleCloseNoteDialog = () => {
    setNoteDialogOpen(false);
    setEditingNote(undefined);
  };

  const handleCloseIngredientDialog = () => {
    setIngredientDialogOpen(false);
    setEditingIngredient(undefined);
  };

  const handleClosePhotoDialog = () => {
    setPhotoDialogOpen(false);
    setEditingPhoto(undefined);
  };

  const handleCloseStepFeedDialog = () => {
    setStepFeedDialogOpen(false);
    setEditingStepFeed(undefined);
  };

  // Edit handlers
  const handleEditBottling = (bottling: Bottling) => {
    setEditingBottling(bottling);
    setBottlingDialogOpen(true);
  };

  const handleEditReading = (reading: Reading) => {
    setEditingReading(reading);
    setReadingDialogOpen(true);
  };

  const handleEditPhReading = (reading: PhReading) => {
    setEditingPhReading(reading);
    setPhReadingDialogOpen(true);
  };

  const handleEditTemperatureReading = (reading: TemperatureReading) => {
    setEditingTemperatureReading(reading);
    setTemperatureReadingDialogOpen(true);
  };

  const handleEditTastingNote = (tastingNote: TastingNote) => {
    setEditingTastingNote(tastingNote);
    setTastingNoteDialogOpen(true);
  };
  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setNoteDialogOpen(true);
  };

  const handleEditIngredient = (ingredient: NutrientAddition) => {
    setEditingIngredient(ingredient);
    setIngredientDialogOpen(true);
  };

  const handleEditPhoto = (photo: Photo) => {
    setEditingPhoto(photo);
    setPhotoDialogOpen(true);
  };

  const handleEditStepFeed = (stepFeed: StepFeedRow) => {
    setEditingStepFeed(stepFeed);
    setStepFeedDialogOpen(true);
  };

  const {
    readings,
    phReadings,
    temperatureReadings,
    ingredients,
    tastingNotes,
    notes,
    photos,
    bottlings,
    stepFeeds,
    hydrometerEntries,
    loading,
    errors,
  } = useBatchJournalData(batchId);

  const { FilterBar, activeFilters } = useJournalFilterBar();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
        <CircularProgress size={40} />
      </Box>
    );
  }

  // Check for any errors and display them
  const hasErrors = Object.values(errors).some((error) => error !== null && error !== undefined);
  if (hasErrors) {
    return (
      <Box sx={{ p: 2 }}>
        {Object.entries(errors).map(([key, error]) => {
          if (!error) return null;
          return (
            <Alert key={key} severity="error" sx={{ mb: 2 }}>
              Failed to load {key}: {error instanceof Error ? error.message : 'Unknown error'}
            </Alert>
          );
        })}
      </Box>
    );
  }

  const events: JournalEvent[] = [
    ...readings.map((r) => ({ type: 'reading' as const, date: r.date, data: r })),
    ...phReadings.map((r) => ({ type: 'ph-reading' as const, date: r.date, data: r })),
    ...temperatureReadings.map((r) => ({
      type: 'temperature-reading' as const,
      date: r.date,
      data: r,
    })),
    ...ingredients.map((i: NutrientAddition) => ({
      type: 'ingredient' as const,
      date: i.date,
      data: i,
    })),
    ...tastingNotes.map((n: TastingNote) => ({
      type: 'tasting-note' as const,
      date: n.date,
      data: n,
    })),
    ...notes.map((n: Note) => ({ type: 'note' as const, date: n.date, data: n })),
    ...photos
      .filter((p) => p.date)
      .map((p: Photo) => ({ type: 'photo' as const, date: p.date!, data: p })),
    ...bottlings
      .filter((b) => b.date)
      .map((b: Bottling) => ({ type: 'bottling' as const, date: b.date!, data: b })),
    ...stepFeeds.map((s: StepFeedRow) => ({ type: 'step-feed' as const, date: s.date, data: s })),
    ...hydrometerEntries.map((h) => ({ type: 'hydrometer' as const, date: h.date, data: h })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); // Most recent first

  const filteredEvents = filterJournalEvents(events, activeFilters);

  const groupEventsByDate = () => {
    const groups: { [key: string]: JournalEvent[] } = {};

    // Group by date
    filteredEvents.forEach((event) => {
      const date = formatDate(event.date);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(event);
    });

    return groups;
  };

  const groupedEvents = groupEventsByDate();

  const getEventConfig = (event: JournalEvent) => {
    switch (event.type) {
      case 'reading':
        return {
          icon: <Icons.reading />,
          color: theme.palette.primary.main,
          bgColor: alpha(theme.palette.primary.main, 0.1),
          label: 'SG Reading',
          description: () =>
            `SG: ${event.data.specificGravity}${event.data.isFinal ? ' (FG)' : ''}${event.data.notes ? ` - ${event.data.notes}` : ''}`,
        };
      case 'ph-reading':
        return {
          icon: <Icons.phReading />,
          color: theme.palette.info.main,
          bgColor: alpha(theme.palette.info.main, 0.1),
          label: 'pH Reading',
          description: () =>
            `pH: ${event.data.phValue}${event.data.notes ? ` - ${event.data.notes}` : ''}`,
        };
      case 'temperature-reading':
        return {
          icon: <Icons.temperature />,
          color: theme.palette.info.main,
          bgColor: alpha(theme.palette.info.main, 0.1),
          label: 'Temperature',
          description: () =>
            `${event.data.temperature}\u00b0${event.data.unit}${event.data.notes ? ` - ${event.data.notes}` : ''}`,
        };
      case 'ingredient':
        return {
          icon: <Icons.ingredients />,
          color: theme.palette.success.main,
          bgColor: alpha(theme.palette.success.main, 0.1),
          label: 'Ingredient',
          description: () =>
            `${event.data.ingredientName} (${event.data.amount} ${event.data.unitName})${event.data.note ? ` - ${event.data.note}` : ''}`,
        };
      case 'photo':
        return {
          icon: <Icons.photos />,
          color: theme.palette.info.main,
          bgColor: alpha(theme.palette.info.main, 0.1),
          label: 'Photo',
          description: () => event.data.caption || '',
          photoUrl: () => getResizedUrl(event.data.url, 256),
          caption: () => event.data.caption || undefined,
        };
      case 'tasting-note':
        return {
          icon: <Icons.star />,
          color: theme.palette.warning.main,
          bgColor: alpha(theme.palette.warning.main, 0.1),
          label: 'Tasting',
          description: () => event.data.notes || '',
          rating: () => event.data.rating,
        };
      case 'note':
        return {
          icon: <Icons.notes />,
          color: theme.palette.info.main,
          bgColor: alpha(theme.palette.info.main, 0.1),
          label: 'Note',
          description: () => {
            const note = event.data as Note;
            return note.title ? `${note.title}: ${note.content}` : note.content;
          },
        };
      case 'bottling':
        return {
          icon: <Icons.bottle />,
          color: theme.palette.secondary.main,
          bgColor: alpha(theme.palette.secondary.main, 0.1),
          label: 'Bottling',
          description: () => {
            const bottling = event.data;
            const carbonationType = carbonationTypes.find(
              (type) => type.id === bottling.carbonationTypeId
            );
            const carbonationName = carbonationType?.name || 'Unknown';
            const unitName = bottling.unitAbbreviation || 'units';
            return `${bottling.bottleCount} bottles (${bottling.bottleSize}${unitName}) - ${carbonationName}${bottling.notes ? ` - ${bottling.notes}` : ''}`;
          },
        };
      case 'step-feed':
        return {
          icon: <Icons.reading />,
          color: theme.palette.success.main,
          bgColor: alpha(theme.palette.success.main, 0.1),
          label: 'Step Feeding',
          description: () => {
            const sf = event.data;
            const pre = Number(sf.preFeedingSg).toFixed(3);
            const post = Number(sf.postFeedingSg).toFixed(3);
            const bump = (Number(sf.postFeedingSg) - Number(sf.preFeedingSg)).toFixed(3);
            const ingredients = sf.ingredientsNote ? ` - ${sf.ingredientsNote}` : '';
            const notes = sf.notes ? ` (${sf.notes})` : '';
            return `${pre} → ${post} (+${bump})${ingredients}${notes}`;
          },
        };
      case 'hydrometer':
        return {
          icon: <Sensors />,
          color: theme.palette.primary.main,
          bgColor: alpha(theme.palette.primary.main, 0.1),
          label: 'Hydrometer',
          description: () => describeHydrometerEntry(event.data, formatDate),
          // Managed from the Insights tab; nothing to edit here.
          interactive: false,
        };
      default:
        return {
          icon: <Icons.other />,
          color: theme.palette.text.secondary,
          bgColor: alpha(theme.palette.text.secondary, 0.1),
          label: 'Event',
          description: () => 'Unknown event type',
        };
    }
  };

  const handleRowClick = (event: JournalEvent) => {
    switch (event.type) {
      case 'reading':
        handleEditReading(event.data);
        break;
      case 'ph-reading':
        handleEditPhReading(event.data);
        break;
      case 'temperature-reading':
        handleEditTemperatureReading(event.data);
        break;
      case 'ingredient':
        handleEditIngredient(event.data);
        break;
      case 'tasting-note':
        handleEditTastingNote(event.data);
        break;
      case 'note':
        handleEditNote(event.data as Note);
        break;
      case 'bottling':
        handleEditBottling(event.data);
        break;
      case 'photo':
        handleEditPhoto(event.data);
        break;
      case 'step-feed':
        handleEditStepFeed(event.data);
        break;
    }
  };

  if (filteredEvents.length === 0) {
    return (
      <>
        <FilterBar />
        <Paper
          elevation={0}
          sx={{
            p: 4,
            textAlign: 'center',
            bgcolor: alpha(theme.palette.background.paper, 0.5),
            borderTop: `1px solid ${theme.palette.divider}`,
            borderRadius: 2,
          }}
        >
          <Icons.noData sx={{ fontSize: 48, color: theme.palette.text.secondary, mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No journal entries yet
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Start documenting your mead journey by adding ingredients, readings, photos, and notes
          </Typography>
        </Paper>
      </>
    );
  }

  return (
    <>
      <FilterBar />
      <Box>
        {Object.entries(groupedEvents).map(([date, dayEvents], dayIndex) => (
          <Fade in timeout={300 + dayIndex * 100} key={date}>
            <Box sx={{ mb: 3 }}>
              <Typography
                variant="h6"
                sx={{
                  mb: 2,
                  color: theme.palette.text.primary,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <Icons.noData sx={{ fontSize: 20 }} />
                {date}
              </Typography>
              <Box>
                {dayEvents.map((event, eventIndex) => {
                  const config = getEventConfig(event);
                  return (
                    <JournalEventRow
                      key={`${event.type}-${event.data.id}`}
                      event={event}
                      index={eventIndex}
                      config={config}
                      onClick={handleRowClick}
                    />
                  );
                })}
              </Box>
            </Box>
          </Fade>
        ))}
      </Box>

      {/* Update Dialogs */}
      {editingBottling && (
        <UpdateBottlingDialog
          open={bottlingDialogOpen}
          onClose={handleCloseBottlingDialog}
          batchId={batchId}
          units={units}
          bottling={editingBottling}
        />
      )}
      {editingReading && (
        <UpdateReadingDialog
          open={readingDialogOpen}
          onClose={handleCloseReadingDialog}
          batchId={batchId}
          reading={editingReading}
        />
      )}
      {editingPhReading && (
        <UpdatePhReadingDialog
          open={phReadingDialogOpen}
          onClose={handleClosePhReadingDialog}
          batchId={batchId}
          reading={editingPhReading}
        />
      )}
      {editingTemperatureReading && (
        <UpdateTemperatureReadingDialog
          open={temperatureReadingDialogOpen}
          onClose={handleCloseTemperatureReadingDialog}
          batchId={batchId}
          reading={editingTemperatureReading}
        />
      )}
      {editingTastingNote && (
        <UpdateTastingNoteDialog
          open={tastingNoteDialogOpen}
          onClose={handleCloseTastingNoteDialog}
          batchId={batchId}
          note={editingTastingNote}
        />
      )}
      {editingNote && (
        <UpdateNoteDialog
          open={noteDialogOpen}
          onClose={handleCloseNoteDialog}
          batchId={batchId}
          note={editingNote}
        />
      )}
      {editingIngredient && (
        <UpdateIngredientDialog
          open={ingredientDialogOpen}
          onClose={handleCloseIngredientDialog}
          batchId={batchId}
          units={units}
          addition={editingIngredient}
        />
      )}
      {editingPhoto && (
        <UpdatePhotoDialog
          open={photoDialogOpen}
          onClose={handleClosePhotoDialog}
          batchId={batchId}
          photo={editingPhoto}
        />
      )}
      {editingStepFeed && (
        <UpdateStepFeedDialog
          open={stepFeedDialogOpen}
          onClose={handleCloseStepFeedDialog}
          batchId={batchId}
          stepFeed={editingStepFeed}
        />
      )}
    </>
  );
}
