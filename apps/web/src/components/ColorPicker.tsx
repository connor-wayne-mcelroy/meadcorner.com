import { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Grid,
  IconButton,
} from '@mui/material';
import { Check as CheckIcon } from '@mui/icons-material';

// Mead color palette - same as React Native version
export const meadColors = [
  '#FFFFFF', // White (default/no color)
  '#F4A300', // Amber (classic mead/honey vibe)
  '#8E3B76', // Deep Plum (fruit meads, berries)
  '#6BA368', // Sage Green (herbals, botanicals)
  '#C94A3A', // Cider Red (apple/cyser tones)
  '#FFD54F', // Golden Yellow (bright & cheerful)
  '#3AAFA9', // Teal (for experimental/clean category)
  '#9E9E9E', // Soft Gray (neutral/base batches)
  '#424242', // Charcoal (for dark/roast meads)
  '#3C6EAF', // Blueberry Blue (berry‑inspired)
  '#F79D65', // Apricot (stone fruits, summery)
];

interface ColorPickerProps {
  value: string | undefined;
  onChange: (color: string) => void;
  disabled?: boolean;
}

export function ColorPicker({ value, onChange, disabled }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const currentColor = value || '#FFFFFF';

  const getColorName = (color: string): string => {
    switch (color) {
      case '#FFFFFF': return 'None';
      case '#F4A300': return 'Amber';
      case '#8E3B76': return 'Deep Plum';
      case '#6BA368': return 'Sage Green';
      case '#C94A3A': return 'Cider Red';
      case '#FFD54F': return 'Golden Yellow';
      case '#3AAFA9': return 'Teal';
      case '#9E9E9E': return 'Soft Gray';
      case '#424242': return 'Charcoal';
      case '#3C6EAF': return 'Blueberry Blue';
      case '#F79D65': return 'Apricot';
      default: return 'Unknown';
    }
  };

  const handleColorSelect = (color: string) => {
    onChange(color);
    setOpen(false);
  };

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Tag with a color
      </Typography>
      
      <Button
        variant="outlined"
        onClick={() => setOpen(true)}
        disabled={disabled}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          justifyContent: 'flex-start',
          textTransform: 'none',
          borderColor: '#e0e0e0',
          backgroundColor: '#f0f0f0',
          '&:hover': {
            backgroundColor: '#e0e0e0',
            borderColor: '#ccc',
          },
        }}
      >
        <Box
          sx={{
            width: 20,
            height: 20,
            borderRadius: '50%',
            backgroundColor: currentColor,
            border: currentColor === '#FFFFFF' ? '2px solid #ccc' : '1px solid #ccc',
          }}
        />
        <Typography variant="body2" color="text.secondary">
          {getColorName(currentColor)}
        </Typography>
      </Button>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Choose Color</DialogTitle>
        <DialogContent>
          <Grid container spacing={1} sx={{ mt: 1 }}>
            {meadColors.map((color) => (
              <Grid size="auto" key={color}>
                <IconButton
                  onClick={() => handleColorSelect(color)}
                  sx={{
                    width: 48,
                    height: 48,
                    backgroundColor: color,
                    border: color === '#FFFFFF' ? '2px solid #ccc' : '1px solid #ccc',
                    '&:hover': {
                      backgroundColor: color,
                      opacity: 0.8,
                    },
                    ...(currentColor === color && {
                      border: '2px solid #1976d2',
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: 16,
                        height: 16,
                        backgroundColor: '#1976d2',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                    }),
                  }}
                >
                  {currentColor === color && (
                    <CheckIcon sx={{ color: '#fff', fontSize: 20 }} />
                  )}
                </IconButton>
              </Grid>
            ))}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 