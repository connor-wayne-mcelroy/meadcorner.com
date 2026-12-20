import { Fab, useTheme } from '@mui/material';
import { useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import { AddLogDialog } from './AddLogDialog';
import type { Unit } from '../../../../api/units';
import { CreateBottlingDialog } from './CreateBottlingDialog';
import { CreateReadingDialog } from './CreateReadingDialog';
import { CreatePhReadingDialog } from './CreatePhReadingDialog';
import { CreateTemperatureReadingDialog } from './CreateTemperatureReadingDialog';
import { CreateTastingNoteDialog } from './CreateTastingNoteDialog';
import { CreateIngredientDialog } from './CreateIngredientDialog';
import { CreatePhotoDialog } from './CreatePhotoDialog';
import { CreateNoteDialog } from './CreateNoteDialog';
import { CreateStepFeedDialog } from './CreateStepFeedDialog';

interface AddLogFabProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  batchId: number;
  units: Unit[];
}

export function AddLogFab({ open, onOpen, onClose, batchId, units }: AddLogFabProps) {
  const theme = useTheme();

  const [active, setActive] = useState<
    | 'Bottling'
    | 'Reading'
    | 'PhReading'
    | 'TemperatureReading'
    | 'TastingNote'
    | 'Ingredient'
    | 'Photo'
    | 'Note'
    | 'StepFeed'
    | null
  >(null);
  const closeEntry = () => setActive(null);
  return (
    <>
      <Fab
        color="primary"
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          boxShadow: theme.shadows[8],
          '&:hover': {
            transform: 'scale(1.1)',
            boxShadow: theme.shadows[12],
          },
          transition: 'all 0.2s ease-in-out',
        }}
        onClick={onOpen}
        aria-label="add log"
      >
        <AddIcon />
      </Fab>

      <AddLogDialog
        open={open}
        onClose={onClose}
        onAddIngredient={() => setActive('Ingredient')}
        onAddTastingNote={() => setActive('TastingNote')}
        onAddReading={() => setActive('Reading')}
        onAddPhReading={() => setActive('PhReading')}
        onAddTemperatureReading={() => setActive('TemperatureReading')}
        onAddPhoto={() => setActive('Photo')}
        onAddBottling={() => setActive('Bottling')}
        onAddNote={() => setActive('Note')}
        onAddStepFeed={() => setActive('StepFeed')}
      />

      {active === 'Bottling' && (
        <CreateBottlingDialog open onClose={closeEntry} batchId={batchId} units={units} />
      )}

      {active === 'Reading' && <CreateReadingDialog open onClose={closeEntry} batchId={batchId} />}

      {active === 'PhReading' && (
        <CreatePhReadingDialog open onClose={closeEntry} batchId={batchId} />
      )}

      {active === 'TemperatureReading' && (
        <CreateTemperatureReadingDialog open onClose={closeEntry} batchId={batchId} />
      )}

      {active === 'TastingNote' && (
        <CreateTastingNoteDialog open onClose={closeEntry} batchId={batchId} />
      )}

      {active === 'Ingredient' && (
        <CreateIngredientDialog open onClose={closeEntry} batchId={batchId} units={units} />
      )}

      {active === 'Photo' && <CreatePhotoDialog open onClose={closeEntry} batchId={batchId} />}

      {active === 'Note' && <CreateNoteDialog open onClose={closeEntry} batchId={batchId} />}

      {active === 'StepFeed' && (
        <CreateStepFeedDialog open onClose={closeEntry} batchId={batchId} />
      )}
    </>
  );
}
