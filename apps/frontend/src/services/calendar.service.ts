import { apiFetch } from "../hooks/useFetchStore";
export interface StoredCalendarActivity {
  updatedAt: string;
  mode?: "telephone" | "visio" | "presentiel";
  id: string;
  type: string;
  title: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  status: string;
  prospectId: string | null;
  userId: string;
  prospectName: string;
  userName: string;
  location: string | null;
  automaticPlanId?: string;
}
export interface PlanningRules {
  planId: string;
  workStart: string;
  workEnd: string;
  breakStart: string;
  breakEnd: string;
  days: number[];
  callDuration: number;
  appointmentDuration: number;
  dailyLimit: number;
  timeZone: string;
}
export interface ProposedSlot {
  prospectId: string;
  type: "call" | "appointment";
  date: string;
  time: string;
  duration: number;
  title: string;
  reason: string;
}
export interface PlanningPreview {
  items: ProposedSlot[];
  names: Record<string, string>;
  remaining: { call: number; appointment: number };
  remainingFollowups: number;
  needed: { call: number; appointment: number };
  week: { startDate: string; endDate: string };
  timeZone: string;
  notes: string[];
}
export const calendarApi = {
  list: async (from: string, to: string) =>
    (
      await apiFetch<StoredCalendarActivity[]>({
        path: `calendar?dateFrom=${from}&dateTo=${to}`,
      })
    ).data,
  save: (body: unknown, id?: string) =>
    apiFetch({
      path: id ? `calendar/${id}` : "calendar",
      method: id ? "PATCH" : "POST",
      body,
    }),
  status: (id: string, status: string) =>
    apiFetch({
      path: `calendar/${id}/status`,
      method: "PATCH",
      body: { status },
    }),
  remove: (id: string) =>
    apiFetch({ path: `calendar/${id}`, method: "DELETE" }),
  preview: async (rules: PlanningRules) =>
    (
      await apiFetch<PlanningPreview>({
        path: "calendar/automatic/preview",
        method: "POST",
        body: rules,
      })
    ).data,
  apply: (rules: PlanningRules, items: ProposedSlot[]) =>
    apiFetch<{ created: number }>({
      path: "calendar/automatic/apply",
      method: "POST",
      body: { ...rules, items },
    }),
};
