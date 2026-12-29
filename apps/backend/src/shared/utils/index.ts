import { BadRequestException } from '@nestjs/common';
import { operationId, operationTime } from '../domain/operation.js';
import * as bcrypt from 'bcrypt';

export function generateId(): string {
  return operationId();
}

export function generateAccessCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function nowISO(): string {
  return operationTime();
}

export function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function formatTime(date: Date): string {
  return date.toTimeString().slice(0, 5);
}

export function addDays(date: string | Date, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function addWeeks(date: string | Date, weeks: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + weeks * 7);
  return d.toISOString().split('T')[0];
}

export function addMonths(date: string | Date, months: number): string {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
}

export function startOfWeek(date: string | Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

export function endOfWeek(date: string | Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? 0 : 7);
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

export function startOfMonth(date: string | Date): string {
  const d = new Date(date);
  d.setDate(1);
  return d.toISOString().split('T')[0];
}

export function endOfMonth(date: string | Date): string {
  const d = new Date(date);
  d.setMonth(d.getMonth() + 1);
  d.setDate(0);
  return d.toISOString().split('T')[0];
}

export function isWithinRange(date: string, from: string, to: string): boolean {
  return date >= from && date <= to;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function hashAccessCode(code: string): Promise<string> {
  return bcrypt.hash(code, 10);
}

export async function verifyAccessCode(
  code: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(code, hash);
}

export function sanitizeUser<
  T extends { passwordHash?: unknown; accessCodeHash?: unknown },
>(user: T): Omit<T, 'passwordHash' | 'accessCodeHash'> {
  const { passwordHash, accessCodeHash, ...sanitized } = user;
  return sanitized;
}

export function paginate<T>(
  items: T[],
  page: number,
  limit: number,
): {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
} {
  page = Number(page);
  limit = Number(limit);
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 1000
  )
    throw new BadRequestException('Pagination invalide');
  const total = items.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const end = start + limit;
  const data = items.slice(start, end);

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export function sortBy<T>(
  items: T[],
  sortBy: string,
  sortOrder: 'asc' | 'desc',
): T[] {
  return [...items].sort((a, b) => {
    const aVal = (a as Record<string, unknown>)[sortBy];
    const bVal = (b as Record<string, unknown>)[sortBy];

    if (aVal === bVal) return 0;
    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;

    const comparison = aVal < bVal ? -1 : 1;
    return sortOrder === 'asc' ? comparison : -comparison;
  });
}

export function filterBy<T>(items: T[], filters: Record<string, unknown>): T[] {
  return items.filter((item) => {
    return Object.entries(filters).every(([key, value]) => {
      if (value === undefined || value === null || value === '') return true;
      const itemValue = (item as Record<string, unknown>)[key];
      if (Array.isArray(value)) {
        return value.includes(itemValue);
      }
      if (typeof value === 'string') {
        return String(itemValue).toLowerCase().includes(value.toLowerCase());
      }
      return itemValue === value;
    });
  });
}

export function searchInFields<T>(
  items: T[],
  query: string,
  fields: string[],
): T[] {
  if (!query) return items;
  const lowerQuery = query.toLowerCase();
  return items.filter((item) =>
    fields.some((field) => {
      const value = (item as Record<string, unknown>)[field];
      return String(value).toLowerCase().includes(lowerQuery);
    }),
  );
}

export function calculatePercentage(current: number, target: number): number {
  if (target === 0) return 0;
  return Math.min(100, Math.round((current / target) * 100));
}

export function calculateCommissionAmount(
  price: number,
  percentage: number,
): number {
  return Math.round(price * (percentage / 100));
}

export function formatCurrency(
  amount: number,
  currency: string = 'MAD',
): string {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function omit<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[],
): Omit<T, K> {
  const result = { ...obj };
  keys.forEach((key) => delete result[key]);
  return result;
}

export function pick<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[],
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  keys.forEach((key) => {
    if (key in obj) result[key] = obj[key];
  });
  return result;
}
