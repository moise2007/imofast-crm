export type ProspectActivityType = "appel" | "rendez_vous";

export type ProspectActivityMode =
  | "telephone"
  | "visio"
  | "presentiel";

export type ProspectActivityStatus =
  | "planifie"
  | "confirme"
  | "realise"
  | "annule";

export interface ProspectActivity {
  id: string;

  prospectId: string;

  type: ProspectActivityType;
  title: string;

  date: string;
  time: string;

  mode: ProspectActivityMode;
  location: string | null;
  objective: string | null;

  status: ProspectActivityStatus;

  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProspectActivityInput {
  prospectId: string;

  type: ProspectActivityType;
  title: string;

  date: string;
  time: string;

  mode?: ProspectActivityMode;
  location?: string | null;
  objective?: string | null;

  status?: ProspectActivityStatus;
}

export type UpdateProspectActivityInput =
  Partial<CreateProspectActivityInput>;

export interface ProspectActivityListItem {
  id: string;
  prospectId: string;

  type: ProspectActivityType;
  title: string;

  date: string;
  time: string;

  mode: ProspectActivityMode;
  status: ProspectActivityStatus;

  createdAt: string;
}