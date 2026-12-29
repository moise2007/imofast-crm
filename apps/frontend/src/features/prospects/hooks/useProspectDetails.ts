import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSnackBarStore } from "../../../store/snackbarStore";
import type { ActivityStatus } from "../../../types/prospects/prospect-details";
import { useParams } from "react-router-dom";

import prospectService from "../../../services/prospect.service";
import prospectDetailsService from "../../../services/prospect-details.service";

import type {
  Prospect,
  ProspectStatus,
  ProspectType,
  UpdateProspectInput,
} from "../../../types/prospects";
import type {
  CreateActivityInput,
  CreateCallInput,
  ProspectActivity,
  ProspectCall,
  ProspectDetailsPayload,
} from "../../../types/prospects/prospect-details";

// -----------------------------------------
// Types exposés à la page
// -----------------------------------------

export type CallHistory = ProspectCall;
export type UpcomingActivity = ProspectActivity;

export type NewCallValues = Omit<CreateCallInput, "prospectId">;
export type NewActivityValues = Omit<CreateActivityInput, "prospectId">;

export interface ProspectView {
  id: string;
  name: string;
  type: ProspectType;
  typeLabel: string;
  phone: string;
  email: string;
  neighborhood: string;
  address: string;
  status: ProspectStatus;
  propertyCount: number;
  propertyTypes: string[];
  createdAt: string; // YYYY-MM-DD
  notes: string;
  /** Données brutes, utiles pour pré-remplir le formulaire de modification. */
  raw: Prospect;
}

// -----------------------------------------
// Libellés
// -----------------------------------------

const TYPE_LABELS: Record<ProspectType, string> = {
  individual: "Particulier",
  agency: "Agence immobilière",
  landlord: "Bailleur",
  investor: "Investisseur",
  business: "Entreprise",
  other: "Autre",
};

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  logement: "Logement",
  bureau: "Bureau",
  boutique: "Boutique",
  terrain: "Terrain",
  autre: "Autre",
};

// -----------------------------------------
// Conversion Prospect -> vue
// -----------------------------------------

function toView(prospect: Prospect): ProspectView {
  const name =
    prospect.type === "agency" && prospect.nomAgence?.trim()
      ? prospect.nomAgence
      : `${prospect.prenom} ${prospect.nom}`.trim() ||
        prospect.nomAgence ||
        "Prospect sans nom";

  const address = [
    prospect.adresse,
    prospect.quartier,
    prospect.ville,
    prospect.region,
    prospect.pays,
  ]
    .filter(Boolean)
    .join(", ");

  return {
    id: prospect.id,
    name,
    type: prospect.type,
    typeLabel: TYPE_LABELS[prospect.type] ?? "Autre",
    phone: prospect.telephone,
    email: prospect.email ?? "",
    neighborhood: prospect.quartier ?? "",
    address,
    status: prospect.statut,
    propertyCount: prospect.nombreBiens,
    propertyTypes: prospect.typesBiens.map(
      (type) => PROPERTY_TYPE_LABELS[type] ?? type,
    ),
    createdAt: prospect.createdAt.slice(0, 10),
    notes: prospect.besoin ?? "",
    raw: prospect,
  };
}

// -----------------------------------------
// Hook
// -----------------------------------------

export function useProspectDetails() {
  const { id } = useParams<{ id: string }>();

  const generation = useRef(0);
  const [updatingActivity, setUpdatingActivity] = useState<string | null>(null);
  const [data, setData] = useState<ProspectDetailsPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ---------------------------------------
  // Chargement
  // ---------------------------------------

  const load = useCallback(
    async (showLoader = true) => {
      if (!id) {
        setData(null);
        setIsLoading(false);
        return;
      }

      const current = ++generation.current;
      if (showLoader) setIsLoading(true);
      setError(null);

      try {
        const result = await prospectDetailsService.getDetails(id);
        if (current === generation.current) setData(result);
      } catch (err) {
        if (current !== generation.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Impossible de charger le prospect.",
        );
      } finally {
        if (current === generation.current) setIsLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    let active = true;

    const run = async () => {
      if (!active) return;
      await load(true);
    };

    void run();

    return () => {
      active = false;
      generation.current++;
    };
  }, [load]);

  // ---------------------------------------
  // Données dérivées
  // ---------------------------------------

  const prospect = useMemo(() => (data ? toView(data.prospect) : null), [data]);

  const callHistory = useMemo(() => data?.calls ?? [], [data]);

  // Seules les activités encore à venir sont listées
  const activities = useMemo(
    () =>
      (data?.activities ?? []).filter(
        (activity) =>
          activity.status === "planifie" || activity.status === "confirme",
      ),
    [data],
  );

  const statistics = useMemo(() => {
    const successfulCalls = callHistory.filter(
      (call) => call.result === "positif",
    ).length;

    const totalDuration = callHistory.reduce(
      (total, call) => total + call.duration,
      0,
    );

    return {
      totalCalls: callHistory.length,
      successfulCalls,
      totalDuration,
      upcomingCalls: activities.filter((a) => a.type === "appel").length,
      upcomingAppointments: activities.filter((a) => a.type === "rendez_vous")
        .length,
    };
  }, [callHistory, activities]);

  // ---------------------------------------
  // Actions (lancent une erreur que la page affiche)
  // ---------------------------------------

  const updateProspect = useCallback(
    async (input: UpdateProspectInput) => {
      if (!id) return;
      await prospectService.update(id, input);
      await load(false);
    },
    [id, load],
  );

  const deleteProspect = useCallback(async () => {
    if (!id) return false;
    return prospectService.delete(id);
  }, [id]);

  const addCall = useCallback(
    async (values: NewCallValues) => {
      if (!id) return;
      await prospectDetailsService.createCall({ ...values, prospectId: id });
      await load(false);
    },
    [id, load],
  );

  const scheduleActivity = useCallback(
    async (values: NewActivityValues) => {
      if (!id) return;
      await prospectDetailsService.createActivity({
        ...values,
        prospectId: id,
      });
      await load(false);
    },
    [id, load],
  );

  const changeActivityStatus = async (
    activityId: string,
    status: ActivityStatus,
  ) => {
    if (!id || updatingActivity) return;
    setUpdatingActivity(activityId);
    try {
      await prospectDetailsService.updateActivityStatus(activityId, status, id);
      await load(false);
    } catch (error) {
      useSnackBarStore
        .getState()
        .add({
          type: "error",
          title: "Modification impossible",
          description: error instanceof Error ? error.message : "Réessayez.",
          duree: 6000,
        });
    } finally {
      setUpdatingActivity(null);
    }
  };

  // ---------------------------------------
  // Retour
  // ---------------------------------------

  return {
    prospect,
    callHistory,
    activities,
    statistics,

    isLoading,
    error,
    notFound: !isLoading && !error && !prospect,

    refresh: () => load(false),
    updateProspect,
    deleteProspect,
    addCall,
    scheduleActivity,
    changeActivityStatus,
    updatingActivity,
    properties: data?.properties ?? [],
  };
}
