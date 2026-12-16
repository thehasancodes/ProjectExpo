import { demoProjects } from "../demo/projects.js";
import { demoPendingSubmissions } from "../demo/submissions.js";
import { assertDemoMode, isApiMode } from "./dataMode.js";
import { apiRequest } from "./apiClient.js";

const PROJECT_STATE_KEY = "ps_admin_project_state";
const LEGACY_HOSTED_KEY = "ps_admin_hosted";
const LEGACY_PENDING_KEY = "ps_admin_pending";
const PROJECT_STATE_VERSION = 1;
const PUBLISHED_FIELDS = [
  "slug",
  "title",
  "category",
  "poster",
  "headline",
  "description",
  "github",
  "liveUrl",
  "lead",
  "stack",
];
const PENDING_FIELDS = [
  "slug",
  "title",
  "poster",
  "description",
  "github",
  "liveUrl",
];

const defaultPublishedProjects = demoProjects.map((project) => ({
  ...project,
  id: `demo:published:${project.slug}`,
  description: Array.isArray(project.description)
    ? project.description.join("\n\n")
    : project.description,
  lead: typeof project.lead === "string" ? project.lead : project.lead.name,
  leadProfile:
    project.lead && typeof project.lead === "object" ? project.lead : undefined,
  stack: Array.isArray(project.stack) ? project.stack.join(", ") : project.stack,
  status: "published",
}));

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readStoredJson(key, label) {
  let serialized;

  try {
    serialized = window.localStorage.getItem(key);
  } catch {
    throw new Error(`Unable to read saved ${label} from browser storage.`);
  }

  if (serialized === null) {
    return null;
  }

  try {
    return JSON.parse(serialized);
  } catch {
    throw new Error(`Saved ${label} data is invalid.`);
  }
}

function writeProjectState(state) {
  try {
    window.localStorage.setItem(PROJECT_STATE_KEY, JSON.stringify(state));
  } catch {
    throw new Error("Unable to save project changes to browser storage.");
  }
}

function hasStringFields(project, fields) {
  return (
    isRecord(project) &&
    fields.every((field) => typeof project[field] === "string")
  );
}

function isPendingSubmission(project) {
  return (
    hasStringFields(project, PENDING_FIELDS) &&
    (project.members === undefined ||
      (Array.isArray(project.members) &&
        project.members.every(
          (member) =>
            hasStringFields(member, ["name"]) &&
            (member.email === undefined || typeof member.email === "string"),
        )))
  );
}

function isPublishedProject(project) {
  return (
    hasStringFields(project, ["id", ...PUBLISHED_FIELDS, "status"]) &&
    project.status === "published"
  );
}

function isPendingProject(project) {
  return (
    isPendingSubmission(project) &&
    typeof project.id === "string" &&
    project.status === "pending"
  );
}

function isRejectedProject(project) {
  return (
    isPendingSubmission(project) &&
    typeof project.id === "string" &&
    project.status === "rejected" &&
    typeof project.rejectedAt === "string"
  );
}

function cloneProject(project) {
  return {
    ...project,
    ...(Array.isArray(project.members)
      ? { members: project.members.map((member) => ({ ...member })) }
      : {}),
    ...(project.leadProfile
      ? { leadProfile: { ...project.leadProfile } }
      : {}),
  };
}

function hydrateDemoPublishedProject(project) {
  const demo = demoProjects.find((item) => item.slug === project.slug);
  if (!demo) {
    return project;
  }

  return {
    ...demo,
    ...project,
    leadProfile:
      project.leadProfile ||
      (project.lead && typeof project.lead === "object"
        ? project.lead
        : demo.lead),
    members:
      Array.isArray(project.members) && project.members.length
        ? project.members
        : demo.members,
  };
}

