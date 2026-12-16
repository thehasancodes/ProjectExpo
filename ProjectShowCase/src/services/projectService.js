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

// Student and public screens use the same service boundary for API and demo data.
export function getHostedProjects() {
  if (isApiMode) {
    return (async () => {
      const payload = await apiRequest("projects?limit=50");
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
      const normalized = normalizeApiProject(project);
      const media = await getPublishedProjectMedia(normalized.id);
      return { ...normalized, ...media };
    })();
  }
  return getPublishedProjects().find((project) =>
    String(project.id) === String(projectId) ||
    String(project.slug) === String(projectId)
  ) || null;
}

export async function getPublishedProjectMedia(projectId) {
  if (!isApiMode || !projectId) return null;
  try {
    const payload = await apiRequest(`projects/${encodeURIComponent(projectId)}/media`);
    const media = payload?.data?.media || payload?.data || payload?.media;
    if (!media) return null;
    return {
      videoUrl: media.videoUrl || "",
      previewUrl: media.previewUrl || "",
      thumbnailUrl: media.thumbnailUrl || "",
      mediaExpiresInSeconds: media.expiresInSeconds || 0,
    };
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
}

export function getPendingProjects() {
  if (isApiMode) return getAdminProjects();
  return readPendingProjects();
}

export function getStudentProjects(email) {
  if (isApiMode) {
    return (async () => {
      const payload = await apiRequest("projects/mine", { authenticated: true });
      const projects = payload?.data?.projects || payload?.data || payload?.projects || [];
      return (Array.isArray(projects) ? projects : []).map((project) => ({
        ...normalizeApiProject(project),
        reviewFeedback: project.latestReview?.reason || "",
      }));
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
      const result = payload?.data || payload;
      return result.project || result;
    })();
  }
  return submitPendingProject(project);
}

export async function uploadProjectVideo(projectId, file, { onUploadPrepared } = {}) {
  if (!isApiMode) return null;
  const prepared = await apiRequest(`projects/${encodeURIComponent(projectId)}/media/upload`, {
    method: "POST", authenticated: true, body: { contentLength: file.size },
  });
  const upload = prepared?.data || prepared;
  onUploadPrepared?.();
  const form = new FormData();
  Object.entries(upload.uploadFields || {}).forEach(([key, value]) => form.append(key, value));
  form.append("file", file);
  const response = await fetch(upload.uploadUrl, { method: "POST", body: form });
  if (!response.ok) throw new Error(`Video upload failed (${response.status}).`);
  const completed = await apiRequest(`projects/${encodeURIComponent(projectId)}/media/complete`, {
    method: "POST", authenticated: true,
  });
  return completed?.data?.media || completed?.data || completed;
}

export async function getAdminProjects() {
  if (!isApiMode) return readPendingProjects();
  const payload = await apiRequest("admin/projects?limit=50", { authenticated: true });
  return (payload?.data?.projects || []).map((row) => {
    const submission = row.submission || {};
    const team = submission.team || [];
    return {
      id: row.id, status: row.status, title: submission.title || "Untitled Project",
      description: submission.description || "", stack: submission.technologyStack || [],
      github: submission.githubUrl || "", liveUrl: submission.hostedUrl || "",
      submittedAt: submission.submittedAt || row.createdAt,
      members: team.map((member) => ({ name: member.name || "", email: member.email || "" })),
      lead: submission.submitter?.name || "Student",
      videoInfo: row.media?.status ? `${row.media.status}${row.media.durationSeconds ? ` · ${row.media.durationSeconds}s` : ""}` : "Video not uploaded",
      mediaStatus: row.media?.status || "missing",
    };
  });
}

export async function reviewAdminProject(id, decision, reason) {
  if (!isApiMode) return null;
  const payload = await apiRequest(`admin/projects/${encodeURIComponent(id)}/review`, {
    method: "POST", authenticated: true, body: { decision, ...(reason ? { reason } : {}) },
  });
  return payload?.data?.review || payload?.data;
}

export async function getNotifications() {
  if (!isApiMode) return [];
  const payload = await apiRequest("notifications?limit=50", { authenticated: true });
  return payload?.data?.notifications || [];
}

export async function markNotificationRead(id) {
  return apiRequest(`notifications/${encodeURIComponent(id)}/read`, { method: "PATCH", authenticated: true });
}

export async function deleteNotification(id) {
  if (!isApiMode) return null;
  return apiRequest(`notifications/${encodeURIComponent(id)}`, { method: "DELETE", authenticated: true });
}

export async function clearNotifications() {
  if (!isApiMode) return { deletedCount: 0 };
  return apiRequest("notifications", { method: "DELETE", authenticated: true });
}

export async function getAdminProjectMedia(projectId) {
  const payload = await apiRequest(`admin/projects/${encodeURIComponent(projectId)}/media`, { authenticated: true });
  return payload?.data?.media || null;
}

export function normalizeApiProject(project) {
  const submission = project?.submission || project || {};
  const stack = Array.isArray(submission.technologyStack)
    ? submission.technologyStack
    : Array.isArray(submission.stack)
      ? submission.stack
      : [];
  const collaborators = project?.team || project?.collaborators || project?.members || [];
  const lead = collaborators.find((member) => member?.role === "primary_submitter") || collaborators[0] || null;
  const leadIndex = lead ? collaborators.indexOf(lead) : -1;
  const slug = project?.slug || project?.id || "";
  return {
    ...project,
    id: project?.id || slug,
    slug,
    title: submission.title || project?.title || "Untitled Project",
    description: submission.description || project?.description || "",
    technologyStack: stack,
    stack,
    github: submission.githubUrl || submission.github || "",
    liveUrl: submission.hostedUrl || submission.liveUrl || "",
    poster: project?.poster || "",
    videoUrl: project?.videoUrl || project?.walkthroughUrl || "",
    status: ({ pending_review: "pending", unpublished: "unpublished" })[project?.status] || project?.status || "published",
    members: Array.isArray(collaborators)
      ? collaborators.filter((_member, index) => index !== leadIndex).map((member) => ({
          name: member?.name || member?.user?.name || "",
          email: member?.email || "",
          role: member?.role === "collaborator" ? "Contributor" : member?.role || "",
        }))
      : [],
    leadProfile: lead
      ? { name: lead.name || lead.user?.name || "Student Team", role: "Project Lead", email: lead.email || "" }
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
