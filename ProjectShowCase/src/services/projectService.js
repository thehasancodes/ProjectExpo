import {
  getPendingProjects as readPendingProjects,
  getPublishedProjects,
  getStudentSubmissions,
  submitPendingProject,
} from "./projectServiceAdmin.js";
import { assertDemoMode, isApiMode } from "./dataMode.js";
import { apiRequest } from "./apiClient.js";

const MEDIA_DB = "practice-school-media";
const MEDIA_STORE = "files";

// Student and public screens use the same local project repository as admin.
// Replace this service boundary with API-backed methods when the contract exists.
export function getHostedProjects() {
  if (isApiMode) {
    return (async () => {
      const payload = await apiRequest("projects");
      const projects = payload?.data?.projects || payload?.data || payload?.projects || [];
      return (Array.isArray(projects) ? projects : []).map(normalizeApiProject);
    })();
  }
  return getPublishedProjects();
}

export function getProjectDetail(projectId) {
  if (isApiMode) {
    return (async () => {
      if (!projectId) throw new Error("A project ID is required.");
      const payload = await apiRequest(`projects/${encodeURIComponent(projectId)}`);
      const project = payload?.data?.project || payload?.data || payload?.project || payload;
      return normalizeApiProject(project);
    })();
  }
  return getPublishedProjects().find((project) =>
    String(project.id) === String(projectId) ||
    String(project.slug) === String(projectId)
  ) || null;
}

export function getPendingProjects() {
  if (isApiMode) return [];
  return readPendingProjects();
}

export function getStudentProjects(email) {
  if (isApiMode) {
    return (async () => {
      const payload = await apiRequest("projects/mine", { authenticated: true });
      const projects = payload?.data?.projects || payload?.data || payload?.projects || [];
      return (Array.isArray(projects) ? projects : []).map(normalizeApiProject);
    })();
  }
  return getStudentSubmissions(email);
}

export function submitProject(project) {
  if (isApiMode) {
    return (async () => {
      const stack = Array.isArray(project.technologyStack)
        ? project.technologyStack
        : String(project.technologyStack || project.stack || "")
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);
      const payload = await apiRequest("projects", {
        method: "POST",
        authenticated: true,
        body: {
          title: project.title,
          description: project.description,
          technologyStack: stack,
          githubUrl: project.githubUrl || project.github,
          ...(project.hostedUrl || project.liveUrl
            ? { hostedUrl: project.hostedUrl || project.liveUrl }
            : {}),
          collaborators: (project.collaborators || project.members || [])
            .map((member) => ({
              name: member.name,
              ...(member.email ? { email: member.email } : {}),
            }))
            .filter((member) => member.name),
        },
      });
      return payload?.data || payload;
    })();
  }
  return submitPendingProject(project);
}

function normalizeApiProject(project) {
  const stack = Array.isArray(project?.technologyStack)
    ? project.technologyStack
    : Array.isArray(project?.stack)
      ? project.stack
      : [];
  const collaborators = project?.collaborators || project?.team || project?.members || [];
  const lead = collaborators[0] || null;
  const slug = project?.slug || project?.id || "";
  return {
    ...project,
    id: project?.id || slug,
    slug,
    title: project?.title || "Untitled Project",
    description: project?.description || "",
    technologyStack: stack,
    stack,
    github: project?.githubUrl || project?.github || "",
    liveUrl: project?.hostedUrl || project?.liveUrl || "",
    poster: project?.poster || "",
    videoUrl: project?.videoUrl || project?.walkthroughUrl || "",
    status: project?.status || "published",
    members: Array.isArray(collaborators)
      ? collaborators.map((member) => ({
          name: member?.name || member?.user?.name || "",
          email: member?.email || "",
          role: member?.role || "",
        }))
      : [],
    leadProfile: lead
      ? { name: lead.name || lead.user?.name || "Student Team", role: lead.role || "" }
      : undefined,
  };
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
  if (isApiMode) return "";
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
  if (isApiMode) return "";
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
