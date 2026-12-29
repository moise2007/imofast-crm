import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
export interface DomainCommand {
  id: string;
  method: string;
  path: string;
  body?: unknown;
  userId: string;
  timestamp: string;
  ids: string[];
  bases: { key: string; before: unknown }[];
}
export interface Operation {
  timestamp: string;
  ids: string[];
  supplied?: string[];
  cursor: number;
  command?: DomainCommand;
  changed: Map<string, { before: unknown; after: unknown }>;
}
const context = new AsyncLocalStorage<Operation>();
export const currentOperation = () => context.getStore();
export function operationId(): string {
  const op = context.getStore();
  if (!op) return randomUUID();
  const id = op.supplied ? op.supplied[op.cursor++] : randomUUID();
  if (!id)
    throw new Error('La commande doit être réconciliée avant synchronisation');
  op.ids.push(id);
  return id;
}
export function operationTime(): string {
  return context.getStore()?.timestamp ?? new Date().toISOString();
}
export async function runOperation<T>(
  command: DomainCommand,
  action: () => Promise<T>,
  replay = false,
): Promise<T> {
  return context.run(
    {
      timestamp: command.timestamp,
      ids: [],
      supplied: replay ? command.ids : undefined,
      cursor: 0,
      command: replay ? undefined : command,
      changed: new Map(),
    },
    action,
  );
}
export function stable(value: unknown): string {
  if (value === undefined) return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  return `{${Object.entries(value)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, v]) => `${JSON.stringify(key)}:${stable(v)}`)
    .join(',')}}`;
}
export function observeWrite(
  filename: string,
  before: unknown,
  after: unknown,
): void {
  const op = context.getStore();
  if (!op) return;
  const rows = (v: unknown) =>
    Array.isArray(v) && v.every((r) => r && typeof r === 'object' && 'id' in r)
      ? new Map(v.map((r) => [String((r as { id: string }).id), r]))
      : new Map([['value', v]]);
  const a = rows(before),
    b = rows(after);
  for (const id of new Set([...a.keys(), ...b.keys()])) {
    const old = a.get(id) ?? null,
      next = b.get(id) ?? null;
    if (stable(old) === stable(next)) continue;
    const key = `${filename}:${id}`;
    const first = op.changed.get(key);
    op.changed.set(key, { before: first ? first.before : old, after: next });
  }
}
