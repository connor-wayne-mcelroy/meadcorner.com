import { randomBytes } from 'crypto';

/**
 * Generates a cryptographically secure random token for QR labels
 * @param length - Length of the token (default: 32 characters)
 * @returns A secure random token string
 */
export function generateSecureToken(length: number = 32): string {
  // Generate random bytes and convert to hex
  const bytes = randomBytes(Math.ceil(length / 2));
  return bytes.toString('hex').substring(0, length);
}

/**
 * Generates multiple unique secure tokens
 * @param count - Number of tokens to generate
 * @param length - Length of each token (default: 32 characters)
 * @returns Array of unique secure tokens
 */
export function generateMultipleTokens(count: number, length: number = 32): string[] {
  const tokens = new Set<string>();
  
  // Generate tokens until we have the requested count
  while (tokens.size < count) {
    tokens.add(generateSecureToken(length));
  }
  
  return Array.from(tokens);
}

/**
 * Validates if a token has the correct format
 * @param token - Token to validate
 * @param length - Expected length (default: 32 characters)
 * @returns True if token is valid
 */
export function isValidToken(token: string, length: number = 32): boolean {
  // Check length and ensure it's a valid hex string
  if (token.length !== length) return false;
  return /^[a-f0-9]+$/i.test(token);
} 