import {
  ProspectGender,
  ProspectPriority,
  ProspectPropertyType,
  ProspectSource,
  ProspectStatus,
  ProspectType,
} from "./prospect.enums.js";

/**
 * Informations personnelles et professionnelles
 * d'un prospect.
 */
export interface ProspectHistoryEntry {
  id: string;
  date: string;
  userName: string;
  action: string;
  details?: string;
}
export interface Prospect {
  history?: ProspectHistoryEntry[];
  id: string;

  // Identité
  nom: string;
  prenom: string;
  nomAgence: string | null;
  sexe: ProspectGender | null;
  age: number | null;

  // Coordonnées
  telephone: string;
  telephoneSecondaire: string | null;
  email: string | null;

  // Localisation
  pays: string;
  region: string;
  ville: string;
  quartier: string | null;
  adresse: string | null;

  // Informations commerciales
  source: ProspectSource;
  type: ProspectType;
  priorite: ProspectPriority;
  statut: ProspectStatus;
  besoin: string | null;

  // Informations immobilières
  nombreBiens: number;
  typesBiens: ProspectPropertyType[];

  // Suivi
  dernierContact: string | null;
  prochainContact: string | null;

  // Gestion interne
  createdById: string | null;
  assignedToId: string | null;

  // Dates système
  createdAt: string;
  updatedAt: string;
}

/**
 * Données nécessaires à la création
 * d'un prospect.
 */
export interface CreateProspectInput {
  statut?: ProspectStatus;
  nom: string;
  prenom: string;
  nomAgence?: string | null;

  sexe?: ProspectGender | null;
  age?: number | null;

  telephone: string;
  telephoneSecondaire?: string | null;
  email?: string | null;

  pays: string;
  region: string;
  ville: string;
  quartier?: string | null;
  adresse?: string | null;

  source: ProspectSource;
  type: ProspectType;
  priorite?: ProspectPriority;

  besoin?: string | null;

  nombreBiens?: number;
  typesBiens?: ProspectPropertyType[];

  assignedToId?: string | null;
}

/**
 * Données nécessaires à la modification
 * d'un prospect.
 */
export type UpdateProspectInput = Partial<CreateProspectInput>;

/**
 * Données nécessaires au changement de statut.
 */
export interface UpdateProspectStatusInput {
  statut: ProspectStatus;
}

/**
 * Données nécessaires au changement de priorité.
 */
export interface UpdateProspectPriorityInput {
  priorite: ProspectPriority;
}

/**
 * Élément destiné à l'affichage dans la liste.
 */
export interface ProspectListItem {
  id: string;
  nom: string;
  prenom: string;
  nomAgence: string | null;

  telephone: string;
  email: string | null;

  type: ProspectType;
  statut: ProspectStatus;
  priorite: ProspectPriority;

  ville: string;
  quartier: string | null;

  nombreBiens: number;
  dernierContact: string | null;
  prochainContact: string | null;

  createdAt: string;
}

/**
 * Informations complémentaires destinées
 * à la page de détails.
 */
export interface ProspectDetails extends Prospect {
  // Extension possible lorsque les modules
  // d'appels et d'activités seront intégrés.
}
