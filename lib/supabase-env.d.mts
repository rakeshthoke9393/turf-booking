export function cleanSupabaseUrl(input: unknown): string;
export function cleanSupabaseKey(input: unknown): string;
export function keyKind(key: string): "secret" | "public" | "unknown";
export function explainDbError(error: unknown): string;
