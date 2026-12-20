import { Table, TableHead, TableBody, TableCell, TableRow, TableContainer } from '@mui/material';
import { insightsApi } from '../../../api/insights';
import { Section, Empty } from './Section';
export function IngredientAnalysisSection() {
  return (
    <Section
      title="Favorite ingredients"
      name="ingredient-usage"
      load={insightsApi.getIngredientUsage}
    >
      {({ topIngredients }) =>
        topIngredients.length ? (
          <TableContainer>
            <Table size="small" aria-label="Favorite ingredients">
              <TableHead>
                <TableRow>
                  <TableCell>Ingredient</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Average</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {topIngredients.slice(0, 5).map((item) => (
                  <TableRow key={item.name + item.unit}>
                    <TableCell sx={{ overflowWrap: 'anywhere' }}>{item.name}</TableCell>
                    <TableCell align="right">
                      {item.totalAmount} {item.unit}
                    </TableCell>
                    <TableCell align="right">
                      {item.averageAmount} {item.unit}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Empty>Add ingredients to a batch to see them here.</Empty>
        )
      }
    </Section>
  );
}
