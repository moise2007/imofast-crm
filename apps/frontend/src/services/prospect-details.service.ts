import { apiFetch } from "../hooks/useFetchStore";
import prospectService, {
  fromServerStatus,
  toServerStatus,
} from "./prospect.service";
import type {
  ActivityStatus,
  CreateActivityInput,
  CreateCallInput,
  ProspectActivity,
  ProspectCall,
  ProspectDetailsPayload,
} from "../types/prospects/prospect-details";
import type {
  ServerCall,
  ServerActivity,
  ServerTimeline,
} from "./prospect-api.types";

const activityStatus = {
  scheduled: "planifie",
  confirmed: "confirme",
  completed: "realise",
  missed: "manque",
  cancelled: "annule",
} as const;
function call(c: ServerCall): ProspectCall {
  return {
    id: c.id,
    prospectId: c.prospectId,
    userId: c.userId,
    date: c.date,
    time: c.time,
    duration: c.duration,
    subject: c.subject,
    summary: c.summary,
    result: (
      { positive: "positif", neutral: "neutre", negative: "negatif" } as const
    )[c.result],
    statusBeforeCall: c.oldProspectStatus
      ? fromServerStatus[c.oldProspectStatus]
      : null,
    statusAfterCall: fromServerStatus[c.newProspectStatus],
    importantNote: c.importantInfo || null,
    nextAction: c.nextAction,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}
function activity(a: ServerActivity): ProspectActivity {
  return {
    id: a.id,
    prospectId: a.prospectId!,
    type: a.type === "call" ? "appel" : "rendez_vous",
    title: a.title,
    date: a.startDate,
    time: a.startTime,
    mode: a.mode ?? "telephone",
    location: a.location,
    objective: a.description || null,
    status: activityStatus[a.status],
    createdById: a.userId,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  };
}
class ProspectDetailsService {
  async getDetails(id: string): Promise<ProspectDetailsPayload> {
    const [prospect, { data }] = await Promise.all([
      prospectService.getById(id),
      apiFetch<ServerTimeline>({
        path: `prospects/${encodeURIComponent(id)}/activities`,
      }),
    ]);
    const activities = data.activities
      .filter((a) => a.type === "call" || a.type === "appointment")
      .map(activity);
    for (const a of data.appointments)
      if (!data.activities.some((event) => event.appointmentId === a.id))
        activities.push({
          id: a.id,
          prospectId: a.prospectId,
          type: "rendez_vous",
          title: a.title ?? a.objective,
          date: a.date,
          time: a.time,
          mode:
            a.type === "video"
              ? "visio"
              : a.type === "phone"
                ? "telephone"
                : "presentiel",
          location: a.location,
          objective: a.objective,
          status: activityStatus[a.status],
          createdById: a.userId,
          createdAt: a.createdAt,
          updatedAt: a.updatedAt,
        });
    return {
      prospect,
      calls: data.calls.map(call),
      activities,
      properties: data.properties,
    };
  }
  async createCall(input: CreateCallInput): Promise<ProspectCall> {
    const result = await apiFetch<ServerCall>({
      path: `prospects/${encodeURIComponent(input.prospectId)}/calls`,
      method: "POST",
      body: {
        prospectId: input.prospectId,
        date: input.date,
        time: input.time,
        duration: input.duration,
        subject: input.subject,
        summary: input.summary ?? "",
        importantInfo: input.importantNote ?? "",
        nextAction: input.nextAction,
        result: { positif: "positive", neutre: "neutral", negatif: "negative" }[
          input.result
        ],
        oldProspectStatus: toServerStatus[input.statusAfterCall],
        newProspectStatus: toServerStatus[input.statusAfterCall],
      },
    });
    return call(result.data);
  }
  async createActivity(input: CreateActivityInput): Promise<ProspectActivity> {
    const result = await apiFetch<ServerActivity>({
      path: `prospects/${encodeURIComponent(input.prospectId)}/follow-ups`,
      method: "POST",
      body: {
        type: input.type === "appel" ? "call" : "appointment",
        title: input.title,
        date: input.date,
        time: input.time,
        mode: input.mode ?? "telephone",
        location: input.location ?? undefined,
        objective: input.objective ?? undefined,
      },
    });
    return activity(result.data);
  }
  async deleteCall(id: string): Promise<boolean> {
    await apiFetch({
      path: `calls/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
    return true;
  }
  async updateActivityStatus(
    id: string,
    status: ActivityStatus,
    prospectId?: string,
  ): Promise<ProspectActivity> {
    if (!prospectId)
      throw new Error("Prospect requis pour modifier une activité.");
    const mapped = {
      planifie: "scheduled",
      confirme: "confirmed",
      realise: "completed",
      manque: "missed",
      annule: "cancelled",
    }[status];
    return activity(
      (
        await apiFetch<ServerActivity>({
          path: `prospects/${encodeURIComponent(prospectId)}/follow-ups/${encodeURIComponent(id)}`,
          method: "PATCH",
          body: { status: mapped },
        })
      ).data,
    );
  }
  async deleteActivity(id: string, prospectId?: string): Promise<boolean> {
    await this.updateActivityStatus(id, "annule", prospectId);
    return true;
  }
}
export default new ProspectDetailsService();
