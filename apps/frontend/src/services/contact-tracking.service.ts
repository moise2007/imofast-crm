import { apiFetch } from "../hooks/useFetchStore";
export type CallOutcome =
  | "interested"
  | "no_answer"
  | "callback"
  | "not_interested"
  | "converted"
  | "neutral";
export interface TrackedCall {
  id: string;
  prospectId: string;
  userId: string | null;
  prospectName: string;
  agencyName: string;
  prospectType: string;
  phone: string;
  location: string;
  userName: string;
  date: string;
  time: string;
  duration: number;
  summary: string;
  result: "positive" | "neutral" | "negative";
  outcome?: CallOutcome;
  direction?: "incoming" | "outgoing";
  newProspectStatus: string;
  nextContactAt: string | null;
  updatedAt: string;
  canEdit: boolean;
}
export interface PendingCall {
  id: string;
  prospectId: string;
  userId: string;
  prospectName: string;
  agencyName: string;
  prospectType: string;
  phone: string;
  location: string;
  userName: string;
  startDate: string;
  startTime: string;
  description: string;
  status: string;
  canEdit: boolean;
}
export interface TrackedAppointment {
  id: string;
  prospectId: string;
  userId: string;
  prospectName: string;
  phone: string;
  userName: string;
  activityId: string | null;
  title?: string;
  date: string;
  time: string;
  duration: number;
  type: "physical" | "video" | "phone";
  location: string;
  objective: string;
  additionalInfo: string;
  report?: string;
  status: "scheduled" | "confirmed" | "completed" | "missed" | "cancelled";
  updatedAt: string;
}
export const trackingApi = {
  async calls() {
    let page = 1,
      records: TrackedCall[] = [],
      pending: PendingCall[] = [];
    while (true) {
      const result = await apiFetch<{
        records: TrackedCall[];
        pending: PendingCall[];
      }>({ path: `calls/tracking?page=${page}&limit=100` });
      records.push(...result.data.records);
      if (page === 1) pending = result.data.pending;
      if (page >= (result.meta?.totalPages ?? 1)) break;
      page++;
    }
    return { records, pending };
  },
  recordCall: (body: unknown) =>
    apiFetch<{ id: string; prospectId: string }>({
      path: "calls",
      method: "POST",
      body,
    }),
  updateCall: (id: string, outcome: CallOutcome, expectedUpdatedAt: string) =>
    apiFetch({
      path: `calls/${id}`,
      method: "PATCH",
      body: { outcome, expectedUpdatedAt },
    }),
  updateCallNotes: (id: string, summary: string, expectedUpdatedAt: string) =>
    apiFetch({
      path: `calls/${id}`,
      method: "PATCH",
      body: { summary, expectedUpdatedAt },
    }),
  async appointments() {
    let page = 1,
      rows: TrackedAppointment[] = [];
    while (true) {
      const result = await apiFetch<TrackedAppointment[]>({
        path: `appointments?page=${page}&limit=100&sortOrder=desc`,
      });
      rows.push(...result.data);
      if (page >= (result.meta?.totalPages ?? 1)) break;
      page++;
    }
    return rows;
  },
  saveAppointment: (body: unknown, id?: string) =>
    apiFetch({
      path: id ? `appointments/${id}` : "appointments",
      method: id ? "PATCH" : "POST",
      body,
    }),
  appointmentStatus: (id: string, status: string, expectedUpdatedAt?: string) =>
    apiFetch({
      path: `appointments/${id}/status`,
      method: "PATCH",
      body: { status, ...(expectedUpdatedAt ? { expectedUpdatedAt } : {}) },
    }),
  removeAppointment: (id: string) =>
    apiFetch({ path: `appointments/${id}`, method: "DELETE" }),
};
