import * as fs from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { DatabaseSync } from "node:sqlite";
import {
  DomainStorage,
  type DomainCommand,
  currentOperation,
  observeWrite,
} from "@imofast/domain";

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
interface Journal {
  version: 1;
  writes: { filename: string; content: string }[];
}

export class DesktopStorage extends DomainStorage {
  private localDataDir!: string;
  private localBackupDir!: string;
  private localQueue: Promise<unknown> = Promise.resolve();
  private localContext = new AsyncLocalStorage<Transaction>();
  private localBlocked = false;
  private localDatabase?: DatabaseSync;

  constructor(private readonly directory?: string) {
    super();
  }
  async onModuleInit(): Promise<void> {
    // Electron supplies userData; CLI defaults remain inside the backend storage directory.
    const directory = path.dirname(fileURLToPath(import.meta.url));
    this.localDataDir = path.resolve(
      this.directory ||
        process.env.DATA_DIRECTORY ||
        path.resolve(directory, "../../../storage/data"),
    );
    this.localBackupDir = path.resolve(
      (this.directory ? path.join(this.directory, "backups") : undefined) ||
        process.env.BACKUP_DIRECTORY ||
        path.resolve(directory, "../../../storage/backups"),
    );
    await fs.mkdir(this.localDataDir, { recursive: true, mode: 0o700 });
    await fs.mkdir(this.localBackupDir, { recursive: true, mode: 0o700 });
    await this.recoverJournal();
    if (
      this.directory ||
      (process.env.STORAGE_DRIVER ?? "sqlite") === "sqlite"
    ) {
      this.localDatabase = new DatabaseSync(
        path.join(this.localDataDir, "imofast.sqlite"),
      );
      this.localDatabase
        .exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
        CREATE TABLE IF NOT EXISTS documents (filename TEXT PRIMARY KEY, content TEXT NOT NULL CHECK(json_valid(content)));
        CREATE TABLE IF NOT EXISTS sync_outbox (id TEXT PRIMARY KEY, command TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', error TEXT);
        CREATE TABLE IF NOT EXISTS sync_abandoned (id TEXT PRIMARY KEY, command TEXT NOT NULL, error TEXT, abandoned_at TEXT NOT NULL);
        PRAGMA user_version=3;`);
      // Import once per document. Original files are retained and never overwrite SQLite.
      for (const filename of await fs.readdir(this.localDataDir)) {
        if (
          !filename.endsWith(".json") ||
          filename === "transaction-journal.json"
        )
          continue;
        if (
          this.localDatabase
            .prepare("SELECT 1 FROM documents WHERE filename=?")
            .get(filename)
        )
          continue;
        const content = await this.readFile(this.localDataDir, filename);
        if (content === null) continue;
        JSON.parse(content);
        this.localDatabase
          .prepare("INSERT INTO documents(filename, content) VALUES (?, ?)")
          .run(filename, content);
      }
      await fs.chmod(path.join(this.localDataDir, "imofast.sqlite"), 0o600);
    } else if (process.env.STORAGE_DRIVER !== "json") {
      throw new Error("Stockage local invalide");
    }
  }
  async onModuleDestroy(): Promise<void> {
    await this.localQueue;
    this.localDatabase?.close();
    this.localDatabase = undefined;
  }

  /** Serializes a complete read/modify/write operation, including nested service calls.
   * Writes are staged until success; a durable journal completes interrupted commits.
   * This local store supports one backend process, not multiple server replicas.
   */
  transaction<T>(action: () => Promise<T>): Promise<T> {
    const current = this.localContext.getStore();
    if (current?.active) return action();
    const result = this.localQueue.then(async () => {
      if (this.localBlocked)
        throw new Error(
          "Stockage indisponible : redémarrer pour terminer la récupération",
        );
      const execute = () => {
        const transaction: Transaction = { writes: new Map(), active: true };
        return this.localContext.run(transaction, async () => {
          try {
            const value = await action();
            await this.commit(transaction);
            return value;
          } finally {
            transaction.active = false;
          }
        });
      };
      return execute();
    });
    this.localQueue = result.catch(() => {});
    return result;
  }

  private location(directory: string, filename: string): string {
    if (
      !filename ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(filename) ||
      filename.includes("..")
    ) {
      throw new Error("Nom de fichier non autorisé");
    }
    return path.join(directory, filename);
  }
  private async readFile(
    directory: string,
    filename: string,
  ): Promise<string | null> {
    const target = this.location(directory, filename);
    try {
      const stat = await fs.lstat(target);
      if (!stat.isFile() || stat.isSymbolicLink())
        throw new Error("Fichier de stockage non régulier");
      return await fs.readFile(target, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
  private async primaryContent(filename: string): Promise<string | null> {
    this.location(this.localDataDir, filename);

    if (!this.localDatabase) return this.readFile(this.localDataDir, filename);
    const row = this.localDatabase
      .prepare("SELECT content FROM documents WHERE filename=?")
      .get(filename);
    return row ? String(row.content) : null;
  }
  private decode<T>(content: string, options: StorageOptions<T>): T {
    const parsed: unknown = JSON.parse(content);
    const data = options.migrate ? options.migrate(parsed) : parsed;
    if (options.validate && !options.validate(data))
      throw new Error(`Structure invalide : ${options.filename}`);
    return data as T;
  }
  async read<T>(options: StorageOptions<T>): Promise<T> {
    return this.transaction(async () => {
      const content =
        this.localContext.getStore()!.writes.get(options.filename) ??
        (await this.primaryContent(options.filename));
      if (content === null) return structuredClone(options.defaultData);
      try {
        return this.decode(content, options);
      } catch {
        if (this.localDatabase)
          throw new Error(
            `Structure invalide dans le stockage : ${options.filename}`,
          );
        // Never turn a damaged existing file into an empty, apparently healthy table.
        const previous = await this.readFile(
          this.localBackupDir,
          `${options.filename}.backup`,
        );
        if (previous === null)
          throw new Error(
            `Données corrompues sans sauvegarde valide : ${options.filename}`,
          );
        let recovered: T;
        try {
          recovered = this.decode(previous, options);
        } catch {
          throw new Error(
            `Données et sauvegarde corrompues : ${options.filename}`,
          );
        }
        await this.atomicWrite(
          this.localBackupDir,
          `${options.filename}.${randomUUID()}.corrupt`,
          content,
        );
        // Restore without overwriting the valid recovery copy with corrupt contents.
        await this.atomicWrite(
          this.localDataDir,
          options.filename,
          JSON.stringify(recovered, null, 2),
        );
        return recovered;
      }
    });
  }
  async write<T>(options: StorageOptions<T>, data: T): Promise<void> {
    return this.transaction(async () => {
      this.location(this.localDataDir, options.filename);
      const content = JSON.stringify(data, null, 2);
      if (content === undefined) throw new Error("Données non sérialisables");
      this.decode(content, options);
      observeWrite(
        options.filename,
        await this.readExisting(options.filename),
        JSON.parse(content),
      );
      this.localContext.getStore()!.writes.set(options.filename, content);
    });
  }
  private async atomicWrite(
    directory: string,
    filename: string,
    content: string,
  ): Promise<void> {
    const target = this.location(directory, filename);
    const temp = this.location(directory, `${filename}.${randomUUID()}.tmp`);
    const handle = await fs.open(temp, "wx", 0o600);
    try {
      await handle.writeFile(content, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    try {
      await fs.rename(temp, target);
    } finally {
      await fs.unlink(temp).catch((error) => {
        if (error.code !== "ENOENT") throw error;
      });
    }
  }
  private async commit(transaction: Transaction): Promise<void> {
    if (!transaction.writes.size) return;
    if (this.localDatabase) {
      const statement = this.localDatabase.prepare(
        "INSERT INTO documents(filename, content) VALUES (?, ?) ON CONFLICT(filename) DO UPDATE SET content=excluded.content",
      );
      this.localDatabase.exec("BEGIN IMMEDIATE");
      try {
        for (const [filename, content] of transaction.writes)
          statement.run(filename, content);
        const operation = currentOperation();
        if (operation?.command && operation.changed.size) {
          const command = {
            ...operation.command,
            ids: operation.ids,
            bases: [...operation.changed].map(([key, value]) => ({
              key,
              before: value.before,
            })),
          };
          this.localDatabase
            .prepare("INSERT INTO sync_outbox(id,command) VALUES (?,?)")
            .run(command.id, JSON.stringify(command));
        }
        this.localDatabase.exec("COMMIT");
      } catch (error) {
        this.localDatabase.exec("ROLLBACK");
        throw error;
      }
      return;
    }
    const journal: Journal = { version: 1, writes: [] };
    for (const [filename, content] of transaction.writes) {
      const previous = await this.readFile(this.localDataDir, filename);
      if (previous !== null) {
        // Refuse to overwrite existing corrupt JSON with a new valid-looking dataset.
        JSON.parse(previous);
        await this.atomicWrite(
          this.localBackupDir,
          `${filename}.backup`,
          previous,
        );
      }
      journal.writes.push({ filename, content });
    }
    await this.atomicWrite(
      this.localDataDir,
      "transaction-journal.json",
      JSON.stringify(journal),
    );
    try {
      for (const entry of journal.writes)
        await this.atomicWrite(
          this.localDataDir,
          entry.filename,
          entry.content,
        );
      await fs.unlink(
        this.location(this.localDataDir, "transaction-journal.json"),
      );
    } catch (error) {
      this.localBlocked = true; // Avoid serving a partially committed state until restart/recovery.
      throw error;
    }
  }
  private async recoverJournal(): Promise<void> {
    const content = await this.readFile(
      this.localDataDir,
      "transaction-journal.json",
    );
    if (content === null) return;
    const journal: unknown = JSON.parse(content);
    if (
      !journal ||
      typeof journal !== "object" ||
      !("version" in journal) ||
      journal.version !== 1 ||
      !("writes" in journal) ||
      !Array.isArray(journal.writes)
    ) {
      throw new Error("Journal de récupération invalide");
    }
    const entries: { filename: string; content: string }[] = [];
    for (const entry of journal.writes) {
      if (
        !entry ||
        typeof entry.filename !== "string" ||
        typeof entry.content !== "string" ||
        entry.filename === "transaction-journal.json"
      )
        throw new Error("Entrée de récupération invalide");
      this.location(this.localDataDir, entry.filename);
      JSON.parse(entry.content);
      entries.push(entry);
    }
    for (const entry of entries)
      await this.atomicWrite(this.localDataDir, entry.filename, entry.content);
    await fs.unlink(
      this.location(this.localDataDir, "transaction-journal.json"),
    );
    this.localBlocked = false;
  }

  async writeArchive(filename: string, data: unknown): Promise<void> {
    await this.atomicWrite(
      this.localBackupDir,
      filename,
      JSON.stringify(data, null, 2),
    );
  }
  async readArchive(filename: string): Promise<unknown> {
    const content = await this.readFile(this.localBackupDir, filename);
    if (content === null) throw new Error("Archive introuvable");
    return JSON.parse(content);
  }
  async readExisting(filename: string): Promise<unknown | null> {
    return this.transaction(async () => {
      const staged = this.localContext.getStore()!.writes.get(filename);
      const content = staged ?? (await this.primaryContent(filename));
      return content === null ? null : JSON.parse(content);
    });
  }
  async backup(filename: string): Promise<string> {
    return this.transaction(async () => {
      const content = await this.primaryContent(filename);
      if (content === null)
        throw new Error("Fichier à sauvegarder introuvable");
      JSON.parse(content);
      const name = `${filename}.${randomUUID()}.backup`;
      await this.atomicWrite(this.localBackupDir, name, content);
      return this.location(this.localBackupDir, name);
    });
  }
  async listBackups(filename: string): Promise<string[]> {
    this.location(this.localDataDir, filename);
    return (await fs.readdir(this.localBackupDir))
      .filter((f) => f.startsWith(`${filename}.`) && f.endsWith(".backup"))
      .sort()
      .reverse();
  }
  async restoreBackup(filename: string, backupName: string): Promise<void> {
    const data = await this.readArchive(backupName);
    await this.write({ filename, defaultData: null }, data);
  }
  async deleteBackup(backupName: string): Promise<void> {
    await fs.unlink(this.location(this.localBackupDir, backupName));
  }
  async checkHealth(): Promise<{
    driver: "sqlite" | "firestore" | "json";
    status: "ok";
  }> {
    if (this.localDatabase) {
      this.localDatabase.prepare("SELECT 1").get();
      return { driver: "sqlite", status: "ok" };
    }
    await fs.access(this.localDataDir);
    return { driver: "json", status: "ok" };
  }

  outbox(): {
    id: string;
    command: DomainCommand;
    status: string;
    error: string | null;
  }[] {
    if (!this.localDatabase) return [];
    return this.localDatabase
      .prepare("SELECT id,command,status,error FROM sync_outbox ORDER BY rowid")
      .all()
      .map((row) => ({
        id: String(row.id),
        command: JSON.parse(String(row.command)) as DomainCommand,
        status: String(row.status),
        error: row.error === null ? null : String(row.error),
      }));
  }
  async discardConflict(id: string): Promise<void> {
    return this.transaction(async () => {
      if (!this.localDatabase) throw new Error("SQLite indisponible");
      const row = this.localDatabase
        .prepare(
          "SELECT command,error FROM sync_outbox WHERE id=? AND status='conflict'",
        )
        .get(id);
      if (!row) throw new Error("Conflit introuvable");
      this.localDatabase.exec("BEGIN IMMEDIATE");
      try {
        this.localDatabase
          .prepare(
            "INSERT INTO sync_abandoned(id,command,error,abandoned_at) VALUES(?,?,?,?)",
          )
          .run(
            id,
            String(row.command),
            row.error === null ? null : String(row.error),
            new Date().toISOString(),
          );
        this.localDatabase
          .prepare("DELETE FROM sync_outbox WHERE id=?")
          .run(id);
        this.localDatabase.exec("COMMIT");
      } catch (error) {
        this.localDatabase.exec("ROLLBACK");
        throw error;
      }
    });
  }
  acknowledge(id: string): void {
    this.localDatabase?.prepare("DELETE FROM sync_outbox WHERE id=?").run(id);
  }
  conflict(id: string, message: string): void {
    this.localDatabase
      ?.prepare("UPDATE sync_outbox SET status='conflict', error=? WHERE id=?")
      .run(message, id);
  }
  retry(id: string, command: DomainCommand): void {
    this.localDatabase
      ?.prepare(
        "UPDATE sync_outbox SET status='pending',error=NULL,command=? WHERE id=?",
      )
      .run(JSON.stringify(command), id);
  }

  getDataDir(): string {
    return this.localDataDir;
  }
  getBackupDir(): string {
    return this.localBackupDir;
  }
}
