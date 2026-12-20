import { z } from 'zod';

export const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(20)
  .regex(/^[a-z0-9_]+$/, 'Username may only contain lowercase letters, numbers, and underscores');

// Names that could pass for the app or its staff. Checked when a username is set,
// not on lookups, so anyone already holding one keeps their profile URL.
const RESERVED_USERNAMES = new Set([
  'admin', 'administrator', 'root', 'system', 'staff', 'team', 'official', 'support', 'help',
  'security', 'moderator', 'mod', 'noreply', 'no_reply', 'mead', 'meadcorner', 'mead_corner',
  'meadcornerapp', 'meadcorner_support', 'meadcorner_team',
]);

// Look-alikes too: the brand anywhere in the name ("mead_corner_help"), and staff words
// as a whole underscore-separated part, optionally with digits ("support_team",
// "admin1"), so ordinary words that contain them ("badminton", "unofficial") stay free.
const STAFF_WORDS = new Set(['admin', 'administrator', 'support', 'staff', 'moderator', 'official']);

export function isReservedUsername(username: string): boolean {
  const name = username.trim().toLowerCase();
  if (RESERVED_USERNAMES.has(name)) return true;
  if (name.replace(/_/g, '').includes('meadcorner')) return true;
  return name.split('_').some((part) => STAFF_WORDS.has(part.replace(/\d+$/, '')));
}

export const displayNameSchema = z.string().trim().min(1).max(50);

export const bioSchema = z.string().max(280);

// Avatar URLs must point at the project's Firebase Storage bucket. This blocks
// arbitrary external URLs and keeps avatar serving in our control.
export const avatarUrlSchema = z
  .string()
  .url()
  .max(1000)
  .refine((u) => u.startsWith('https://firebasestorage.googleapis.com/'), {
    message: 'avatarUrl must be a Firebase Storage URL',
  });

export const usernameAvailabilityQuerySchema = z.object({
  username: usernameSchema,
});

export const usernameParamSchema = z.object({
  username: usernameSchema,
});
