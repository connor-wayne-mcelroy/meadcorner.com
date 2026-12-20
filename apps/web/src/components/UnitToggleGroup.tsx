import { Box, ButtonBase, Typography, type SxProps, type Theme } from '@mui/material';

interface Option<T> {
  value: T;
  label: string;
}

interface UnitToggleGroupProps<T> {
  /** Accessible name for the group, e.g. "Honey weight unit". */
  label: string;
  options: Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  sx?: SxProps<Theme>;
}

// A row of small toggle buttons for picking a unit. Real buttons, so they work
// from the keyboard and announce their state through aria-pressed.
export function UnitToggleGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
  sx,
}: UnitToggleGroupProps<T>) {
  return (
    <Box role="group" aria-label={label} sx={{ mt: 1, display: 'flex', gap: 1, ...sx }}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <ButtonBase
            key={option.value}
            aria-pressed={isSelected}
            onClick={() => onChange(option.value)}
            sx={{
              p: 1,
              px: 2,
              borderRadius: 1,
              border: 1,
              borderColor: isSelected ? 'primary.main' : 'divider',
              backgroundColor: isSelected ? 'primary.main' : 'background.paper',
              color: isSelected ? 'primary.contrastText' : 'text.primary',
              minHeight: 38,
              '&:hover': {
                backgroundColor: isSelected ? 'primary.main' : 'action.hover',
              },
              '&.Mui-focusVisible': {
                outline: '2px solid',
                outlineColor: 'text.primary',
                outlineOffset: 2,
              },
            }}
          >
            <Typography variant="body2" fontWeight={isSelected ? 'bold' : 'normal'}>
              {option.label}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
