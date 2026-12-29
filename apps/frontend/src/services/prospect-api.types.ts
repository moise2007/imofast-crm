import type {
  ProspectType,
  ProspectPriority,
  ProspectSource,
  ProspectGender,
} from "../types/prospects";
export type ServerProspectStatus =
  "new" | "in_progress" | "reluctant" | "closed";
export interface ServerProspect {
  history?: import("../types/prospects/prospect.model").ProspectHistoryEntry[];
  id: string;
  type: ProspectType;
  firstName: string;
  lastName: string;
  agencyName?: string | null;
  phone: string;
  secondaryPhone?: string | null;
  email: string;
  country?: string;
  region?: string;
  city?: string;
  neighborhood: string;
  address: string;
  gender?: ProspectGender | null;
  age?: number | null;
  priority?: ProspectPriority;
  source?: ProspectSource;
  status: ServerProspectStatus;
  propertyCount: number;
  propertyTypes: string[];
  notes: string;
  lastContactAt: string | null;
  nextContactAt: string | null;
  createdById?: string | null;
  assignedUserId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface ServerCall {
  id: string;
  prospectId: string;
  userId: string | null;
  date: string;
  time: string;
  duration: number;
  subject: string;
  summary: string;
  result: "positive" | "neutral" | "negative";
  oldProspectStatus?: ServerProspectStatus | null;
  newProspectStatus: ServerProspectStatus;
  importantInfo: string;
  nextAction: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface ServerActivity {
  id: string;
  userId: string;
  prospectId: string | null;
  type: string;
  title: string;
  description: string;
  startDate: string;
  startTime: string;
  mode?: "telephone" | "visio" | "presentiel";
  location: string | null;
  appointmentId?: string | null;
  status: "scheduled" | "confirmed" | "completed" | "missed" | "cancelled";
  createdAt: string;
  updatedAt: string;
}
export interface ServerAppointment {
  id: string;
  prospectId: string;
  userId: string;
  title?: string;
  objective: string;
  additionalInfo: string;
  date: string;
  time: string;
  type: "physical" | "video" | "phone";
  location: string;
  status: ServerActivity["status"];
  createdAt: string;
  updatedAt: string;
}
export interface ServerTimeline {
  calls: ServerCall[];
  activities: ServerActivity[];
  appointments: ServerAppointment[];
  properties: {
    id: string;
    type: string;
    description: string;
    price: number;
    currency: string;
    status: string;
  }[];
}
