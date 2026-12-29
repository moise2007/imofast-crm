import path from "node:path";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import {
  DomainRouter,
  LegacyProspectsService,
  runOperation,
  hashAccessCode,
  verifyAccessCode,
  type DomainCommand,
} from "@imofast/domain";
import { DesktopStorage } from "../storage/desktop-storage.js";
import {
  SessionStore,
  offlineRemaining,
  type CloudUser,
  type KeyProtection,
  type SessionState,
} from "../auth/session-store.js";
export interface TokenPair {
  user: CloudUser;
  accessToken: string;
  refreshToken: string;
  receiptId?: string;
  serverTime?: string;
}
export interface UnlockProof {
  accessToken: string;
  user: CloudUser;
}
/** Local persistence only. All HTTP and synchronization orchestration belongs to the frontend. */
export class DesktopRuntime {
  private readonly sessions: SessionStore;
  private unlocked = false;
  private local?: DesktopStorage;
  private router?: DomainRouter;
  private revision = 0;
  private syncError = "";
  constructor(
    private readonly directory: string,
    protection?: KeyProtection,
  ) {
    this.sessions = new SessionStore(
      path.join(directory, "identity"),
      protection,
    );
  }
  private state(): SessionState {
    const state = this.sessions.get();
    if (!state) throw new Error("Connectez-vous pour continuer.");
    return state;
  }
  info() {
    const state = this.sessions.get();
    return {
      user: state?.user ?? null,
      authenticated: Boolean(state && !state.disabled),
      unlocked: this.unlocked,
      pending: state?.user.status === "pending",
      pinMode:
        state?.user.accessCodeConfigured || state?.pinHash ? "verify" : "setup",
      offlineRemainingMs: state ? offlineRemaining(state) : 0,
    };
  }
  async bootstrap() {
    this.unlocked = false;
    await this.closeLocal();
    const state = this.sessions.get();
    const view = this.info();
    return state &&
      !state.disabled &&
      state.user.status === "active" &&
      state.pinHash &&
      offlineRemaining(state) > 0
      ? view
      : { ...view, authenticated: false };
  }
  tokens() {
    const state = this.state();
    if (state.disabled) throw new Error("Session expirée");
    return { accessToken: state.accessToken, refreshToken: state.refreshToken };
  }
  async accept(pair: TokenPair, lock = false) {
    if (
      !pair?.user?.id ||
      typeof pair.accessToken !== "string" ||
      typeof pair.refreshToken !== "string"
    )
      throw new Error("Session incomplète");
    const previous = this.sessions.get();
    if (lock || previous?.user.id !== pair.user.id) {
      this.unlocked = false;
      await this.closeLocal();
    }
    let pinHash =
      previous?.user.id === pair.user.id ? previous.pinHash : undefined;
    if (!pinHash) {
      const legacy = path.join(this.directory, "database", "imofast.db");
      if (fs.existsSync(legacy)) {
        const db = new DatabaseSync(legacy, { readOnly: true });
        try {
          const row = db
            .prepare(
              "SELECT codeAccess FROM users WHERE lower(email)=? LIMIT 1",
            )
            .get(pair.user.email.toLowerCase());
          if (
            typeof row?.codeAccess === "string" &&
            /^\d{6}$/.test(row.codeAccess)
          )
            pinHash = await hashAccessCode(row.codeAccess);
        } catch {
        } finally {
          db.close();
        }
      }
    }
    this.sessions.save({
      user: pair.user,
      accessToken: pair.accessToken,
      refreshToken: pair.refreshToken,
      pinHash,
      lastOnlineAt: Date.now(),
      lastObservedAt: Date.now(),
      attempts: previous?.user.id === pair.user.id ? previous.attempts : 0,
      lockedUntil:
        previous?.user.id === pair.user.id ? previous.lockedUntil : 0,
      receiptId: pair.receiptId ?? previous?.receiptId,
    });
    return this.info();
  }
  async invalidate() {
    const state = this.sessions.get();
    if (state) {
      state.disabled = true;
      this.sessions.save(state);
    }
    this.unlocked = false;
    await this.closeLocal();
    return this.info();
  }
  private failedCode(state: SessionState): never {
    state.attempts++;
    if (state.attempts >= 5) state.lockedUntil = Date.now() + 300000;
    this.sessions.save(state);
    throw new Error("Code incorrect.");
  }
  async checkCode(code: string) {
    if (!/^\d{6}$/.test(code))
      throw new Error("Le code doit contenir six chiffres.");
    const state = this.state();
    if (state.disabled || state.user.status !== "active")
      throw new Error("Compte non approuvé ou session expirée.");
    if (state.lockedUntil > Date.now())
      throw new Error("Trop de tentatives. Réessayez dans cinq minutes.");
    if (state.pinHash && !(await verifyAccessCode(code, state.pinHash)))
      this.failedCode(state);
    return { cached: Boolean(state.pinHash) };
  }
  async rejectCode() {
    this.failedCode(this.state());
  }
  async unlock(code: string, proof?: UnlockProof) {
    await this.checkCode(code);
    const state = this.state();
    if (proof) {
      if (proof.user.id !== state.user.id || !proof.accessToken)
        throw new Error("Profil incompatible");
      state.accessToken = proof.accessToken;
      state.user = proof.user;
      state.lastOnlineAt = Date.now();
    } else if (!state.pinHash || offlineRemaining(state) <= 0)
      throw new Error(
        "Connexion requise : le délai hors ligne est expiré ou aucun code local n’est disponible.",
      );
    state.pinHash = state.pinHash ?? (await hashAccessCode(code));
    state.attempts = 0;
    state.lockedUntil = 0;
    state.lastObservedAt = Date.now();
    this.sessions.save(state);
    this.unlocked = true;
    await this.openLocal();
    return this.info();
  }
  private async openLocal() {
    const state = this.state();
    if (this.local) return;
    this.local = new DesktopStorage(
      path.join(this.directory, "crm", state.user.id),
    );
    await this.local.onModuleInit();
    this.router = new DomainRouter(this.local);
    const opts = { filename: "users.json", defaultData: [] as CloudUser[] };
    const users = await this.local.read(opts);
    await this.local.write(opts, [
      ...users.filter((u) => u.id !== state.user.id),
      state.user,
    ]);
  }
  private async closeLocal() {
    await this.local?.onModuleDestroy();
    this.local = undefined;
    this.router = undefined;
  }
  private requireUnlocked() {
    const state = this.state();
    if (!this.unlocked || state.disabled)
      throw new Error("Déverrouillez votre session avec votre code d’accès.");
    if (offlineRemaining(state) <= 0) {
      this.unlocked = false;
      throw new Error("Votre accès hors ligne a expiré. Reconnectez-vous.");
    }
    state.lastObservedAt = Date.now();
    this.sessions.save(state);
    return state;
  }
  async request(options: { path: string; method?: string; body?: unknown }) {
    const state = this.requireUnlocked(),
      method = options.method ?? "GET",
      route = options.path.replace(/^\//, "");
    const actor = {
      userId: state.user.id,
      username: `${state.user.firstName} ${state.user.lastName}`.trim(),
      role: state.user.role,
    };
    await this.openLocal();
    if (route === "prospects/legacy-import") {
      const file = path.join(this.directory, "database", "imofast.db");
      if (method === "GET") {
        if (!fs.existsSync(file))
          return {
            success: true,
            message: "Aucune ancienne base détectée",
            data: { available: false, pending: 0 },
          };
        const source = new LegacyProspectsService(
          this.local!,
          this.router!.prospects,
          file,
        ).readSource(file);
        const imports = await this.local!.read({
          filename: "legacy-prospect-imports.json",
          defaultData: [] as {
            path: string;
            prospects: Record<string, string>;
            calls: Record<string, string>;
            activities: Record<string, string>;
          }[],
        });
        const imported = imports.find(
          (s) => s.path === `desktop:${state.user.id}`,
        );
        const pending =
          source.prospects.filter((r) => !imported?.prospects[String(r.id)])
            .length +
          source.calls.filter((r) => !imported?.calls[String(r.id)]).length +
          source.activities.filter(
            (r) => !imported?.activities[`${r._source}:${r.id}`],
          ).length;
        return {
          success: true,
          message: "Ancienne base conservée",
          data: { available: true, pending },
        };
      }
      if (method === "POST") {
        if (!fs.existsSync(file)) throw new Error("Ancienne base absente");
        options.body = {
          source: new LegacyProspectsService(
            this.local!,
            this.router!.prospects,
            file,
          ).readSource(file),
          sourceId: `desktop:${state.user.id}`,
        };
      }
    }
    const command: DomainCommand = {
      id: randomUUID(),
      method,
      path: route,
      body: options.body,
      userId: state.user.id,
      timestamp: new Date().toISOString(),
      ids: [],
      bases: [],
    };
    return runOperation(command, () =>
      this.local!.transaction(() =>
        this.router!.handle(method, route, options.body, actor),
      ),
    );
  }
  outbox() {
    this.requireUnlocked();
    return this.local?.outbox() ?? [];
  }
  acknowledge(id: string) {
    this.requireUnlocked();
    this.local?.acknowledge(id);
  }
  conflict(id: string, message: string) {
    this.requireUnlocked();
    this.local?.conflict(id, message);
  }
  async discardConflict(id: string) {
    this.requireUnlocked();
    if (!this.local) throw new Error("Session fermée");
    await this.local.discardConflict(id);
    return this.syncStatus();
  }
  async retryConflict(id: string, tables: Record<string, unknown>) {
    this.requireUnlocked();
    if (!this.local) throw new Error("Session fermée");
    const item = this.local.outbox().find((r) => r.id === id);
    if (!item) throw new Error("Modification introuvable");
    const command = {
      ...item.command,
      bases: item.command.bases.map((base) => {
        const cut = base.key.indexOf(":"),
          data = tables[base.key.slice(0, cut)],
          entityId = base.key.slice(cut + 1);
        return {
          key: base.key,
          before:
            Array.isArray(data) && entityId !== "value"
              ? (data.find((r: { id: string }) => r.id === entityId) ?? null)
              : (data ?? null),
        };
      }),
    };
    this.local.retry(id, command);
  }
  async applySnapshot(tables: Record<string, unknown>) {
    this.requireUnlocked();
    if (!this.local) throw new Error("Session fermée");
    const allowed = new Set([
      "prospects.json",
      "calls.json",
      "appointments.json",
      "calendar.json",
      "properties.json",
      "commissions.json",
      "objectives.json",
      "weekly-plans.json",
      "users.json",
      "settings.json",
    ]);
    await this.local.transaction(async () => {
      const protectedKeys = new Set(
        this.local!.outbox().flatMap((item) =>
          item.command.bases.map((b) => b.key),
        ),
      );
      for (const [filename, remote] of Object.entries(tables)) {
        if (!allowed.has(filename)) throw new Error("Table non autorisée");
        const current = await this.local!.readExisting(filename);
        if (Array.isArray(remote)) {
          if (protectedKeys.has(`${filename}:value`)) continue;
          const local = Array.isArray(current) ? current : [];
          const rows = remote.filter(
            (r: { id: string }) => !protectedKeys.has(`${filename}:${r.id}`),
          );
          rows.push(
            ...local.filter((r: { id: string }) =>
              protectedKeys.has(`${filename}:${r.id}`),
            ),
          );
          await this.local!.write(
            { filename, defaultData: [] as unknown[] },
            rows,
          );
        } else if (!protectedKeys.has(`${filename}:value`))
          await this.local!.write(
            { filename, defaultData: null as unknown },
            remote,
          );
      }
    });
    this.revision++;
    this.syncError = "";
    return this.syncStatus();
  }
  syncStatus() {
    const rows = this.local?.outbox() ?? [];
    const state = this.sessions.get();
    const canReview = Boolean(
      this.unlocked && state && !state.disabled && offlineRemaining(state) > 0,
    );
    return {
      revision: this.revision,
      pending: rows.filter((r) => r.status === "pending").length,
      conflicts: rows
        .filter((r) => r.status === "conflict")
        .map((r) => ({
          id: r.id,
          path: r.command.path,
          message: r.error,
          body: canReview ? r.command.body : undefined,
        })),
      syncing: false,
      error: this.syncError,
      offlineRemainingMs: this.sessions.get()
        ? offlineRemaining(this.state())
        : 0,
    };
  }
  syncFailure(message: string) {
    this.syncError = message;
    return this.syncStatus();
  }
  async logout() {
    this.unlocked = false;
    this.sessions.clear();
    await this.closeLocal();
    return true;
  }
  async close() {
    this.unlocked = false;
    await this.closeLocal();
    this.sessions.close();
  }
}
