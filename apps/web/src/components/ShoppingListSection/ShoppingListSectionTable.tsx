import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
  Box,
} from '@mui/material';
import { Edit as EditIcon } from '@mui/icons-material';
import { getCategoryIcon } from '../../utils/categoryIcons';
import type { BatchIngredient } from '../../api/batchIngredients';

interface ShoppingListSectionTableProps {
  ingredients: BatchIngredient[];
  onEdit?: (ingredient: BatchIngredient) => void;
  isEditing?: boolean;
}

export function ShoppingListSectionTable({
  ingredients,
  onEdit,
  isEditing = false,
}: ShoppingListSectionTableProps) {
  const showActions = onEdit !== undefined;
  const hasNotes = ingredients.some(ingredient => ingredient.notes && ingredient.notes.trim() !== '');

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{
        '& .MuiTableCell-root': {
          px: 2,
          py: 1.5,
        },
        '& .MuiTableCell-head': {
          fontWeight: 600,
          bgcolor: 'grey.50'
        }
      }}
    >
      <Table size="small" aria-label="ingredients table">
        <TableHead>
          <TableRow>
            <TableCell>Ingredient</TableCell>
            <TableCell align="right" width={100}>Amount</TableCell>
            <TableCell width={120}>Unit</TableCell>
            {hasNotes && <TableCell>Notes</TableCell>}
            {showActions && (
              <TableCell align="right" width={60}></TableCell>
            )}
          </TableRow>
        </TableHead>
        <TableBody>
          {ingredients.map((ingredient) => {
            const IconComponent = getCategoryIcon(ingredient.categoryName ?? 'other');
            
            return (
              <TableRow key={ingredient.id} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <IconComponent fontSize="small" color="action" />
                    {ingredient.ingredientName}
                  </Box>
                </TableCell>
                <TableCell align="right">{ingredient.amount}</TableCell>
                <TableCell>{ingredient.unitName}</TableCell>
                {hasNotes && <TableCell>{ingredient.notes || ''}</TableCell>}
              {showActions && (
                <TableCell align="right">
                  <Tooltip title="Edit ingredient">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => onEdit?.(ingredient)}
                      disabled={isEditing}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              )}
            </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

