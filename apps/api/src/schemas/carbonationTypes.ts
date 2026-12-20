import { z } from 'zod';

const baseCarbonationTypeSchema = z.object({
    name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
    description: z.string().max(10000, 'Description must be less than 10,000 characters').nullable().optional(),
});

export const carbonationTypeSchema = baseCarbonationTypeSchema.extend({
    id: z.number(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
});

export const createCarbonationTypeSchema = baseCarbonationTypeSchema;

export const updateCarbonationTypeSchema = baseCarbonationTypeSchema.partial();

export const carbonationTypeListSchema = z.array(carbonationTypeSchema);

export type CarbonationType = z.infer<typeof carbonationTypeSchema>;
export type CreateCarbonationType = z.infer<typeof createCarbonationTypeSchema>;
export type UpdateCarbonationType = z.infer<typeof updateCarbonationTypeSchema>;
export type CarbonationTypeList = z.infer<typeof carbonationTypeListSchema>;
