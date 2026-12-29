import { useSession } from "../store/auth.store";
import { useUserStore } from "../store/user.store";
import { buildUrl } from "../core/api";
import type { ApiResponse, ApiFetchOptions } from "../types/api.types";
import type { DesktopTokenPair, DesktopSession, SyncStatus } from "../electron";

class CloudError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
const local = () => {
  const client = window.desktop?.client;
  if (!client) throw new Error("Stockage desktop indisponible");
  return client;
};
const unavailable = (error: unknown) =>
  !(error instanceof CloudError) || error.status >= 500 || error.status === 408;
let refreshing: Promise<DesktopSession> | undefined;
let syncing: Promise<SyncStatus> | undefined;
let offlineCode: string | undefined;
let generation = 0;
let lastPull = 0;
const networkAvailable = () =>
  typeof navigator === "undefined" || navigator.onLine !== false;
async function invalidate() {
  await local().invalidate();
  useSession.getState().clear();
  useUserStore.getState().clearCurrentUser();
}
export function stableJson(value: unknown): string {
  if (value === undefined) return "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  return `{${Object.entries(value)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`)
    .join(",")}}`;
}
async function digest(value: unknown) {
  const data = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(stableJson(value)),
  );
  return Array.from(new Uint8Array(data), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
async function cloud<T>(
  path: string,
  method = "GET",
  body?: unknown,
  token?: string,
): Promise<ApiResponse<T>> {
  if (!networkAvailable())
    throw new TypeError("Hors connexion : utilisation du cache local");
  const response = await fetch(buildUrl(path), {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const result = (await response.json().catch(() => {
    throw new CloudError("Réponse serveur invalide", response.status);
  })) as ApiResponse<T>;
  if (!response.ok || result.success === false)
    throw new CloudError(
      Array.isArray(result.message)
        ? result.message.join(" · ")
        : result.message || "Service indisponible",
      response.status,
    );
  return result;
}
async function refresh(lock = false): Promise<DesktopSession> {
  if (refreshing) return refreshing;
  const current = generation;
  refreshing = (async () => {
    const tokens = await local().tokens();
    try {
      const result = await cloud<DesktopTokenPair>("auth/refresh", "POST", {
        refreshToken: tokens.refreshToken,
        lock,
      });
      if (current !== generation) throw new Error("La session a changé");
      return local().accept(result.data, lock);
    } catch (error) {
      if (
        current === generation &&
        error instanceof CloudError &&
        [401, 403].includes(error.status)
      )
        await invalidate();
      throw error;
    }
  })().finally(() => {
    refreshing = undefined;
  });
  return refreshing;
}
async function fresh() {
  const { accessToken } = await local().tokens();
  let expiry = 0;
  try {
    const part = accessToken
      .split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    expiry = JSON.parse(atob(part)).exp * 1000;
  } catch {}
  if (expiry < Date.now() + 60000) await refresh();
  return (await local().tokens()).accessToken;
}
export const desktopFlow = {
  async bootstrap() {
    const cached = await local().info();
    if (!cached.authenticated) return local().bootstrap();
    try {
      return { ...(await refresh(true)), online: true };
    } catch (error) {
      if (!unavailable(error))
        return {
          ...(await local().info()),
          authenticated: false,
          error: error instanceof Error ? error.message : "Session expirée",
        };
      return { ...(await local().bootstrap()), online: false };
    }
  },
  async login(input: {
    email: string;
    password: string;
    superAdminCode?: string;
  }) {
    generation++;
    offlineCode = undefined;
    lastPull = 0;
    const result = await cloud<DesktopTokenPair>("auth/login", "POST", {
      username: input.email,
      password: input.password,
      ...(input.superAdminCode ? { superAdminCode: input.superAdminCode } : {}),
    });
    return local().accept(result.data, true);
  },
  async register(input: unknown) {
    const result = await cloud<
      DesktopTokenPair & { status: string; registrationId?: string }
    >("auth/register", "POST", input);
    let session: DesktopSession | undefined;
    if (result.data.accessToken) {
      generation++;
      session = await local().accept(result.data, true);
    }
    return {
      message: result.message,
      data: {
        status: result.data.status,
        registrationId: result.data.registrationId,
      },
      session,
    };
  },
  async confirm(input: unknown) {
    const result = await cloud<DesktopTokenPair>("auth/confirm", "POST", input);
    generation++;
    return {
      message: result.message,
      session: await local().accept(result.data, true),
    };
  },
  async approval() {
    return refresh();
  },
  async unlock(code: string, setup = false) {
    await local().checkCode(code);
    try {
      const token = await fresh();
      const result = await cloud<{
        accessToken: string;
        user: DesktopTokenPair["user"];
      }>(
        setup ? "auth/access-code" : "auth/verify-access-code",
        "POST",
        { code },
        token,
      );
      const session = await local().unlock(code, result.data);
      offlineCode = undefined;
      await this.sync();
      return session;
    } catch (error) {
      if (!unavailable(error)) {
        if (error instanceof CloudError && [401, 403].includes(error.status))
          await local().rejectCode();
        throw error;
      }
      const session = await local().unlock(code);
      offlineCode = code;
      return session;
    }
  },
  async request<T>(options: ApiFetchOptions): Promise<ApiResponse<T>> {
    const path = options.path.replace(/^\//, ""),
      method = options.method ?? "GET";
    const domain = [
      "prospects",
      "calls",
      "objectives",
      "weekly-plans",
      "calendar",
      "appointments",
    ];
    if (
      domain.includes(path.split(/[/?]/)[0]) ||
      (path.startsWith("users") && method === "GET") ||
      (path === "settings" && method === "GET")
    ) {
      if (
        method === "GET" &&
        networkAvailable() &&
        Date.now() - lastPull > 15000
      )
        await this.sync();
      const result = await local().request<T>({
        path,
        method,
        body: options.body,
      });
      if (method !== "GET") {
        window.dispatchEvent(new Event("imofast:local-change"));
        void this.sync();
      }
      return result;
    }
    const info = await local().info();
    if (!info.unlocked) throw new Error("Déverrouillez votre session.");
    return cloud<T>(path, method, options.body, await fresh());
  },
  publicRequest<T>(path: string, body: unknown) {
    if (!["auth/resend-codes", "auth/approval-status"].includes(path))
      throw new Error("Route publique invalide");
    return cloud<T>(path, "POST", body);
  },
  async sync(): Promise<SyncStatus> {
    if (syncing) return syncing;
    const current = generation;
    syncing = (async () => {
      try {
        const info = await local().info();
        if (!info.unlocked) return local().syncStatus();
        let token = await fresh();
        if (offlineCode) {
          const result = await cloud<{
            accessToken: string;
            user: DesktopTokenPair["user"];
          }>("auth/verify-access-code", "POST", { code: offlineCode }, token);
          if (current !== generation) throw new Error("La session a changé");
          await local().unlock(offlineCode, result.data);
          token = result.data.accessToken;
          offlineCode = undefined;
        }
        for (const item of await local().outbox()) {
          if (item.status === "conflict") break;
          const command = {
            ...item.command,
            bases: await Promise.all(
              item.command.bases.map(async (base) => ({
                ...base,
                before: await digest(base.before),
              })),
            ),
          };
          try {
            await cloud("sync/commands", "POST", command, token);
            if (current !== generation) throw new Error("La session a changé");
            await local().acknowledge(item.id);
          } catch (error) {
            if (
              error instanceof CloudError &&
              [400, 403, 404, 409, 422].includes(error.status)
            ) {
              await local().conflict(item.id, error.message);
              break;
            }
            throw error;
          }
        }
        const result = await cloud<{ tables: Record<string, unknown> }>(
          "sync/snapshot",
          "GET",
          undefined,
          token,
        );
        if (current !== generation) throw new Error("La session a changé");
        const status = await local().applySnapshot(result.data.tables);
        lastPull = Date.now();
        window.dispatchEvent(new Event("imofast:synced"));
        return status;
      } catch (error) {
        if (error instanceof CloudError && error.status === 401)
          await invalidate();
        return local().syncFailure(
          error instanceof Error
            ? error.message
            : "Synchronisation indisponible",
        );
      } finally {
        syncing = undefined;
      }
    })();
    return syncing;
  },
  async discardConflict(id: string) {
    if (syncing) await syncing;
    const current = generation;
    const result = await cloud<{ tables: Record<string, unknown> }>(
      "sync/snapshot",
      "GET",
      undefined,
      await fresh(),
    );
    if (current !== generation) throw new Error("La session a changé");
    await local().discardConflict(id);
    await local().applySnapshot(result.data.tables);
    window.dispatchEvent(new Event("imofast:synced"));
    return this.sync();
  },
  async retryConflict(id: string) {
    const result = await cloud<{ tables: Record<string, unknown> }>(
      "sync/snapshot",
      "GET",
      undefined,
      await fresh(),
    );
    await local().retryConflict(id, result.data.tables);
    return this.sync();
  },
  async logout() {
    generation++;
    offlineCode = undefined;
    lastPull = 0;
    try {
      const tokens = await local().tokens();
      await cloud("auth/logout", "POST", {}, tokens.accessToken);
    } catch {
    } finally {
      await syncing?.catch(() => {});
      await local().logout();
    }
  },
};
