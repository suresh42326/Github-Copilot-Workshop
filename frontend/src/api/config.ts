const fallbackBaseUrl = "http://127.0.0.1:8000";

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (!configured) {
    return fallbackBaseUrl;
  }

  return configured.endsWith("/") ? configured.slice(0, -1) : configured;
}