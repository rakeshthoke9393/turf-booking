export const RESET_HOURS: number;
export function makeResetToken(secret: string, id: string, passwordHash: string, now?: number): string;
export function readResetToken(token: unknown): { id: string; expires: number; signature: string } | null;
export function checkResetToken(secret: string, token: unknown, passwordHash: string, now?: number): boolean;
