import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Box,
  Typography,
} from '@mui/material';
import { Edit as EditIcon, Verified as VerifiedIcon } from '@mui/icons-material';
import { getCategoryIcon } from '../../utils/categoryIcons';
import type { Ingredient } from '../../api/ingredients';
import type { IngredientCategory } from '../../api/ingredientCategories';

interface IngredientTableProps {
  ingredients: Ingredient[];
  categories?: IngredientCategory[];
  onEdit: (ingredient: Ingredient) => void;
}

export function IngredientTable({ ingredients, categories, onEdit }: IngredientTableProps) {
  return (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Description</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {ingredients.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">
                  No ingredients found. Add your first ingredient to get started.
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            ingredients.map((ingredient) => {
              const isCanonical = !ingredient.userId;
              const category = categories?.find((c) => c.id === ingredient.categoryId);
              const IconComponent = getCategoryIcon(category?.name ?? 'other');

              return (
                <TableRow key={ingredient.id}>
                  <TableCell>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        flexWrap: 'wrap',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      <IconComponent fontSize="small" color="action" />
                      <Typography>{ingredient.name}</Typography>
                      {isCanonical && (
                        <Chip
                          icon={<VerifiedIcon />}
                          label="Canonical"
                          size="small"
                          color="primary"
                          variant="outlined"
                        />
                      )}
                    </Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ display: { sm: 'none' }, overflowWrap: 'anywhere' }}
                    >
                      {ingredient.description}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                    {ingredient.description}
                  </TableCell>
                  <TableCell align="right">
                    {!isCanonical && (
                      <IconButton
                        aria-label={'Edit ' + ingredient.name}
                        size="small"
                        onClick={() => onEdit(ingredient)}
                        color="primary"
                      >
                        <EditIcon />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
