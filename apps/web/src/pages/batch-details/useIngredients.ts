import { useQuery } from '@tanstack/react-query';
import { getIngredients } from '../../api/ingredients';

export function useIngredients() {
    return useQuery({
        queryKey: ['ingredients'],
        queryFn: getIngredients,
    });
} 