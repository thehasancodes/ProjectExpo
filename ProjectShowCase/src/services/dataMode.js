const configuredMode =
  typeof import.meta.env === "object"
    ? import.meta.env.VITE_DATA_MODE?.trim().toLowerCase()
    : "";

const apiBaseUrl =
  typeof import.meta.env === "object"
    ? import.meta.env.VITE_API_BASE_URL?.trim()
    : "";

const requestedApiMode =
  configuredMode === "api" ||
  configuredMode === "live" ||
  configuredMode === "backend";

// API adapters remain opt-in. A mode name alone must not turn demo data off.
export const dataMode = requestedApiMode && apiBaseUrl ? "api" : "demo";

export const isApiMode = dataMode === "api";

// An explicit error avoids silently presenting demo data as a live API result.
export function assertDemoMode() {
  if (dataMode !== "demo") {
    throw new Error(
      "API mode is not connected yet. Keep VITE_DATA_MODE=demo until the backend contract and API adapters are implemented.",
    );
  }
}
