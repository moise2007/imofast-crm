import { PaginatedProspects, ProspectFilters } from "../models/prospect-filters.model.ts";
import { ProspectDashboardStatistics, ProspectPeriod, ProspectStatistics } from "../models/prospect-statistics.model.ts";
import { ProspectPriority, ProspectStatus } from "../models/prospect.enums.ts";
import { CreateProspectInput, Prospect, UpdateProspectInput } from "../models/prospect.model.ts";
import { SessionToken } from "./session-token.types.ts";
import type { User, CreateUserInput} from "./user";

interface ActivityRecord {
  idPublic: string;
  lastActivity: string;
}

declare global {
  interface Window {
    platform: string;
    appName: string;
    desktop: {
      users: {
        save: (input: CreateUserInput) => Promise<User>;
        get: () => Promise<User | undefined>;
        delete: () => Promise<boolean>;
        updateApproval: (idPublic: string,isApproved: boolean) => Promise<User | undefined>;
      };
      sessionToken: {
        getLastSession: () => Promise<SessionToken | undefined>;
        clear: () => Promise<boolean>;
        create: (
          accessToken: string,
          refreshToken: string
        ) => Promise<number>;
        updateAccessToken: (accessToken: string) => Promise<boolean>;
        updateRefreshToken: (refreshToken: string) => Promise<boolean>;
      };
      activities: {
        updateLastActivity: ( idPublic: string ) => Promise<ActivityRecord>;
        getLastActivity: ( idPublic: string ) => Promise<ActivityRecord | undefined>;
        deleteActivity: ( idPublic: string ) => Promise<boolean>;
        deleteAll: () => Promise<{ changes: number }>;
      };
      prospects: {
        create(input: CreateProspectInput): Promise<Prospect>;
        getAll(): Promise<Prospect[]>;
        getById(id: string): Promise<Prospect>;
        getPaginated(filters: ProspectFilters): Promise<PaginatedProspects>;

        update(
          id: string,
          input: UpdateProspectInput
        ): Promise<Prospect>;

        updateStatus(
          id: string,
          statut: ProspectStatus
        ): Promise<Prospect>;

        updatePriority(
          id: string,
          priorite: ProspectPriority
        ): Promise<Prospect>;

        delete(id: string): Promise<boolean>;

        getOverviewStatistics(): Promise<ProspectStatistics>;

        getDashboardStatistics(
          period: ProspectPeriod,
          startDate?: string,
          endDate?: string
        ): Promise<ProspectDashboardStatistics>;
      };
    };
  }
}

export {};