function normalizeLegacyList(projects, kind, usedIds) {
  const requiredFields =
    kind === "published" ? PUBLISHED_FIELDS : PENDING_FIELDS;

  if (!Array.isArray(projects)) {
    throw new Error(`Saved ${kind} project data has an unexpected format.`);
  }

  return projects.map((project, index) => {
    if (
      !hasStringFields(project, requiredFields) ||
      (kind === "pending" && !isPendingSubmission(project))
    ) {
      throw new Error(`A saved ${kind} project has incomplete details.`);
    }

    const idPrefix = kind === "published" ? "published" : "submission";
    const idBase =
      typeof project.id === "string" && project.id.trim()
        ? project.id.trim()
        : `${idPrefix}:${project.slug || index + 1}`;
    let id = idBase;
    let suffix = 2;

    while (usedIds.has(id)) {
      id = `${idBase}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    const normalized = {
      ...project,
      ...(kind === "pending" && !Array.isArray(project.members)
        ? { members: [] }
        : {}),
      id,
      status: kind,
    };

    return kind === "published"
      ? hydrateDemoPublishedProject(normalized)
      : normalized;
  });
}

function validateStoredList(projects, kind, usedIds) {
  const isValid =
    kind === "published"
      ? isPublishedProject
      : kind === "pending"
        ? isPendingProject
        : isRejectedProject;

  if (!Array.isArray(projects) || !projects.every(isValid)) {
    throw new Error(`Saved ${kind} project data has an unexpected format.`);
  }

  for (const project of projects) {
    if (usedIds.has(project.id)) {
      throw new Error("Saved project data contains duplicate project IDs.");
    }
    usedIds.add(project.id);
  }

  return projects.map((project) =>
    cloneProject(
      kind === "published" ? hydrateDemoPublishedProject(project) : project,
    ),
  );
}

function validateProjectState(state) {
  if (!isRecord(state) || state.version !== PROJECT_STATE_VERSION) {
    throw new Error("Saved project data has an unsupported format.");
  }

  const usedIds = new Set();
  return {
    version: PROJECT_STATE_VERSION,
    published: validateStoredList(state.published, "published", usedIds),
    pending: validateStoredList(state.pending, "pending", usedIds),
    rejected: validateStoredList(state.rejected, "rejected", usedIds),
  };
}

function getProjectState() {
  assertDemoMode();
  const storedState = readStoredJson(PROJECT_STATE_KEY, "project state");
  if (storedState !== null) {
    return validateProjectState(storedState);
  }

  // One-time migration: older student/admin screens stored separate project lists.
  const legacyPublished =
    readStoredJson(LEGACY_HOSTED_KEY, "hosted projects") ??
    defaultPublishedProjects;
  const legacySubmissions =
    readStoredJson(LEGACY_PENDING_KEY, "pending projects") ??
    demoPendingSubmissions;
  if (!Array.isArray(legacySubmissions)) {
    throw new Error("Saved pending project data has an unexpected format.");
  }

  const legacyPending = [];
  const legacyRejected = [];
  legacySubmissions.forEach((project) => {
    const status = String(project?.status || "").toLowerCase();
    (status === "rejected" ? legacyRejected : legacyPending).push(project);
  });

  const usedIds = new Set();
  const rejected = normalizeLegacyList(
    legacyRejected,
    "pending",
    usedIds,
  ).map((project) => ({
    ...project,
    status: "rejected",
    rejectedAt: project.rejectedAt || new Date(0).toISOString(),
    reviewFeedback:
      project.reviewFeedback || "Rejected in the previous project store.",
  }));
  return persistProjectState({
    version: PROJECT_STATE_VERSION,
    published: normalizeLegacyList(legacyPublished, "published", usedIds),
    pending: normalizeLegacyList(legacyPending, "pending", usedIds),
    rejected,
  });
}

function persistProjectState(state) {
  const validatedState = validateProjectState(state);
  writeProjectState(validatedState);
  return validatedState;
}

export function getPublishedProjects() {
  return getProjectState().published.map(cloneProject);
}

export function getPendingProjects() {
  return getProjectState().pending.map(cloneProject);
}

export function getStudentSubmissions(email) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail) {
    return [];
  }

  const state = getProjectState();
  return [...state.pending, ...state.published, ...state.rejected]
    .filter(
      (project) =>
        String(project.submittedBy || "").trim().toLowerCase() ===
        normalizedEmail,
    )
    .sort((first, second) =>
      String(second.submittedAt || "").localeCompare(
        String(first.submittedAt || ""),
      ),
    )
    .map(cloneProject);
}

export function getDashboardData() {
  if (isApiMode) return (async () => {
    const [publishedPayload, unpublishedPayload, pendingPayload] = await Promise.all([
      apiRequest("admin/projects?status=published&limit=50", { authenticated: true }),
      apiRequest("admin/projects?status=unpublished&limit=50", { authenticated: true }),
      apiRequest("admin/projects?status=pending_review&limit=50", { authenticated: true }),
    ]);
    const publishedRows = publishedPayload?.data?.projects || [];
    const unpublishedRows = unpublishedPayload?.data?.projects || [];
    const pendingRows = pendingPayload?.data?.projects || [];
    const mapAdminProject = (row) => ({
      ...row, title: row.submission?.title || "Untitled Project",
      description: row.submission?.description || "", headline: row.submission?.description || "",
      lead: row.submission?.submitter?.name || "Student",
      github: row.submission?.githubUrl || "", liveUrl: row.submission?.hostedUrl || "",
      category: "Student Project", poster: "",
    });
    const projects = publishedRows.map(mapAdminProject);
    const unpublishedProjects = unpublishedRows.map(mapAdminProject);
    return { projects, unpublishedProjects, pendingCount: pendingRows.length, rejectedCount: 0, totalProjects: projects.length + unpublishedProjects.length + pendingRows.length };
  })();
  const state = getProjectState();
  return {
    projects: state.published.map(cloneProject),
    pendingCount: state.pending.length,
    rejectedCount: state.rejected.length,
    totalProjects:
      state.published.length + state.pending.length + state.rejected.length,
  };
}

export function unpublishAdminProject(projectId) {
  if (!isApiMode) throw new Error("Project publishing controls require API mode.");
  return apiRequest(`admin/projects/${encodeURIComponent(projectId)}/unpublish`, { method: "POST", authenticated: true });
}

export function republishAdminProject(projectId) {
  if (!isApiMode) throw new Error("Project publishing controls require API mode.");
  return apiRequest(`admin/projects/${encodeURIComponent(projectId)}/republish`, { method: "POST", authenticated: true });
}

export function permanentlyDeleteAdminProject(projectId) {
  if (!isApiMode) throw new Error("Project deletion requires API mode.");
  return apiRequest(`admin/projects/${encodeURIComponent(projectId)}`, { method: "DELETE", authenticated: true });
}

export function getApprovalData() {
  if (isApiMode) return (async () => {
    const payload = await apiRequest("admin/projects?limit=50", { authenticated: true });
    const pendingProjects = (payload?.data?.projects || []).map((row) => {
      const submission = row.submission || {};
      return {
        id: row.id, status: row.status, title: submission.title || "Untitled Project",
        description: submission.description || "", stack: submission.technologyStack || [],
        github: submission.githubUrl || "", liveUrl: submission.hostedUrl || "",
        submittedAt: submission.submittedAt || row.createdAt,
        members: (submission.team || []).map((member) => ({ name: member.name || "", email: member.email || "" })),
        videoInfo: row.media?.status ? `${row.media.status}${row.media.durationSeconds ? ` · ${row.media.durationSeconds}s` : ""}` : "Video not uploaded",
        mediaStatus: row.media?.status || "missing",
      };
    });
    return { pendingProjects, pendingCount: pendingProjects.length };
  })();
  const pendingProjects = getPendingProjects();
  return {
    pendingProjects,
    pendingCount: pendingProjects.length,
  };
}

export function getRejectedProjects() {
  return getProjectState().rejected.map(cloneProject);
}

function createProjectId() {
  const randomId = globalThis.crypto?.randomUUID?.();
  return `submission:${randomId || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

function createUniqueSlug(title, state) {
  const base =
    String(title || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "project";
  const existingSlugs = new Set(
    [...state.published, ...state.pending, ...state.rejected].map(
      (project) => project.slug,
    ),
  );
  let slug = base;
  let suffix = 2;

  while (existingSlugs.has(slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

export function submitPendingProject(project) {
  if (!isRecord(project)) {
    throw new Error("Project submission details are invalid.");
  }

  const state = getProjectState();
  const submission = {
    ...project,
    id: createProjectId(),
    slug: createUniqueSlug(project.title, state),
    submittedAt: new Date().toISOString(),
    status: "pending",
    poster: typeof project.poster === "string" ? project.poster : "",
    liveUrl: typeof project.liveUrl === "string" ? project.liveUrl : "",
  };

  if (!isPendingProject(submission)) {
    throw new Error("Complete the required project details before submitting.");
  }

  const savedState = persistProjectState({
    ...state,
    pending: [submission, ...state.pending],
  });
  return savedState.pending.find((item) => item.id === submission.id);
}

function toPublishedProject(submission) {
  const firstMember = submission.members?.[0];
  return {
    ...submission,
    status: "published",
    category:
      typeof submission.category === "string" && submission.category.trim()
        ? submission.category
        : "Product walkthrough",
    headline:
      typeof submission.headline === "string" && submission.headline.trim()
        ? submission.headline
        : submission.description,
    lead:
      typeof submission.lead === "string" && submission.lead.trim()
        ? submission.lead
        : firstMember?.name || "Team Lead",
    stack:
      typeof submission.stack === "string" && submission.stack.trim()
        ? submission.stack
        : "TypeScript, React, Node.js",
    isHosted: true,
  };
}

export function approvePendingProject(id) {
  if (isApiMode) return apiRequest(`admin/projects/${encodeURIComponent(id)}/review`, { method: "POST", authenticated: true, body: { decision: "approved" } });
  const state = getProjectState();
  const submission = state.pending.find((project) => project.id === id);

  if (!submission) {
    throw new Error("This submission is no longer pending. Reload the queue.");
  }

  const alreadyPublished = state.published.some(
    (project) =>
      project.id === submission.id || project.slug === submission.slug,
  );
  if (alreadyPublished) {
    throw new Error(
      "This project is already published; no duplicate was created.",
    );
  }

  const publishedProject = toPublishedProject(submission);
  const nextState = {
    ...state,
    published: [publishedProject, ...state.published],
    pending: state.pending.filter((project) => project.id !== id),
  };
  const savedState = persistProjectState(nextState);

  return {
    pendingProjects: savedState.pending.map(cloneProject),
    publishedProjects: savedState.published.map(cloneProject),
  };
}

export function rejectPendingProject(id, reason) {
  if (isApiMode) return apiRequest(`admin/projects/${encodeURIComponent(id)}/review`, { method: "POST", authenticated: true, body: { decision: "rejected", reason } });
  if (typeof reason !== "string" || !reason.trim()) {
    throw new Error("Enter a reason before rejecting this submission.");
  }

  const state = getProjectState();
  const submission = state.pending.find((project) => project.id === id);

  if (!submission) {
    throw new Error("This submission is no longer pending. Reload the queue.");
  }

  const rejectedProject = {
    ...submission,
    status: "rejected",
    rejectedAt: new Date().toISOString(),
    reviewFeedback: reason.trim(),
  };
  const nextState = {
    ...state,
    pending: state.pending.filter((project) => project.id !== id),
    rejected: [...state.rejected, rejectedProject],
  };
  const savedState = persistProjectState(nextState);

  return {
    pendingProjects: savedState.pending.map(cloneProject),
    rejectedProjects: savedState.rejected.map(cloneProject),
  };
}
