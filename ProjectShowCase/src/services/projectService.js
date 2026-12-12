import {
  getPendingProjects as readPendingProjects,
  getPublishedProjects,
  getStudentSubmissions,
  submitPendingProject,
} from "./projectServiceAdmin.js";
import { assertDemoMode } from "./dataMode.js";

const MEDIA_DB = "practice-school-media";
const MEDIA_STORE = "files";

// Student and public screens use the same local project repository as admin.
// Replace this service boundary with API-backed methods when the contract exists.
export function getHostedProjects() {
  return getPublishedProjects();
}

export function getPendingProjects() {
  return readPendingProjects();
}

export function getStudentProjects(email) {
  return getStudentSubmissions(email);
}

export function submitProject(project) {
  return submitPendingProject(project);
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
  assertDemoMode();
  const db = await openMediaStore();
  const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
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
  } finally {
    db.close();
  }
  return key;
}

export async function getProjectFileUrl(key) {
  assertDemoMode();
  if (!key) return "";
  const db = await openMediaStore();
  let file;
  try {
    file = await new Promise((resolve, reject) => {
      const request = db
        .transaction(MEDIA_STORE, "readonly")
        .objectStore(MEDIA_STORE)
        .get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error || new Error("Unable to load project media."));
    });
  } finally {
    db.close();
  }
  return file ? URL.createObjectURL(file) : "";
}
