import { api } from './client';

export interface IngredientStats {
  ingredientId: number;
  name: string;
  categoryId: number;
  totalAmount: number;
  unit: string;
  batchCount: number;
  firstUsed: string;
  lastUsed: string;
}

export interface AverageStartingGravity {
  average: number;
  count: number;
}

export const statsApi = {
  getIngredientStats: async (params?: {
    year?: string;
    type?: string;
    ingredientId?: string;
  }): Promise<IngredientStats[]> => {
    const response = await api.get<IngredientStats[]>('/stats/ingredients', { params });
    return response.data;
  },

  getAverageStartingGravity: async (): Promise<AverageStartingGravity> => {
    const response = await api.get<AverageStartingGravity>('/stats/average-starting-gravity');
    return response.data;
  }
};
