import { useSession, getSessionGeneration } from "../../store/auth.store";
import { buildUrl } from "../../core/api";
export {
  getSessionGeneration,
  increaseSessionGeneration as invalidateSessionGeneration,
} from "../../store/auth.store";
let refreshing: Promise<boolean> | undefined;
export async function refreshAccessToken(
  expectedGeneration: number,
): Promise<boolean> {
  if (refreshing) return refreshing;
  const token = useSession.getState().refreshToken;
  if (!token) return false;
  refreshing = (async () => {
    try {
      const response = await fetch(buildUrl("auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: token }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) return false;
      const result = await response.json();
      if (expectedGeneration !== getSessionGeneration()) return false;
      useSession
        .getState()
        .setTokens(result.data.accessToken, result.data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = undefined;
    }
  })();
  return refreshing;
}
