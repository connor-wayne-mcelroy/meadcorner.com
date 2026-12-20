import { SUPPORT_EMAIL } from '@meadcorner/brewing/support';

// The independent web build has its own accounts, support and public URLs.
export const independent = (import.meta.env.PROD && import.meta.env.VITE_OFFICIAL !== '1') || import.meta.env.VITE_INDEPENDENT === '1';
export const supportEmail = independent ? (import.meta.env.VITE_SUPPORT_EMAIL || SUPPORT_EMAIL) : SUPPORT_EMAIL;
