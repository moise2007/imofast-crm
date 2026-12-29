import { useState } from "react";

import type { Objective } from "../types/objectives.types";

import { getDefaultObjectives } from "../../../services/objectives.service";

export function useWeeklyPlanning(
  initialObjectives: Objective[],
  onSave: (objectives: Objective[]) => Promise<boolean>,
) {
  const [objectives, setObjectives] = useState<Objective[]>(
    () => initialObjectives.map((item) => ({ ...item })),
  );

  function updateTarget(id: string, value: string) {
    const target = Math.max(0, Number(value) || 0);

    setObjectives((current) =>
      current.map((objective) =>
        objective.id === id
          ? { ...objective, target }
          : objective,
      ),
    );
  }

  function toggleObjective(id: string) {
    setObjectives((current) =>
      current.map((objective) => {
        if (objective.id !== id) return objective;

        const template = getDefaultObjectives().find(
          (item) => item.category === objective.category,
        );

        return {
          ...objective,
          target:
            objective.target > 0
              ? 0
              : template?.target ?? 1,
        };
      }),
    );
  }

  function resetObjectives() {
    setObjectives(getDefaultObjectives());
  }

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    if (saving) return false;
    setSaving(true); setError('');
    const selectedObjectives = objectives.filter(
      (objective) => objective.target > 0,
    );

    try { return await onSave(selectedObjectives); }
    catch (e) {setError(e instanceof Error ? e.message : 'Enregistrement impossible'); return false;}
    finally {setSaving(false);}
  }

  return {
    saving, error, objectives,
    updateTarget,
    toggleObjective,
    resetObjectives,
    save,
  };
}