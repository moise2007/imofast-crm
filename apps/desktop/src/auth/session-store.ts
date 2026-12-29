import { DatabaseSync } from "node:sqlite";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
export interface CloudUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
  accessCodeConfigured?: boolean;
}
export interface SessionState {
  user: CloudUser;
  accessToken: string;
  refreshToken: string;
  pinHash?: string;
  lastOnlineAt: number;
  lastObservedAt: number;
  attempts: number;
  lockedUntil: number;
  receiptId?: string;
  disabled?: boolean;
}
export interface KeyProtection {
  encrypt: (value: string) => Buffer;
  decrypt: (value: Buffer) => string;
}
export const OFFLINE_MS = 72 * 3600000;
export function offlineRemaining(
  state: SessionState,
  now = Date.now(),
): number {
  if (
    state.disabled ||
    state.user.status !== "active" ||
    now + 60000 < state.lastObservedAt ||
    now < state.lastOnlineAt - 60000
  )
    return 0;
  return Math.max(0, OFFLINE_MS - (now - state.lastOnlineAt));
}
export class SessionStore {
  private readonly db: DatabaseSync;
  private readonly key: Buffer;
  constructor(directory: string, protection?: KeyProtection) {
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    const keyFile = path.join(directory, "device.key");
    if (!fs.existsSync(keyFile)) {
      const key = randomBytes(32).toString("base64");
      fs.writeFileSync(
        keyFile,
        JSON.stringify({
          protected: Boolean(protection),
          value: (protection
            ? protection.encrypt(key)
            : Buffer.from(key)
          ).toString("base64"),
        }),
        { mode: 0o600, flag: "wx" },
      );
    }
    const stored = JSON.parse(fs.readFileSync(keyFile, "utf8")) as {
      protected: boolean;
      value: string;
    };
    if (stored.protected && !protection)
      throw new Error(
        "Le trousseau système est indisponible. Réactivez-le pour retrouver la session.",
      );
    this.key = Buffer.from(
      stored.protected
        ? protection!.decrypt(Buffer.from(stored.value, "base64"))
        : Buffer.from(stored.value, "base64").toString(),
      "base64",
    );
    const file = path.join(directory, "sessions.sqlite");
    this.db = new DatabaseSync(file);
    this.db.exec(
      "PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS session(id INTEGER PRIMARY KEY CHECK(id=1),cipher TEXT NOT NULL);",
    );
    fs.chmodSync(file, 0o600);
  }
  get(): SessionState | null {
    const row = this.db.prepare("SELECT cipher FROM session WHERE id=1").get();
    if (!row) return null;
    const data = JSON.parse(String(row.cipher)) as {
      iv: string;
      tag: string;
      data: string;
    };
    const decrypt = createDecipheriv(
      "aes-256-gcm",
      this.key,
      Buffer.from(data.iv, "base64"),
    );
    decrypt.setAuthTag(Buffer.from(data.tag, "base64"));
    return JSON.parse(
      Buffer.concat([
        decrypt.update(Buffer.from(data.data, "base64")),
        decrypt.final(),
      ]).toString(),
    ) as SessionState;
  }
  save(state: SessionState): void {
    const iv = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", this.key, iv);
    const data = Buffer.concat([
      cipher.update(JSON.stringify(state), "utf8"),
      cipher.final(),
    ]);
    this.db
      .prepare(
        "INSERT INTO session(id,cipher) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET cipher=excluded.cipher",
      )
      .run(
        JSON.stringify({
          iv: iv.toString("base64"),
          tag: cipher.getAuthTag().toString("base64"),
          data: data.toString("base64"),
        }),
      );
  }
  clear(): void {
    this.db.prepare("DELETE FROM session").run();
  }
  close(): void {
    this.db.close();
  }
}
