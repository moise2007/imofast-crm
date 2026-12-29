import {
  Injectable,
  type OnModuleInit,
  type OnModuleDestroy,
} from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { FirebaseStore } from './firebase.store.js';
import { observeWrite } from '../../shared/domain/operation.js';
export interface StorageOptions<T> {
  filename: string;
  defaultData: T;
  validate?: (data: unknown) => data is T;
  migrate?: (data: unknown) => T;
}
interface Transaction {
  writes: Map<string, string>;
  active: boolean;
}

/** Server persistence is exclusively Firestore. Desktop owns its separate SQLite adapter. */
@Injectable()
export class StorageService implements OnModuleInit, OnModuleDestroy {
  private firebase?: FirebaseStore;
  private readonly context = new AsyncLocalStorage<Transaction>();
  async onModuleInit(): Promise<void> {
    if (
      process.env.STORAGE_DRIVER &&
      process.env.STORAGE_DRIVER !== 'firestore'
    )
      throw new Error(
        'Le backend serveur utilise exclusivement Firestore. SQLite appartient au desktop.',
      );
    this.firebase = new FirebaseStore();
    try {
      await this.firebase.checkConnection();
    } catch {
      await this.firebase.close().catch(() => {});
      throw new Error(
        'Connexion Firebase impossible. Vérifiez la configuration serveur.',
      );
    }
  }
  async onModuleDestroy(): Promise<void> {
    await this.firebase?.close();
    this.firebase = undefined;
  }
  transaction<T>(action: () => Promise<T>): Promise<T> {
    if (this.context.getStore()?.active) return action();
    if (!this.firebase) throw new Error('Stockage Firebase non initialisé');
    return this.firebase.run(() =>
      this.context.run({ writes: new Map(), active: true }, async () => {
        const ctx = this.context.getStore()!;
        try {
          const result = await action();
          await this.firebase!.commit(ctx.writes);
          return result;
        } finally {
          ctx.active = false;
        }
      }),
    );
  }
  private name(filename: string): void {
    if (
      !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename) ||
      filename.includes('..')
    )
      throw new Error('Nom de document invalide');
  }
  async readExisting(filename: string): Promise<unknown | null> {
    return this.transaction(async () => {
      this.name(filename);
      const content =
        this.context.getStore()!.writes.get(filename) ??
        (await this.firebase!.read(filename));
      return content === null ? null : JSON.parse(content);
    });
  }
  async read<T>(options: StorageOptions<T>): Promise<T> {
    return this.transaction(async () => {
      const value = await this.readExisting(options.filename);
      if (value === null) return structuredClone(options.defaultData);
      const result = options.migrate ? options.migrate(value) : value;
      if (options.validate && !options.validate(result))
        throw new Error(`Structure invalide : ${options.filename}`);
      return result as T;
    });
  }
  async write<T>(options: StorageOptions<T>, data: T): Promise<void> {
    return this.transaction(async () => {
      this.name(options.filename);
      const content = JSON.stringify(data);
      if (content === undefined) throw new Error('Données non sérialisables');
      const parsed: unknown = JSON.parse(content);
      if (options.validate && !options.validate(parsed))
        throw new Error(`Structure invalide : ${options.filename}`);
      observeWrite(
        options.filename,
        await this.readExisting(options.filename),
        parsed,
      );
      this.context.getStore()!.writes.set(options.filename, content);
    });
  }
  async writeArchive(filename: string, data: unknown): Promise<void> {
    await this.transaction(async () => {
      await this.write(
        { filename: `archive-${filename}`, defaultData: null as unknown },
        data,
      );
      const opts = {
        filename: 'archive-index.json',
        defaultData: [] as string[],
      };
      const names = await this.read(opts);
      if (!names.includes(filename))
        await this.write(opts, [...names, filename]);
    });
  }
  async readArchive(filename: string): Promise<unknown> {
    const data = await this.readExisting(`archive-${filename}`);
    if (data === null) throw new Error('Archive introuvable');
    return data;
  }
  async deleteBackup(filename: string): Promise<void> {
    await this.transaction(async () => {
      await this.write(
        { filename: `archive-${filename}`, defaultData: null },
        null,
      );
      const opts = {
        filename: 'archive-index.json',
        defaultData: [] as string[],
      };
      await this.write(
        opts,
        (await this.read(opts)).filter((n) => n !== filename),
      );
    });
  }
  async backup(filename: string): Promise<string> {
    const id = `${filename}.${Date.now()}.backup`;
    await this.writeArchive(id, await this.readExisting(filename));
    return id;
  }
  async listBackups(filename: string): Promise<string[]> {
    return (
      await this.read({
        filename: 'archive-index.json',
        defaultData: [] as string[],
      })
    ).filter((n) => n.startsWith(`${filename}.`));
  }
  async restoreBackup(filename: string, backupName: string): Promise<void> {
    await this.write(
      { filename, defaultData: null as unknown },
      await this.readArchive(backupName),
    );
  }
  getDataDir(): string {
    throw new Error('Le serveur ne possède pas de répertoire de données local');
  }
  getBackupDir(): string {
    throw new Error('Les sauvegardes serveur sont dans Firebase');
  }
  async checkHealth(): Promise<{
    driver: 'sqlite' | 'firestore' | 'json';
    status: 'ok';
  }> {
    await this.firebase!.checkConnection();
    return { driver: 'firestore', status: 'ok' };
  }
}
