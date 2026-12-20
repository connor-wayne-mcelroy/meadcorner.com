import { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Checkbox,
  FormControlLabel,
  LinearProgress,
  useTheme,
  IconButton,
} from '@mui/material';
import { Close as CloseIcon, Info as InfoIcon } from '@mui/icons-material';

interface PublishRecipeModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
}

export function PublishRecipeModal({
  open,
  onClose,
  onConfirm,
  isSubmitting = false,
}: PublishRecipeModalProps) {
  const theme = useTheme();
  const [canPublish, setCanPublish] = useState(false);
  const [timerComplete, setTimerComplete] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const [checklist, setChecklist] = useState({
    nameAndDescription: false,
    clearStepsAndIngredients: false,
    ingredientAmountsInSection: false,
    hasPhoto: false,
    photosMineAndAppropriate: false,
    ownCreation: false,
    noProfanity: false,
    happyToShare: false,
    keepCommentsKind: false,
  });

  const allChecked = Object.values(checklist).every(Boolean);

  useEffect(() => {
    if (!open) {
      setCanPublish(false);
      setTimerComplete(false);
      setProgress(0);
      setChecklist({
        nameAndDescription: false,
        clearStepsAndIngredients: false,
        ingredientAmountsInSection: false,
        hasPhoto: false,
        photosMineAndAppropriate: false,
        ownCreation: false,
        noProfanity: false,
        happyToShare: false,
        keepCommentsKind: false,
      });
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    setCanPublish(false);
    setTimerComplete(false);
    setProgress(0);

    // Animate progress from 0 to 100% over 5 seconds
    const startTime = Date.now();
    const duration = 5000;

    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / duration) * 100, 100);
      setProgress(newProgress);

      if (newProgress >= 100) {
        setTimerComplete(true);
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      }
    }, 16); // ~60fps

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [open]);

  // Update canPublish when timer is complete AND all items are checked
  useEffect(() => {
    if (timerComplete && allChecked) {
      setCanPublish(true);
    } else {
      setCanPublish(false);
    }
  }, [timerComplete, allChecked]);

  const handleChecklistChange = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          maxHeight: '90vh',
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" component="div">
          Publish Recipe
        </Typography>
        <IconButton onClick={onClose} disabled={isSubmitting} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ overflowY: 'auto' }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          By publishing your recipe to the community, you&apos;re sharing it with other mead makers.
          Please ensure your recipe follows our community guidelines.
        </Typography>

        {/* Best Practices Section */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <InfoIcon sx={{ color: theme.palette.primary.main, mr: 1 }} />
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 600, color: theme.palette.primary.main }}
            >
              Best Practices
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.nameAndDescription}
                  onChange={() => handleChecklistChange('nameAndDescription')}
                  color="primary"
                />
              }
              label="My recipe name and description capture its spirit or story"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.clearStepsAndIngredients}
                  onChange={() => handleChecklistChange('clearStepsAndIngredients')}
                  color="primary"
                />
              }
              label="Steps and ingredients are clear enough to follow"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.ingredientAmountsInSection}
                  onChange={() => handleChecklistChange('ingredientAmountsInSection')}
                  color="primary"
                />
              }
              label="Ingredient amounts are listed in the ingredients section (not directly in the instructions) so others can easily scale the batch"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.hasPhoto}
                  onChange={() => handleChecklistChange('hasPhoto')}
                  color="primary"
                />
              }
              label="I've added at least one photo to show it off"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.photosMineAndAppropriate}
                  onChange={() => handleChecklistChange('photosMineAndAppropriate')}
                  color="primary"
                />
              }
              label="Photos are mine and appropriate"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.ownCreation}
                  onChange={() => handleChecklistChange('ownCreation')}
                  color="primary"
                />
              }
              label="This recipe is my own creation"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.noProfanity}
                  onChange={() => handleChecklistChange('noProfanity')}
                  color="primary"
                />
              }
              label="No profanity or offensive content"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.happyToShare}
                  onChange={() => handleChecklistChange('happyToShare')}
                  color="primary"
                />
              }
              label="I'm happy for others to view and learn from it"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checklist.keepCommentsKind}
                  onChange={() => handleChecklistChange('keepCommentsKind')}
                  color="primary"
                />
              }
              label="I'll keep comments and interactions kind"
            />
          </Box>
        </Box>

        {/* What to Expect Section */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <InfoIcon sx={{ color: theme.palette.primary.main, mr: 1 }} />
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 600, color: theme.palette.primary.main }}
            >
              What to Expect
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, pl: 4 }}>
            <Typography variant="body2" color="text.secondary">
              • Your recipe and journal will be visible to all community members
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • Others can import your recipe to use as a starting point
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • You can unpublish your recipe at any time
            </Typography>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ flexDirection: 'column', p: 0 }}>
        <Box sx={{ width: '100%', position: 'relative' }}>
          {(!canPublish || !allChecked) && !isSubmitting && (
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '100%',
                opacity: 0.3,
              }}
            />
          )}
          <Button
            onClick={onConfirm}
            disabled={isSubmitting || !canPublish || !allChecked}
            variant="contained"
            fullWidth
            sx={{ position: 'relative', zIndex: 1 }}
          >
            {isSubmitting ? 'Publishing...' : 'Publish Recipe'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
}
