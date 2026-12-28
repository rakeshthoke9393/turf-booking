export const MIN_PASSWORD: number;
export function hashPassword(password: string): Promise<string>;
export function checkPassword(password: string, stored: string): Promise<boolean>;
export function safeNext(v: unknown, fallback?: string): string;
