// Accounts + session data layer (localStorage).
const ACCOUNTS_KEY = "ps_accounts";
const SESSION_KEY = "ps_auth_user";

export const demoAccounts = [
  {
    name: "Practice School Student",
    email: "student@practiceschool.edu",
    password: "Student@2026",
    cohort: "Practice School '26",
    track: "Full-Stack Systems",
    role: "student",
  },
];

function readList(key) {
  const value = localStorage.getItem(key);
  if (!value) return [];
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed))
    throw new Error(`Saved data for ${key} is invalid.`);
  return parsed;
}

export function getAccounts() {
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
  const value = localStorage.getItem(SESSION_KEY);
  return value ? JSON.parse(value) : null;
}

export function signIn(email, password, role) {
  const account = getAccounts().find(
    (item) =>
      item.email.toLowerCase() === email.trim().toLowerCase() &&
      item.password === password &&
      item.role === role,
  );
  if (!account) return false;
  const { password: _password, ...user } = account;
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return true;
}

export function registerStudent({ name, email, password, cohort, track }) {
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
  const { password: _password, ...user } = account;
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return { user };
}

export function signOut() {
  localStorage.removeItem(SESSION_KEY);
}
