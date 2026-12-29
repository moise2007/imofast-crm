import type { ProspectStatus } from "./features/prospects/hooks/useProspects";
import type {
  CreateProspectInput,
  PaginatedProspects,
  Prospect,
  ProspectDashboardStatistics,
  ProspectFilters,
  ProspectPeriod,
  ProspectPriority,
  ProspectStatistics,
  UpdateProspectInput,
} from "./types/prospects";
import type { SessionToken } from "./types/session-token.types";
import type { CreateUserInput, User } from "./types/user.types";

interface ActivityRecord {
  idPublic: string;
  lastActivity: string;
}

export interface DesktopTokenPair {
  user: import("./repositories/types/access.types").User;
  accessToken: string;
  refreshToken: string;
  receiptId?: string;
  serverTime?: string;
}
export interface SyncCommand {
  id: string;
  method: string;
  path: string;
  body?: unknown;
  userId: string;
  timestamp: string;
  ids: string[];
  bases: { key: string; before: unknown }[];
}
export interface DesktopSession {
  user: import("./repositories/types/access.types").User | null;
  authenticated: boolean;
  unlocked: boolean;
  pending: boolean;
  pinMode: string;
  offlineRemainingMs: number;
  online?: boolean;
  error?: string;
}
export interface SyncStatus {
  revision: number;
  pending: number;
  conflicts: { id: string; path: string; message: string; body?: unknown }[];
  syncing: boolean;
  error: string;
  offlineRemainingMs: number;
}
declare global {
  interface Window {
    desktop: {
      client?: {
        bootstrap(): Promise<DesktopSession>;
        info(): Promise<DesktopSession>;
        tokens(): Promise<{ accessToken: string; refreshToken: string }>;
        accept(pair: DesktopTokenPair, lock?: boolean): Promise<DesktopSession>;
        invalidate(): Promise<DesktopSession>;
        checkCode(code: string): Promise<{ cached: boolean }>;
        rejectCode(): Promise<never>;
        unlock(
          code: string,
          proof?: { accessToken: string; user: DesktopTokenPair["user"] },
        ): Promise<DesktopSession>;
        logout(): Promise<boolean>;
        request<T>(
          options: unknown,
        ): Promise<import("./types/api.types").ApiResponse<T>>;
        outbox(): Promise<
          {
            id: string;
            command: SyncCommand;
            status: string;
            error: string | null;
          }[]
        >;
        acknowledge(id: string): Promise<void>;
        conflict(id: string, message: string): Promise<void>;
        applySnapshot(tables: Record<string, unknown>): Promise<SyncStatus>;
        syncStatus(): Promise<SyncStatus>;
        syncFailure(message: string): Promise<SyncStatus>;
        discardConflict(id: string): Promise<SyncStatus>;
        retryConflict(
          id: string,
          tables: Record<string, unknown>,
        ): Promise<void>;
      };
      platform: string;
      appName: string;
      window: {
        minimize: () => Promise<void>;
        toggleMaximize: () => Promise<boolean>;
        close: () => Promise<void>;
        isMaximized: () => Promise<boolean>;
        onMaximizeChange: (
          callback: (isMaximized: boolean) => void,
        ) => () => void;
      };
      users: {
        save: (input: CreateUserInput) => Promise<User>;
        get: () => Promise<User | undefined>;
        delete: () => Promise<boolean>;
        updateApproval: (
          idPublic: string,
          isApproved: boolean,
        ) => Promise<User | undefined>;
      };
      sessionToken: {
        getLastSession: () => Promise<SessionToken | undefined>;
        clear: () => Promise<boolean>;
        create: (accessToken: string, refreshToken: string) => Promise<number>;
        updateAccessToken: (accessToken: string) => Promise<boolean>;
        updateRefreshToken: (refreshToken: string) => Promise<boolean>;
      };
      activities: {
        updateLastActivity: (idPublic: string) => Promise<ActivityRecord>;
        getLastActivity: (
          idPublic: string,
        ) => Promise<ActivityRecord | undefined>;
        deleteActivity: (idPublic: string) => Promise<boolean>;
        deleteAll: () => Promise<{ changes: number }>;
      };
      prospects: {
        create(input: CreateProspectInput): Promise<Prospect>;
        getAll(): Promise<Prospect[]>;
        getById(id: string): Promise<Prospect>;
        getPaginated(filters: ProspectFilters): Promise<PaginatedProspects>;

        update(id: string, input: UpdateProspectInput): Promise<Prospect>;

        updateStatus(id: string, statut: ProspectStatus): Promise<Prospect>;

        updatePriority(
          id: string,
          priorite: ProspectPriority,
        ): Promise<Prospect>;

        delete(id: string): Promise<boolean>;

        getOverviewStatistics(): Promise<ProspectStatistics>;

        getDashboardStatistics(
          period: ProspectPeriod,
          startDate?: string,
          endDate?: string,
        ): Promise<ProspectDashboardStatistics>;
      };
      prospectDetails: {
        get: (id: string) => Promise<ProspectDetailsPayload | null>;
        createCall: (input: CreateCallInput) => Promise<ProspectCall>;
        deleteCall: (id: string) => Promise<boolean>;
        createActivity: (
          input: CreateActivityInput,
        ) => Promise<ProspectActivity>;
        updateActivityStatus: (
          id: string,
          status: ActivityStatus,
        ) => Promise<ProspectActivity>;
        deleteActivity: (id: string) => Promise<boolean>;
      };
    };
  }
}

export {};
