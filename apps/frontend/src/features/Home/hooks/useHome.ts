import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../../../store/auth.store";
import { useUserStore } from "../../../store/user.store";
import {
  accessService,
  hasPendingRegistration,
  restoreDesktopSession,
} from "../../../services/auth.service";
import { useInternetStatus } from "../../../hooks/useInternetStatus";
import { buildUrl } from "../../../core/api";

export type HomeStep = {
  text: string;
  complete: boolean;
  countProgress: boolean;
};
const initialSteps: HomeStep[] = [
  {
    text: "Vérification du service ImoFast",
    complete: false,
    countProgress: true,
  },
  {
    text: "Vérification de la session utilisateur",
    complete: false,
    countProgress: true,
  },
];
export function useHome() {
  const [steps, setSteps] = useState(initialSteps);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const currentUser = useUserStore((s) => s.currentUser);
  const internetStatus = useInternetStatus();
  const navigate = useNavigate();
  const active = useRef(false);
  const initialize = useCallback(async () => {
    if (active.current) return;
    active.current = true;
    setIsLoading(true);
    setError(null);
    setSteps(initialSteps);
    try {
      const current = useSession.getState();
      if (current.ready && current.token) {
        navigate(
          !current.user?.isApproved
            ? "/wait-approved"
            : current.unlocked
              ? "/dashboard"
              : "/code-access",
          { replace: true },
        );
        return;
      }
      if (window.desktop?.client) {
        const session = await restoreDesktopSession();
        navigate(
          session?.authenticated
            ? session.pending
              ? "/wait-approved"
              : "/code-access"
            : "/auth",
          { replace: true },
        );
        setSteps((s) => s.map((step) => ({ ...step, complete: true })));
        return;
      }
      useSession.getState().markReady();
      const response = await fetch(buildUrl("health"), {
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok)
        throw new Error("Le service ImoFast est indisponible. Réessayez.");
      setSteps((s) =>
        s.map((step, i) => (i === 0 ? { ...step, complete: true } : step)),
      );
      if (useSession.getState().token) {
        const user = await accessService.me();
        useUserStore.getState().setCurrentUser(user);
        navigate("/code-access", { replace: true });
      } else
        navigate(hasPendingRegistration() ? "/wait-approved" : "/auth", {
          replace: true,
        });
      setSteps((s) => s.map((step) => ({ ...step, complete: true })));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Impossible de démarrer ImoFast.",
      );
    } finally {
      active.current = false;
      setIsLoading(false);
    }
  }, [navigate]);
  useEffect(() => {
    void initialize();
  }, [initialize]);
  const progress = Math.round(
    (steps.filter((s) => s.complete).length / steps.length) * 100,
  );
  return {
    steps,
    progress,
    isLoading,
    error,
    currentUser,
    isOnline: internetStatus === "online",
    isOffline: internetStatus === "offline",
    internetStatus,
    initialize,
  };
}
