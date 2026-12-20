import { z } from "zod";

export const likeResponseSchema = z.object({
    likeCount: z.number().int().nonnegative(),
    viewerHasLiked: z.boolean(),
});

export const updateNotificationPreferencesSchema = z.object({
    emailLikesEnabled: z.boolean(),
});

export type LikeResponse = z.infer<typeof likeResponseSchema>;
export type UpdateNotificationPreferences = z.infer<typeof updateNotificationPreferencesSchema>;
