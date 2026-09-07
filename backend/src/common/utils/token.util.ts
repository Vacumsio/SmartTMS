import { randomBytes } from 'node:crypto';

export function generatePlaintextToken(prefix: string): string {
  return `${prefix}_${randomBytes(24).toString('base64url')}`;
}
