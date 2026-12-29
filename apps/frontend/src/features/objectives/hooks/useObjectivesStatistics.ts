import { useMemo } from "react";

import { useObjectivesStore } from "../../../store/objectives.store";

import {
  getGlobalStatistics,
  getHistoryStatistics,
} from "../../../services/objectives.service";

export function useObjectivesStatistics() {
  const monthlyProgress = useObjectivesStore(
    (state) => state.monthlyProgress,
  );

  const plans = useObjectivesStore(
    (state) => state.plans,
  );

  const statistics = useMemo(
    () => getGlobalStatistics(),
    [monthlyProgress],
  );

  const historyStatistics = useMemo(
    () => getHistoryStatistics(),
    [plans],
  );

  return {
    monthlyProgress,

    ...statistics,

    ...historyStatistics,
  };
}