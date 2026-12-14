import { assertDemoMode } from "./dataMode.js";

const ADMIN_AUTH_KEY = "ps_admin_authed";

export function signInAdmin({ email, password }) {
  assertDemoMode();
  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    throw new Error("Enter your admin email and password.");
  }

  // The legacy UI has no credential provider; this flag is for demo flow only.
  try {
    window.localStorage.setItem(ADMIN_AUTH_KEY, "true");
  } catch {
    throw new Error(
      "Could not start the demo admin session. Check browser storage settings.",
    );
  }
}

export function isAdminAuthenticated() {
  assertDemoMode();
  try {
    return window.localStorage.getItem(ADMIN_AUTH_KEY) === "true";
  } catch {
    return false;
  }
}

export function signOutAdmin() {
  assertDemoMode();
  try {
    window.localStorage.removeItem(ADMIN_AUTH_KEY);
  } catch {
    throw new Error(
      "Could not end the demo admin session. Check browser storage settings.",
    );
  }
}
