const configuredMode =
  typeof import.meta.env === "object"
    ? import.meta.env.VITE_DATA_MODE?.trim().toLowerCase()
    : "";

export const dataMode = configuredMode || "demo";

// An explicit error avoids silently presenting demo data as a live API result.
export function assertDemoMode() {
  if (dataMode !== "demo") {
    throw new Error(
      "API mode is not connected yet. Keep VITE_DATA_MODE=demo until the backend contract and API adapters are implemented.",
    );
  }
}
