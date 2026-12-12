// Hosted / pending projects and uploaded media (localStorage + IndexedDB).
const HOSTED_KEY = "ps_admin_hosted";
const PENDING_KEY = "ps_admin_pending";
const MEDIA_DB = "practice-school-media";
const MEDIA_STORE = "files";

function readList(key) {
  const value = localStorage.getItem(key);
  if (!value) return [];
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed))
    throw new Error(`Saved data for ${key} is invalid.`);
  return parsed;
}

export function getHostedProjects() {
  return readList(HOSTED_KEY);
}

export function saveHostedProjects(projects) {
  localStorage.setItem(HOSTED_KEY, JSON.stringify(projects));
}

export function getPendingProjects() {
  return readList(PENDING_KEY);
}

export function savePendingProjects(projects) {
  localStorage.setItem(PENDING_KEY, JSON.stringify(projects));
}

export function submitProject(project) {
  const pending = getPendingProjects();
  pending.unshift({
    ...project,
    slug: `${
      project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "project"
    }-${Date.now()}`,
    submittedAt: new Date().toISOString(),
    status: "Pending Review",
  });
  savePendingProjects(pending);
}

export function approveProject(project) {
  const hosted = getHostedProjects();
  hosted.unshift({
    ...project,
    status: "Published",
    category: project.category || "Student Project",
    headline: project.headline || project.description,
    lead:
      project.members && project.members[0]
        ? project.members[0].name
        : project.submittedBy,
    stack: project.stack || "",
  });
  saveHostedProjects(hosted);
}

function openMediaStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(MEDIA_DB, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(MEDIA_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        request.error || new Error("Unable to open project media storage."),
      );
  });
}

export async function saveProjectFile(file) {
  const db = await openMediaStore();
  const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(MEDIA_STORE, "readwrite");
    transaction.objectStore(MEDIA_STORE).put(file, key);
    transaction.oncomplete = resolve;
    transaction.onerror = () =>
      reject(transaction.error || new Error("Unable to save uploaded media."));
    transaction.onabort = () =>
      reject(
        transaction.error || new Error("Saving uploaded media was aborted."),
      );
  });
  db.close();
  return key;
}

export async function getProjectFileUrl(key) {
  if (!key) return "";
  const db = await openMediaStore();
  const file = await new Promise((resolve, reject) => {
    const request = db
      .transaction(MEDIA_STORE, "readonly")
      .objectStore(MEDIA_STORE)
      .get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Unable to load project media."));
  });
  db.close();
  return file ? URL.createObjectURL(file) : "";
}
