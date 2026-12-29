import type { WeekDates } from "../types/objectives.types";

export function getMonday(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);

  const day = result.getDay();
  const difference = day === 0 ? -6 : 1 - day;

  result.setDate(result.getDate() + difference);

  return result;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);

  return result;
}

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(new Date(`${date}T12:00:00`));
}

export function formatWeekRange(
  startDate: string,
  endDate: string,
): string {
  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}

export function getWeekDates(offset: number): WeekDates {
  const currentMonday = getMonday(new Date());

  const start = addDays(currentMonday, offset * 7);
  const end = addDays(start, 6);

  return {
    startDate: toISODate(start),
    endDate: toISODate(end),
  };
}

export function getWeekLabel(offset: number): string {
  if (offset === 0) return "Cette semaine";
  if (offset === 1) return "Semaine prochaine";
  if (offset === -1) return "Semaine dernière";

  return offset > 0
    ? `Dans ${offset} semaines`
    : `Il y a ${Math.abs(offset)} semaines`;
}

export function clampPercentage(value: number): number {
  if (!Number.isFinite(value)) return 0;

  return Math.min(100, Math.max(0, value));
}

export function getProgressPercentage(
  progress: number,
  target: number,
): number {
  if (target <= 0) return 0;

  return clampPercentage(Math.round((progress / target) * 100));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("fr-FR").format(value);
}