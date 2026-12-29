import { desktopFlow } from "../services/desktop-client.service";
import { buildUrl } from "../core/api";
import { useSession } from "../store/auth.store";

import type { ApiFetchOptions, ApiResponse } from "../types/api.types";

// Helpers

async function readResponse<T>(response: Response): Promise<ApiResponse<T>> {
  try {
    return (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error("Réponse serveur invalide.");
  }
}

function formatError(message: string | string[] | undefined): string {
  if (Array.isArray(message)) return message.join(" · ");
  return message || "Une erreur est survenue.";
}

export async function apiFetch<T = unknown>(
  options: ApiFetchOptions,
): Promise<ApiResponse<T>> {
  const { path, method = "GET", body, authenticated = true, signal } = options;

  if (window.desktop?.client) {
    return authenticated
      ? desktopFlow.request<T>(options)
      : desktopFlow.publicRequest<T>(path, body);
  }
  const sendRequest = (): Promise<Response> => {
    const headers = new Headers({
      "Content-Type": "application/json",
      Accept: "application/json",
    });

    const token = useSession.getState().token;
    if (authenticated && token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(buildUrl(path), {
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  };

  let response = await sendRequest();
  if (
    response.status === 401 &&
    authenticated &&
    options.retryOnUnauthorized !== false
  ) {
    const { refreshAccessToken, getSessionGeneration } =
      await import("../services/auth/sessionManager.service");
    if (await refreshAccessToken(getSessionGeneration()))
      response = await sendRequest();
  }

  if (response.status === 401 && authenticated) {
    useSession.getState().clear();
    throw new Error("Votre session a expiré. Veuillez vous reconnecter.");
  }

  const result = await readResponse<T>(response);

  if (!response.ok || result.success === false) {
    throw new Error(formatError(result.message));
  }

  return result;
}
