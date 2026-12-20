import { api } from './client';
import { ensureOk, insightsClient } from './honoClient';

export interface OverviewStats {
    totalGallonsBrewed: number;
    totalBatches: number;
    avgBatchSize: number;
    totalBottles: number;
    avgRating: number;
    percentPublicBatches: number | null;
    activeFermentations: number;
    completedFermentations: number;
    totalPublicImports?: number;
    totalPublicViews?: number;
}

export interface SGReading {
    date: string;
    sg: number;
}

export interface FermentationTrend {
    batchId: number;
    name: string;
    startDate: string;
    sgReadings: SGReading[];
    finalSG?: number;
    estABV?: number;
}

export interface IngredientUsage {
    name: string;
    totalAmount: number;
    averageAmount: number;
    unit: string;
}

export interface CategoryUsage {
    category: string;
    totalAmount: number;
}

export interface NutrientTimelineEntry {
    date: string;
    count: number;
}

export interface NutrientUsage {
    name: string;
    count: number;
}

export interface TastingNote {
    date: string;
    batchName: string;
    rating: number;
    notes: string;
}

export interface TastingFeedback {
    avgRating: number;
    ratingsOverTime: { month: string; avgRating: number }[];
    recentNotes: TastingNote[];
}

export interface PhotoActivity {
    totalPhotos: number;
    uploadsOverTime: { month: string; count: number }[];
    topBatchesByPhotos: { name: string; count: number }[];
}

export const insightsApi = {
    getOverview: async (): Promise<OverviewStats> => {
        const res = await insightsClient.overview.$get();
        await ensureOk(res, `Failed to fetch overview: ${res.status}`);
        return res.json();
    },

    getFermentationTrends: async (): Promise<FermentationTrend[]> => {
        const res = await insightsClient['fermentation-trends'].$get();
        await ensureOk(res, `Failed to fetch fermentation trends: ${res.status}`);
        return res.json();
    },

    getIngredientUsage: async (): Promise<{ topIngredients: IngredientUsage[] }> => {
        const res = await insightsClient['ingredient-usage'].$get();
        await ensureOk(res, `Failed to fetch ingredient usage: ${res.status}`);
        return res.json();
    },

    // No server route for nutrient-patterns — kept on axios so callers continue
    // to see the same 404 they already see. Dead code pending product decision.
    getNutrientPatterns: async (): Promise<{
        timeline: NutrientTimelineEntry[];
        mostUsedNutrients: NutrientUsage[];
    }> => {
        const response = await api.get<{
            timeline: NutrientTimelineEntry[];
            mostUsedNutrients: NutrientUsage[];
        }>('/insights/nutrient-patterns');
        return response.data;
    },

    getTastingFeedback: async (): Promise<TastingFeedback> => {
        const res = await insightsClient['tasting-feedback'].$get();
        await ensureOk(res, `Failed to fetch tasting feedback: ${res.status}`);
        return res.json();
    },

    getPhotoActivity: async (): Promise<PhotoActivity> => {
        const res = await insightsClient['photo-activity'].$get();
        await ensureOk(res, `Failed to fetch photo activity: ${res.status}`);
        return res.json();
    },
};
