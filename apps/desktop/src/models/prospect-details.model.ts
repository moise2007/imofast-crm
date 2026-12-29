import type { ProspectStatus } from "./prospect.enums.js";
import type { Prospect } from "./prospect.model.js";
import { ProspectActivity } from "./prospectActivity.types.js";
import { ProspectCall } from "./prospectCall.types.js";

export type CallResult = "positif" | "neutre" | "negatif";
export type ActivityType = "appel" | "rendez_vous";
export type ActivityMode = "telephone" | "visio" | "presentiel";
export type ActivityStatus = "planifie" | "confirme" | "realise" | "annule";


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

// -----------------------------------------
// Réponse globale de la page détail
// -----------------------------------------

export interface ProspectDetailsPayload {
  prospect: Prospect;
  calls: ProspectCall[];
  activities: ProspectActivity[];
}
export type { ProspectCall } from "./prospectCall.types.js";
export type { ProspectActivity } from "./prospectActivity.types.js";
