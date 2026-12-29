/**
 * Type de prospect.
 */
export const ProspectType = {
  INDIVIDUAL: "individual",
  AGENCY: "agency",
  LANDLORD: "landlord",
  INVESTOR: "investor",
  BUSINESS: "business",
  OTHER: "other",
} as const;

export type ProspectType =
  (typeof ProspectType)[keyof typeof ProspectType];

/**
 * Statut commercial du prospect.
 * (La valeur "all" n'existe que comme filtre d'interface.)
 */
export const ProspectStatus = {
  NEW: "nouveau",
  IN_PROGRESS: "en_cours",
  RELUCTANT: "reticent",
  CONVERTED: "conclu",
} as const;

export type ProspectStatus =
  (typeof ProspectStatus)[keyof typeof ProspectStatus];

/**
 * Niveau de priorité.
 */
export const ProspectPriority = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
} as const;

export type ProspectPriority =
  (typeof ProspectPriority)[keyof typeof ProspectPriority];

/**
 * Origine du prospect.
 */
export const ProspectSource = {
  FIELD: "terrain",
  SOCIAL_MEDIA: "social_media",
  OTHER: "other",
} as const;

export type ProspectSource =
  (typeof ProspectSource)[keyof typeof ProspectSource];

/**
 * Sexe du prospect.
 */
export const ProspectGender = {
  MALE: "male",
  FEMALE: "female",
  OTHER: "other",
} as const;

export type ProspectGender =
  (typeof ProspectGender)[keyof typeof ProspectGender];

/**
 * Catégories de biens immobiliers.
 */
export const ProspectPropertyType = {
  HOUSING: "logement",
  OFFICE: "bureau",
  SHOP: "boutique",
  LAND: "terrain",
  OTHER: "autre",
} as const;

export type ProspectPropertyType =
  (typeof ProspectPropertyType)[keyof typeof ProspectPropertyType];