export interface Activite {
  id: number;
  idPublic: string;
  lastActivity: string;
}

export interface CreateActiviteInput {
  idPublic: string;
  lastActivity: string;
}

export type UpdateActiviteInput = Partial<
  Pick<CreateActiviteInput, "lastActivity">
>;