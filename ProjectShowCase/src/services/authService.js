import { demoAccounts } from "../demo/accounts.js";
import { assertDemoMode, isApiMode } from "./dataMode.js";
import { apiRequest, getApiBaseUrl, setAccessToken } from "./apiClient.js";

// Accounts + session data layer (localStorage).
const ACCOUNTS_KEY = "ps_accounts";
const SESSION_KEY = "ps_auth_user";

export function startGoogleLogin(nextPath = "/projects") {
  if (!isApiMode) throw new Error("Enable API mode and set VITE_API_BASE_URL to use Google sign-in.");
  sessionStorage.setItem("ps_auth_next", ["/uploads", "/profile", "/notifications", "/admin/dashboard"].includes(nextPath) ? nextPath : "/projects");
  window.location.assign(`${getApiBaseUrl()}/auth/google/login`);
}

function readList(key) {
  const value = localStorage.getItem(key);
  if (!value) return [];
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed))
    throw new Error(`Saved data for ${key} is invalid.`);
  return parsed;
}

export function getAccounts() {
  assertDemoMode();
  const accounts = readList(ACCOUNTS_KEY);
  demoAccounts.forEach((demo) => {
    if (
      !accounts.some((account) => account.email.toLowerCase() === demo.email)
    ) {
      accounts.push(demo);
    }
  });
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  return accounts;
}

export function getSession() {
  if (isApiMode) {
    const value = localStorage.getItem(SESSION_KEY);
    return value ? JSON.parse(value) : null;
  }
  assertDemoMode();
  const value = localStorage.getItem(SESSION_KEY);
  return value ? JSON.parse(value) : null;
}

export async function signIn(email, password, role) {
  if (isApiMode) {
    const payload = await apiRequest("auth/login", {
      method: "POST",
      body: { email: email.trim().toLowerCase(), password },
    });
    const data = payload?.data || payload;
    const accessToken = data?.accessToken;
    const user = data?.user;
    if (!accessToken || !user) throw new Error("The login response did not include a valid session.");
    setAccessToken(accessToken);
    const session = { ...user, role: user.role || "student" };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return true;
  }
  assertDemoMode();
  const account = getAccounts().find(
    (item) =>
      item.email.toLowerCase() === email.trim().toLowerCase() &&
      item.password === password &&
      item.role === role,
  );
  if (!account) return false;
  const user = { ...account };
  delete user.password;
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return true;
}

export async function registerStudent({ name, email, password, cohort, track }) {
  if (isApiMode) {
    await apiRequest("auth/register", {
      method: "POST",
      body: { name: name.trim(), email: email.trim().toLowerCase(), password },
    });
    return { registered: true };
  }
  assertDemoMode();
  const accounts = getAccounts();
  if (
    accounts.some(
      (account) => account.email.toLowerCase() === email.trim().toLowerCase(),
    )
  ) {
    return { error: "An account with this email already exists." };
  }
  const account = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    cohort: cohort.trim(),
    track: track.trim(),
    role: "student",
  };
  accounts.push(account);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  const user = { ...account };
  delete user.password;
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return { user };
}

export async function signOut() {
  if (isApiMode) {
    try {
      await apiRequest("auth/logout", { method: "POST", retryOnUnauthorized: false });
    } finally {
      setAccessToken("");
      localStorage.removeItem(SESSION_KEY);
    }
    return;
  }
  assertDemoMode();
  localStorage.removeItem(SESSION_KEY);
}

export async function exchangeGoogleCode(code) {
  if (!isApiMode) throw new Error("Google sign-in is unavailable in demo mode.");
  const payload = await apiRequest("auth/google/exchange", {
    method: "POST",
    body: { code },
  });
  const data = payload?.data || payload;
  const accessToken = data?.accessToken;
  const user = data?.user;
  if (!accessToken || !user) {
    throw new Error("Google sign-in did not return a valid session.");
  }
  setAccessToken(accessToken);
  const session = { ...user, role: user.role || "student" };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}
