import { Stack, Typography, Button } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';

interface IngredientHeaderProps {
  onAddIngredient: () => void;
}

export function IngredientHeader({ onAddIngredient }: IngredientHeaderProps) {
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      gap={1}
      flexWrap="wrap"
      mb={3}
    >
      <Typography variant="h4" component="h1">
        Ingredients
      </Typography>
      <Button variant="contained" startIcon={<AddIcon />} onClick={onAddIngredient}>
        Add ingredient
      </Button>
    </Stack>
  );
}
