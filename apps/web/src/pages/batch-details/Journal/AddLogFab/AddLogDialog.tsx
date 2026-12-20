import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  ButtonBase,
  Stack,
} from '@mui/material';
import { Icons } from '../../../../components/Icons';

export type LogType =
  | 'reading'
  | 'ph-reading'
  | 'temperature-reading'
  | 'addition'
  | 'photo'
  | 'tasting-note'
  | 'note'
  | 'bottling'
  | 'step-feed';

interface AddLogDialogProps {
  open: boolean;
  onClose: () => void;
  onAddIngredient: () => void;
  onAddTastingNote: () => void;
  onAddReading: () => void;
  onAddPhReading: () => void;
  onAddTemperatureReading: () => void;
  onAddPhoto: () => void;
  onAddBottling: () => void;
  onAddNote: () => void;
  onAddStepFeed: () => void;
}

interface LogOption {
  type: LogType;
  title: string;
  description: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export function AddLogDialog({
  open,
  onClose,
  onAddIngredient,
  onAddTastingNote,
  onAddReading,
  onAddPhReading,
  onAddTemperatureReading,
  onAddPhoto,
  onAddBottling,
  onAddNote,
  onAddStepFeed,
}: AddLogDialogProps) {
  const logOptions: LogOption[] = [
    {
      type: 'reading',
      title: 'SG Reading',
      description: 'Track specific gravity over time',
      icon: <Icons.reading sx={{ fontSize: 28 }} />,
      onSelect: onAddReading,
    },
    {
      type: 'step-feed',
      title: 'Step Feeding',
      description: 'Log a staggered honey/sugar addition with pre/post gravity',
      icon: <Icons.reading sx={{ fontSize: 28 }} />,
      onSelect: onAddStepFeed,
    },
    {
      type: 'ph-reading',
      title: 'pH Reading',
      description: 'Track pH levels during fermentation',
      icon: <Icons.phReading sx={{ fontSize: 28 }} />,
      onSelect: onAddPhReading,
    },
    {
      type: 'temperature-reading',
      title: 'Temperature Reading',
      description: 'Track fermentation temperature over time',
      icon: <Icons.temperature sx={{ fontSize: 28 }} />,
      onSelect: onAddTemperatureReading,
    },
    {
      type: 'addition',
      title: 'Ingredient Addition',
      description: 'Add nutrients, stabilizers, or other ingredients',
      icon: <Icons.ingredients sx={{ fontSize: 28 }} />,
      onSelect: onAddIngredient,
    },
    {
      type: 'photo',
      title: 'Photo',
      description: 'Capture visual progress of your batch',
      icon: <Icons.photos sx={{ fontSize: 28 }} />,
      onSelect: onAddPhoto,
    },
    {
      type: 'tasting-note',
      title: 'Tasting Note',
      description: 'Document flavor profiles and observations',
      icon: <Icons.star sx={{ fontSize: 28 }} />,
      onSelect: onAddTastingNote,
    },
    {
      type: 'note',
      title: 'Note',
      description: 'Write free-form notes about your batch',
      icon: <Icons.notes sx={{ fontSize: 28 }} />,
      onSelect: onAddNote,
    },
    {
      type: 'bottling',
      title: 'Bottling',
      description: 'Record bottling details and final measurements',
      icon: <Icons.bottle sx={{ fontSize: 28 }} />,
      onSelect: onAddBottling,
    },
  ];

  const handleOptionSelect = (onSelect: () => void) => {
    onSelect();
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>Add to Batch Journal</DialogTitle>
      <DialogContent>
        <Stack>
          {logOptions.map((option) => (
            <ButtonBase
              key={option.type}
              onClick={() => handleOptionSelect(option.onSelect)}
              sx={{
                py: 1.2,
                textAlign: 'left',
                justifyContent: 'flex-start',
                borderBottom: 1,
                borderColor: 'divider',
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box
                  component="span"
                  sx={{
                    color: 'text.secondary',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {option.icon}
                </Box>
                <Box component="span">
                  <Typography component="span" display="block" variant="subtitle1" sx={{ mb: 0.5 }}>
                    {option.title}
                  </Typography>
                  <Typography component="span" variant="body2" color="text.secondary">
                    {option.description}
                  </Typography>
                </Box>
              </Box>
            </ButtonBase>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          onClick={onClose}
          sx={{
            color: 'primary.main',
            textTransform: 'none',
          }}
        >
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  );
}
