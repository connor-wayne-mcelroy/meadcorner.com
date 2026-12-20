import { z } from 'zod';
import {
  displayNameSchema,
  usernameSchema,
  avatarUrlSchema,
  bioSchema,
} from './profile.js';

export const updateMeSchema = z.object({
    preferredVolumeUnitId: z.number().int().positive().optional(),
    emailLikesEnabled: z.boolean().optional(),
    emailCommentsEnabled: z.boolean().optional(),
    displayName: displayNameSchema.nullish(),
    username: usernameSchema.nullish(),
    avatarUrl: avatarUrlSchema.nullish(),
    bio: bioSchema.nullish(),
    isProfilePublic: z.boolean().optional(),
});
