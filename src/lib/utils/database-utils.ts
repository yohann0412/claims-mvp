import { randomBytes } from 'crypto';

export function generateId(): string {
  return randomBytes(16).toString('hex');
}

export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function parseJsonField(value: string | null): any {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function stringifyJsonField(value: any): string {
  return JSON.stringify(value || []);
}
