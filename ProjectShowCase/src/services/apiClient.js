const API_BASE_URL =
  typeof import.meta.env === "object"
    ? import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "")
    : "";

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export class ApiRequestError extends Error {
  constructor(message, { status, details } = {}) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.details = details;
  }
}

let accessTokenMemory = "";
let refreshInFlight = null;

export function getAccessToken() {
  return accessTokenMemory;
}

export function setAccessToken(accessToken) {
  accessTokenMemory = typeof accessToken === "string" ? accessToken : "";
}

function refreshAccessToken() {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { Origin: window.location.origin },
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) return "";
      const payload = await response.json();
      const token = payload?.data?.accessToken || payload?.accessToken || "";
      if (token) setAccessToken(token);
      return token;
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

function getErrorMessage(payload, statusText) {
  if (payload && typeof payload === "object" && typeof payload.message === "string") {
    return payload.message;
  }
  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }
  return statusText || "The server could not complete the request.";
}

// Keep URL paths and payload mapping in feature services; backend routes are
// intentionally not guessed until the API contract is provided.
export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error("Set VITE_API_BASE_URL before making API requests.");
  }
  if (typeof path !== "string" || !path.trim() || /^https?:\/\//i.test(path)) {
    throw new Error("API requests require a non-empty relative path.");
  }

  const { body, headers: requestHeaders, authenticated, retryOnUnauthorized = true, ...fetchOptions } = options;
  // API GET responses must not be silently revalidated to a body-less 304;
  // this client expects JSON for successful non-empty responses.
  fetchOptions.cache ??= "no-store";
  const headers = new Headers(requestHeaders);
  let requestBody = body;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    headers.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  if (authenticated) {
    const accessToken = getAccessToken();
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const makeRequest = () => fetch(
    `${API_BASE_URL}/${path.replace(/^\/+/, "")}`,
    {
      ...fetchOptions,
      headers,
      credentials: "include",
      ...(requestBody === undefined ? {} : { body: requestBody }),
    },
  );
  let response = await makeRequest();

  if (response.status === 401 && authenticated && retryOnUnauthorized) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      headers.set("Authorization", `Bearer ${refreshedToken}`);
      response = await makeRequest();
    }
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    throw new ApiRequestError(getErrorMessage(payload, response.statusText), {
      status: response.status,
      details: payload,
    });
  }

  return payload;
}
