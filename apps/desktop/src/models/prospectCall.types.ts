export type ProspectCallResult = "positif" | "neutre" | "negatif";

export type ProspectCallStatusAfter =
  | "nouveau"
  | "en_cours"
  | "reticent"
  | "conclu";

export interface ProspectCall {
  id: string;

  prospectId: string;
  userId: string | null;

  date: string;
  time: string;
  duration: number;

  subject: string;
  summary: string;

  result: ProspectCallResult;
  statusAfterCall: ProspectCallStatusAfter;

  importantNote: string | null;
  nextAction: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface CreateProspectCallInput {
  prospectId: string;
  userId?: string | null;

  date: string;
  time: string;
  duration?: number;

  subject: string;
  summary?: string;

  result: ProspectCallResult;
  statusAfterCall: ProspectCallStatusAfter;

  importantNote?: string | null;
  nextAction?: string | null;
}

export type UpdateProspectCallInput = Partial<CreateProspectCallInput>;

export interface ProspectCallListItem {
  id: string;
  prospectId: string;
  userId: string | null;

  date: string;
  time: string;
  duration: number;

  subject: string;
  result: ProspectCallResult;
  statusAfterCall: ProspectCallStatusAfter;

  createdAt: string;
}