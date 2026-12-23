import crypto from 'crypto';

/**
 * Generate a URL-safe token (22 chars, ~128 bits of entropy).
 */
export function generateToken(): string {
  return crypto.randomBytes(16).toString('base64url');
}
