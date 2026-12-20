import { Typography, Box } from '@mui/material';

interface RecipeInstructionsSectionProps {
    recipeInstructions?: string;
    emptyStateMessage: string;
}

export function RecipeInstructionsSection({ recipeInstructions, emptyStateMessage }: RecipeInstructionsSectionProps) {
    const hasInstructions = recipeInstructions && recipeInstructions.trim().length > 0;

    return (
        <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                Instructions
            </Typography>
            {hasInstructions ? (
                <Typography variant="body1" sx={{ whiteSpace: 'pre-line' }}>
                    {recipeInstructions}
                </Typography>
            ) : (
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    {emptyStateMessage}
                </Typography>
            )}
        </Box>
    );
}

