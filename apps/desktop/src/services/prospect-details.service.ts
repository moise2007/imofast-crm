import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";

import type { ProspectRepository } from "../database/repositories/prospects.repository.js";
import type { CallRepository } from "../database/repositories/calls.repository.js";
import type { ActivityProspectsRepository } from "../database/repositories/prospect-activities.repository.js"

import type {
  ActivityMode,
  ActivityStatus,
  ActivityType,
  CallResult,
  CreateActivityInput,
  CreateCallInput,
  ProspectActivity,
  ProspectCall,
  ProspectDetailsPayload,
} from "../models/prospect-details.model.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^\d{2}:\d{2}$/;

const PROSPECT_STATUSES = ["nouveau", "en_cours", "reticent", "conclu"];
const CALL_RESULTS: CallResult[] = ["positif", "neutre", "negatif"];
const ACTIVITY_TYPES: ActivityType[] = ["appel", "rendez_vous"];
const ACTIVITY_MODES: ActivityMode[] = ["telephone", "visio", "presentiel"];
const ACTIVITY_STATUSES: ActivityStatus[] = [
  "planifie",
  "confirme",
  "realise",
  "annule",
];

function todayLocal(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function clean(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

export class ProspectDetailsService {
  constructor(
    private readonly db: Database.Database,
    private readonly prospects: ProspectRepository,
    private readonly calls: CallRepository,
    private readonly activities: ActivityProspectsRepository
  ) {}

  // --------------------------------------------------
  // LECTURE
  // --------------------------------------------------

  getDetails(prospectId: string): ProspectDetailsPayload | null {
    const prospect = this.prospects.findById(prospectId);

    if (!prospect) return null;

    return {
      prospect,
      calls: this.calls.findByProspectId(prospectId),
      activities: this.activities.findByProspectId(prospectId),
    };
  }

  // --------------------------------------------------
  // APPELS
  // --------------------------------------------------

  createCall(input: CreateCallInput): ProspectCall {
    const prospect = this.prospects.findById(input.prospectId);

    if (!prospect) throw new Error("Prospect introuvable.");

    if (!DATE_REGEX.test(input.date)) throw new Error("Date invalide.");
    if (!TIME_REGEX.test(input.time)) throw new Error("Heure invalide.");
    if (!input.subject?.trim()) throw new Error("L'objet de l'appel est obligatoire.");

    const duration = Math.trunc(Number(input.duration));
    if (!Number.isFinite(duration) || duration < 0) {
      throw new Error("La durée doit être un nombre positif.");
    }

    if (!CALL_RESULTS.includes(input.result)) {
      throw new Error("Résultat d'appel invalide.");
    }
    if (!PROSPECT_STATUSES.includes(input.statusAfterCall)) {
      throw new Error("Statut invalide.");
    }

    const now = new Date().toISOString();

    const call: ProspectCall = {
      id: randomUUID(),
      prospectId: input.prospectId,
      userId: input.userId ?? null,

      date: input.date,
      time: input.time,
      duration,

      subject: input.subject.trim(),
      summary: input.summary?.trim() ?? "",

      result: input.result,
      statusAfterCall: input.statusAfterCall,

      importantNote: clean(input.importantNote),
      nextAction: clean(input.nextAction),

      createdAt: now,
      updatedAt: now,
    };

    const run = this.db.transaction(() => {
      this.calls.create(call);

      const lastContact = prospect.dernierContact?.slice(0, 10) ?? null;

      this.prospects.update({
        ...prospect,
        statut: call.statusAfterCall,
        dernierContact:
          !lastContact || call.date >= lastContact
            ? call.date
            : prospect.dernierContact,
        updatedAt: now,
      });
    });

    run();

    return call;
  }

  deleteCall(id: string): boolean {
    return this.calls.delete(id);
  }

  // --------------------------------------------------
  // ACTIVITÉS
  // --------------------------------------------------

  createActivity(input: CreateActivityInput): ProspectActivity {
    if (!this.prospects.findById(input.prospectId)) {
      throw new Error("Prospect introuvable.");
    }

    if (!ACTIVITY_TYPES.includes(input.type)) {
      throw new Error("Type d'activité invalide.");
    }
    if (!input.title?.trim()) throw new Error("L'intitulé est obligatoire.");
    if (!DATE_REGEX.test(input.date)) throw new Error("Date invalide.");
    if (!TIME_REGEX.test(input.time)) throw new Error("Heure invalide.");

    const mode = input.mode ?? "telephone";
    if (!ACTIVITY_MODES.includes(mode)) throw new Error("Mode invalide.");

    const now = new Date().toISOString();

    const activity: ProspectActivity = {
      id: randomUUID(),
      prospectId: input.prospectId,

      type: input.type,
      title: input.title.trim(),

      date: input.date,
      time: input.time,

      mode,
      location: clean(input.location),
      objective: clean(input.objective),

      status: "planifie",

      createdById: input.createdById ?? null,
      createdAt: now,
      updatedAt: now,
    };

    const run = this.db.transaction(() => {
      this.activities.create(activity);
      this.refreshNextContact(activity.prospectId);
    });

    run();

    return activity;
  }

  updateActivityStatus(id: string, status: ActivityStatus): ProspectActivity {
    if (!ACTIVITY_STATUSES.includes(status)) {
      throw new Error("Statut d'activité invalide.");
    }

    const activity = this.activities.findById(id);
    if (!activity) throw new Error("Activité introuvable.");

    const now = new Date().toISOString();

    const run = this.db.transaction(() => {
      this.activities.updateStatus(id, status, now);
      this.refreshNextContact(activity.prospectId);
    });

    run();

    return { ...activity, status, updatedAt: now };
  }

  deleteActivity(id: string): boolean {
    const activity = this.activities.findById(id);
    if (!activity) return false;

    const run = this.db.transaction(() => {
      this.activities.delete(id);
      this.refreshNextContact(activity.prospectId);
    });

    run();

    return true;
  }

  // --------------------------------------------------
  // PRIVÉ
  // --------------------------------------------------

  /** Recalcule `prochainContact` d'après les activités à venir. */
  private refreshNextContact(prospectId: string): void {
    const prospect = this.prospects.findById(prospectId);
    if (!prospect) return;

    const next = this.activities.findNextDate(prospectId, todayLocal());

    this.prospects.update({
      ...prospect,
      prochainContact: next,
      updatedAt: new Date().toISOString(),
    });
  }
}