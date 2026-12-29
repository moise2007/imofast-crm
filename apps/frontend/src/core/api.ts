
export const API_CONFIG = {
  BASE_URL: (import.meta.env.VITE_API_URL || "http://127.0.0.1:4310/api").replace(/\/+$/, ""),
  DEFAULT_LANGUAGE: "fr-FR",
  TIMEOUT: 30000,
} as const;


export function buildUrl(path: string): string {
  const base = API_CONFIG.BASE_URL.replace(/\/+$/, "");
  const cleanPath = path.replace(/^\/+/, "");

  return `${base}/${cleanPath}`;
}