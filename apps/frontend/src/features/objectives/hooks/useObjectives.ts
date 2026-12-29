import { useMemo, useEffect, useState } from "react";

import { useObjectivesStore } from "../../../store/objectives.store";

import {
  loadWeeklyPlans,
  getPlanByOffset,
  getPlanningHistory,
  getWeeklySummary,
  saveWeeklyPlan,
  getDefaultObjectives,
} from "../../../services/objectives.service";

import { getWeekDates } from "../utils/objectives.utils";

import type { Objective } from "../types/objectives.types";

export function useObjectives() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const load = () => { void loadWeeklyPlans().then(()=>{if(active)setError('');}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);}); };
    load(); window.addEventListener('imofast:synced', load);
    return () => {active=false; window.removeEventListener('imofast:synced', load);};
  }, []);
  const plans = useObjectivesStore((state) => state.plans);

  const selectedOffset = useObjectivesStore(
    (state) => state.selectedOffset,
  );

  const modalMode = useObjectivesStore(
    (state) => state.modalMode,
  );

  const setSelectedOffset = useObjectivesStore(
    (state) => state.setSelectedOffset,
  );

  const setModalMode = useObjectivesStore(
    (state) => state.setModalMode,
  );

  const selectedWeek = useMemo(
    () => getPlanByOffset(selectedOffset),
    [plans, selectedOffset],
  );

  const selectedWeekDates = useMemo(
    () => getWeekDates(selectedOffset),
    [selectedOffset],
  );

  const objectives = selectedWeek?.objectives ?? [];

  const summary = useMemo(
    () => getWeeklySummary(objectives),
    [objectives],
  );

  const history = useMemo(
    () => getPlanningHistory(),
    [plans],
  );

  const isLocked = selectedOffset <= 0;

  const isFuture = selectedOffset > 0;

  function goToPreviousWeek() {
    setSelectedOffset(selectedOffset - 1);
  }

  function goToNextWeek() {
    setSelectedOffset(selectedOffset + 1);
  }

  function goToCurrentWeek() {
    setSelectedOffset(0);
  }

  function openPlanningModal() {
    if (isLocked) return;

    setModalMode(selectedWeek ? "edit" : "create");
  }

  function closePlanningModal() {
    setModalMode(null);
  }

  async function submitPlan(newObjectives: Objective[]): Promise<boolean> {
    if (isLocked) return false;

    return saveWeeklyPlan(
      selectedOffset,
      newObjectives,
    );
  }

  function createNewPlanning() {
    if (isLocked) return;

    setModalMode("create");
  }

  function selectWeek(offset: number) {
    setSelectedOffset(offset);
    setModalMode(null);
  }

  const initialModalObjectives = selectedWeek
    ? selectedWeek.objectives
    : getDefaultObjectives();

  return {
    loading, error, plans,

    selectedOffset,
    selectedWeek,
    selectedWeekDates,

    objectives,
    summary,

    history,

    isLocked,
    isFuture,

    modalMode,
    initialModalObjectives,

    goToPreviousWeek,
    goToNextWeek,
    goToCurrentWeek,

    openPlanningModal,
    closePlanningModal,
    submitPlan,
    createNewPlanning,
    selectWeek,
  };
}