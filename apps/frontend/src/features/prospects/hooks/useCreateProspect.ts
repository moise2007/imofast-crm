import { useCallback, useState } from "react";

import prospectService from "../../../services/prospect.service";

import type {
  CreateProspectInput,
  Prospect,
  ProspectGender,
  ProspectPriority,
  ProspectSource,
  ProspectType,
  ProspectPropertyType,
} from "../../../types/prospects";

// -----------------------------------------
// Helpers de lecture du formulaire
// -----------------------------------------

function readText(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readOptionalText(data: FormData, key: string): string | null {
  return readText(data, key) || null;
}

function readOptionalInt(data: FormData, key: string): number | null {
  const raw = readText(data, key);
  if (!raw) return null;

  const parsed = Number(raw);
  if (!Number.isInteger(parsed))
    throw new Error(`La valeur de ${key} doit être un entier.`);
  return parsed;
}

// -----------------------------------------
// Conversion + validation
// -----------------------------------------

/**
 * Transforme les données du formulaire en CreateProspectInput.
 * Lance une Error avec un message lisible si une donnée est invalide.
 */
export function buildCreateProspectInput(data: FormData): CreateProspectInput {
  const nom = readText(data, "nom");
  const prenom = readText(data, "prenom");
  const nomAgence = readOptionalText(data, "nomAgence");

  const telephone = readText(data, "telephone");
  const pays = readText(data, "pays");
  const region = readText(data, "region") ?? "Centre";
  const ville = readText(data, "ville") ?? "Yaoundé";
  const source = readText(data, "source");
  const type = readText(data, "type");

  // Champs obligatoires
  if (!nom && !prenom && !nomAgence) {
    throw new Error(
      "Renseignez au moins un nom, un prénom ou un nom d'agence.",
    );
  }
  if (!telephone) throw new Error("Le téléphone principal est obligatoire.");
  if (!pays) throw new Error("Le pays est obligatoire.");
  if (!region) throw new Error("La région est obligatoire.");
  if (!ville) throw new Error("La ville est obligatoire.");
  if (!source) throw new Error("La source d'acquisition est obligatoire.");
  if (!type) throw new Error("Le type de prospect est obligatoire.");

  // Champs numériques
  const age = readOptionalInt(data, "age");
  if (age !== null && (age < 0 || age > 120)) {
    throw new Error("L'âge doit être compris entre 0 et 120.");
  }

  const nombreBiens = readOptionalInt(data, "nombreBiens") ?? 0;
  if (nombreBiens < 0) {
    throw new Error("Le nombre de biens ne peut pas être négatif.");
  }

  // E-mail (format simple)
  const email = readOptionalText(data, "email");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error("L'adresse e-mail n'est pas valide.");
  }

  return {
    nom,
    prenom,
    nomAgence,

    sexe: readOptionalText(data, "sexe") as ProspectGender | null,
    age,

    telephone,
    telephoneSecondaire: readOptionalText(data, "telephoneSecondaire"),
    email,

    pays,
    region,
    ville,
    quartier: readOptionalText(data, "quartier"),
    adresse: readOptionalText(data, "adresse"),

    source: source as ProspectSource,
    type: type as ProspectType,
    priorite: (readText(data, "priorite") || "medium") as ProspectPriority,

    besoin: readOptionalText(data, "besoin"),

    nombreBiens,
    typesBiens: data
      .getAll("typesBiens")
      .filter(
        (v): v is ProspectPropertyType =>
          typeof v === "string" &&
          ["logement", "bureau", "boutique", "terrain", "autre"].includes(v),
      ),
    ...(data.has("assignedToId")
      ? { assignedToId: readOptionalText(data, "assignedToId") }
      : {}),
  };
}

// -----------------------------------------
// Hook
// -----------------------------------------

export function useCreateProspect() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createProspect = useCallback(
    async (data: FormData): Promise<Prospect | null> => {
      setError(null);

      let input: CreateProspectInput;

      try {
        input = buildCreateProspectInput(data);
      } catch (validationError) {
        setError(
          validationError instanceof Error
            ? validationError.message
            : "Formulaire invalide.",
        );
        return null;
      }

      setIsSubmitting(true);

      try {
        return await prospectService.create(input);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Impossible de créer le prospect.",
        );
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [],
  );

  const resetError = useCallback(() => setError(null), []);

  return {
    createProspect,
    isSubmitting,
    error,
    resetError,
  };
}
