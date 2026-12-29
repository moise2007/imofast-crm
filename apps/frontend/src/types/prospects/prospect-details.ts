import type { Prospect, ProspectStatus } from "./index";

export type CallResult = "positif" | "neutre" | "negatif";
export type ActivityType = "appel" | "rendez_vous";
export type ActivityMode = "telephone" | "visio" | "presentiel";
export type ActivityStatus =
  "planifie" | "confirme" | "realise" | "annule" | "manque";

export interface ProspectCall {
  id: string;
  prospectId: string;
  userId: string | null;
  date: string;
  time: string;
  duration: number;
  subject: string;
  summary: string;
  result: CallResult;
  statusBeforeCall?: ProspectStatus | null;
  statusAfterCall: ProspectStatus;
  importantNote: string | null;
  nextAction: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCallInput {
  prospectId: string;
  userId?: string | null;
  date: string;
  time: string;
  duration: number;
  subject: string;
  summary?: string;
  result: CallResult;
  statusAfterCall: ProspectStatus;
  importantNote?: string | null;
  nextAction?: string | null;
}

export interface ProspectActivity {
  id: string;
  prospectId: string;
  type: ActivityType;
  title: string;
  date: string;
  time: string;
  mode: ActivityMode;
  location: string | null;
  objective: string | null;
  status: ActivityStatus;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateActivityInput {
  prospectId: string;
  createdById?: string | null;
  type: ActivityType;
  title: string;
  date: string;
  time: string;
  mode?: ActivityMode;
  location?: string | null;
  objective?: string | null;
}

export interface ProspectDetailsPayload {
  properties: {
    id: string;
    type: string;
    description: string;
    price: number;
    currency: string;
    status: string;
  }[];
  prospect: Prospect;
  calls: ProspectCall[];
  activities: ProspectActivity[];
}
