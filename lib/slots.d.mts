export function slotStarts(opening: number, closing: number, length: number): number[];
export function formatHour(h: number): string;
export function slotLabel(start: number, length: number): string;
export function nowInIndia(now?: Date): { date: string; hour: number };
export function addDays(date: string, n: number): string;
export function isValidDate(s: unknown): s is string;
export function isBookable(date: string, start: number, now?: Date, daysAhead?: number): boolean;
export function normalizePhone(input: unknown): string | null;
