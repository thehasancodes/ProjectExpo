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

const defaultPublishedProjects = [
  {
    slug: "lead-management",
    title: "Lead Management",
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrDDVtB5mFLsRdPPH22uMq4pc-W_0v9rKSGHhni18Oo8DD03EqWUhIeT7cpYUvP-Aw-ykyCP7rX9FI6C6vm8-WYXmqmWxg0oJEID8dsUSzXDGUZYCn9otjjXFT9ZL0inUgnzobE6JYC3MaeBVzbMECr46Oh1GPux7wfXtKxa3zGQXJb92d2k5c7JIoNUQ_nBGHkXHG_pKAHuB0e2xiHxUm_kV7Wat324oe8y1y_ZAZeOA1cxTjGThlHEQdFKUDLafw",
    headline:
      "A fast, keyboard-first CRM pipeline built for high-velocity sales teams.",
    description:
      "Lead Management replaces bloated spreadsheet trackers with an instant kanban and table workspace designed around daily follow-ups.",
    github: "https://github.com/practice-school/lead-management",
    liveUrl: "https://leadflow.practiceschool.dev",
    lead: "Aarav Mehta",
    stack: "React, TypeScript, Node.js, PostgreSQL, Tailwind CSS",
  },
  {
    slug: "skill-tracker",
    title: "Skill Tracker",
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrDb5fVKiA6Ql_RlryuhQdcBACoq7KYrNcZ3mrdoG-lBenxwuuc4k0g_xDu3fgi_Foii-iztf77L0woyU1ozG5eo-M9OZ6bLml0uDN8j9XJ9Y_ieRh2VlxQ6Qy1n79ODT0adddERcjb0mBhBIOBcTRqRM9PgWcPudrL9wq6HxJZGfh8NUt69kf_MDANYcuZp4lTzG0WOESeguda-RhmLAyAY0rk_mx7AhQEhYy_XTgy5wlBB994eah63KrUPzw",
    headline:
      "Visualizing team competencies, learning arcs, and mentorship readiness.",
    description:
      "Skill Tracker gives engineering and design cohorts a shared map of capabilities across frontend, systems, and craft.",
    github: "https://github.com/practice-school/skill-tracker",
    liveUrl: "https://skills.practiceschool.dev",
    lead: "Diya Kulkarni",
    stack: "Next.js, TypeScript, Prisma, D3.js, PostgreSQL",
  },
  {
    slug: "skill-tracker-mobile-app",
    title: "Skill Tracker Mobile App",
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrAHUAfeD6UPNyhJG2v8adXLqphSVXD9rQYbxgmYSXjEouyPLemVFsXrh8w7MNxt8GYLVtFV4Ahfk7Zu3AUC4resQecYuQ4klvkvyqc3vgibdy10cZfVzA_NbwxzRceCHgAchc7ACdhe_btQn9zV3xzA3tOb1_w8DT2ZSW5AvJhyt7_WfyQP85La-mjfWopNDiLu4ru7YGSG9i5TmI_ebrgaKwoRSoVSYKudLw6xwogUU1FmC2ckQedauwtsE68AlfJyD-67",
    headline:
      "Daily practice streaks and quick skill check-ins in your pocket.",
    description:
      "The companion mobile app brings Skill Tracker’s habit loop to iOS and Android with offline-first reliability.",
    github: "https://github.com/practice-school/skill-tracker-mobile",
    liveUrl: "https://expo.dev/@practice-school/skill-tracker",
    lead: "Nikhil Rao",
    stack: "React Native, Expo, TypeScript, SQLite, REST API",
  },
  {
    slug: "timegen",
    title: "Timegen",
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrDl5YzAWlYCtPrPIaTCu9VfE3xitcXvE2PqiQw9Rh-PTdcMsWIG-4grSIBW12XbipLj0TqdfsCbdQbII_Y2OuKXIivquespkGwgvRcr9q7PuwiLlgvkn_vdktwhkyUSdsK4DqFu4QbBJQ-_52n45pHydFFc40aDU4rOculW3YKMGeGRZEag0qgbXCgS2jDXAcva1oRbsELAWIXaNMqIYdQ2XyBnWQtRU553ZdEeSz8YnVWSix3c3w",
    headline:
      "Calm, constraint-aware schedule generation for deep work blocks.",
    description:
      "Timegen turns a messy task backlog and calendar constraints into a realistic, balanced daily schedule.",
    github: "https://github.com/practice-school/timegen",
    liveUrl: "https://timegen.practiceschool.dev",
    lead: "Siddharth Menon",
    stack: "React, TypeScript, Python, FastAPI, OR-Tools",
  },
  {
    slug: "ai-counsellor",
    title: "AI Counsellor",
    category: "Product walkthrough",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrBJYuDhCqfhMxLMal0r_B_Nfs7LK7Z9NH0EGUX4MCKd3GpqPnWfPCv8VLUXCd0b64XTh_HpUINdnet-vu7pKna9uWEKYj6BFK8Y9HLBfU2ug_nIQ5Ij9r5h6jKSuIQ7JJAvJFrJeV-Gt1ZO0_9UQUZsws8TCI1ORWxELtiV3WtRUvv1lphtXaD7D2DIjFhZ532oh6yYZiuOTsFUDHPBOVOU7mSUGGO8UI3KSY6nXsXA1XDElqCytzw8Vts-KTy4",
    headline:
      "Structured career and academic guidance backed by real curriculum data.",
    description:
      "AI Counsellor helps students navigate course selections, project tracks, and career pathways through grounded sessions.",
    github: "https://github.com/practice-school/ai-counsellor",
    liveUrl: "https://counsellor.practiceschool.dev",
    lead: "Karan Malhotra",
    stack: "Next.js, TypeScript, Python, pgvector, Tailwind CSS",
  },
];

// These are the legacy approval-page fixtures, used only when no submissions exist.
const defaultPendingProjects = [
  {
    slug: "campus-pulse",
    title: "Campus Pulse",
    submittedAt: "Submitted 2 hours ago",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrDl5YzAWlYCtPrPIaTCu9VfE3xitcXvE2PqiQw9Rh-PTdcMsWIG-4grSIBW12XbipLj0TqdfsCbdQbII_Y2OuKXIivquespkGwgvRcr9q7PuwiLlgvkn_vdktwhkyUSdsK4DqFu4QbBJQ-_52n45pHydFFc40aDU4rOculW3YKMGeGRZEag0qgbXCgS2jDXAcva1oRbsELAWIXaNMqIYdQ2XyBnWQtRU553ZdEeSz8YnVWSix3c3w",
    clipInfo: "15s Clip · 4.8 MB · 00:14",
    videoInfo: "Main Video · 21.4 MB (< 30 MB)",
    thumbInfo: "Thumbnail · 1.1 MB (16:9)",
    description:
      "Real-time campus event aggregator and club attendance tracker with instant RSVP QR check-ins and cohort calendar sync.",
    github: "https://github.com/practice-school/campus-pulse",
    liveUrl: "https://campuspulse.practiceschool.dev",
    members: [
      { name: "Riya Nair", email: "riya.nair@gmail.com" },
      { name: "Kabir Verma", email: "kabir.verma@gmail.com" },
    ],
  },
  {
    slug: "code-mentor-ai",
    title: "CodeMentor AI",
    submittedAt: "Submitted yesterday",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrBJYuDhCqfhMxLMal0r_B_Nfs7LK7Z9NH0EGUX4MCKd3GpqPnWfPCv8VLUXCd0b64XTh_HpUINdnet-vu7pKna9uWEKYj6BFK8Y9HLBfU2ug_nIQ5Ij9r5h6jKSuIQ7JJAvJFrJeV-Gt1ZO0_9UQUZsws8TCI1ORWxELtiV3WtRUvv1lphtXaD7D2DIjFhZ532oh6yYZiuOTsFUDHPBOVOU7mSUGGO8UI3KSY6nXsXA1XDElqCytzw8Vts-KTy4",
    clipInfo: "15s Clip · 5.4 MB · 00:15",
    videoInfo: "Main Video · 26.8 MB (< 30 MB)",
    thumbInfo: "Thumbnail · 1.4 MB (16:9)",
    description:
      "Automated pull-request reviewer for student cohorts that highlights architectural smells, missing edge-case tests, and complexity hotspots.",
    github: "https://github.com/practice-school/codementor-ai",
    liveUrl: "https://codementor.practiceschool.dev",
    members: [
      { name: "Ananya Sen", email: "ananya.sen@gmail.com" },
      { name: "Vikram Joshi", email: "vikram.joshi@gmail.com" },
    ],
  },
];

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

    return {
      ...project,
      ...(kind === "pending" && !Array.isArray(project.members)
        ? { members: [] }
        : {}),
      id,
      status: kind,
    };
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

  return projects.map(cloneProject);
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
  const storedState = readStoredJson(PROJECT_STATE_KEY, "project state");
  if (storedState !== null) {
    const state = validateProjectState(storedState);
    const legacyPublished = readStoredJson(LEGACY_HOSTED_KEY, "hosted projects");
    const storedLegacyPending = readStoredJson(LEGACY_PENDING_KEY, "pending projects");
    const legacyPending = storedLegacyPending ?? [];
    if (legacyPublished !== null && !Array.isArray(legacyPublished)) {
      throw new Error("Saved hosted project data has an unexpected format.");
    }
    if (!Array.isArray(legacyPending)) {
      throw new Error("Saved pending project data has an unexpected format.");
    }

    const existingProjects = [...state.published, ...state.pending, ...state.rejected];
    const existingIds = new Set(existingProjects.map((project) => project.id));
    const existingSlugs = new Set(existingProjects.map((project) => project.slug));
    const newSubmissions = legacyPending.filter((project) => {
      const status = String(project?.status || "").toLowerCase();
      return status !== "rejected"
        && !existingIds.has(project?.id)
        && !existingSlugs.has(project?.slug);
    });

    if (newSubmissions.length) {
      const usedIds = new Set(existingIds);
      const normalizedSubmissions = normalizeLegacyList(newSubmissions, "pending", usedIds);
      return persistProjectState({
        ...state,
        pending: [...normalizedSubmissions, ...state.pending],
      });
    }

    if (legacyPublished === null || storedLegacyPending === null) {
      return persistProjectState(state);
    }

    return state;
  }

  const legacyPublished =
    readStoredJson(LEGACY_HOSTED_KEY, "hosted projects") ??
    defaultPublishedProjects;
  const legacyPending =
    readStoredJson(LEGACY_PENDING_KEY, "pending projects") ??
    defaultPendingProjects;
  const usedIds = new Set();
  const migratedState = {
    version: PROJECT_STATE_VERSION,
    published: normalizeLegacyList(legacyPublished, "published", usedIds),
    pending: normalizeLegacyList(legacyPending, "pending", usedIds),
    rejected: [],
  };

  return persistProjectState(migratedState);
}

function persistProjectState(state) {
  const validatedState = validateProjectState(state);
  writeProjectState(validatedState);
  try {
    window.localStorage.setItem(LEGACY_HOSTED_KEY, JSON.stringify(validatedState.published));
    window.localStorage.setItem(
      LEGACY_PENDING_KEY,
      JSON.stringify([
        ...validatedState.pending,
        ...validatedState.rejected.map((project) => ({
          ...project,
          status: "Rejected",
        })),
      ]),
    );
  } catch {
    throw new Error("Unable to sync project changes with the student and showcase views.");
  }
  return validatedState;
}

export function getDashboardData() {
  const state = getProjectState();
  return {
    projects: state.published.map(cloneProject),
    pendingCount: state.pending.length,
  };
}

export function getApprovalData() {
  const state = getProjectState();
  return {
    pendingProjects: state.pending.map(cloneProject),
    pendingCount: state.pending.length,
  };
}

export function getRejectedProjects() {
  return getProjectState().rejected.map(cloneProject);
}

export function updatePublishedProject(id, updates) {
  const state = getProjectState();
  const existingProject = state.published.find((project) => project.id === id);

  if (!existingProject) {
    throw new Error("This project is no longer hosted. Reload the dashboard.");
  }

  const updatedProject = {
    ...existingProject,
    ...updates,
    id: existingProject.id,
    slug: existingProject.slug,
    status: "published",
  };

  if (!isPublishedProject(updatedProject)) {
    throw new Error("Project details are incomplete or invalid.");
  }

  const nextState = {
    ...state,
    published: state.published.map((project) =>
      project.id === id ? updatedProject : project,
    ),
  };
  return persistProjectState(nextState).published.map(cloneProject);
}

export function removePublishedProject(id) {
  const state = getProjectState();
  const published = state.published.filter((project) => project.id !== id);

  if (published.length === state.published.length) {
    throw new Error("This project is no longer hosted. Reload the dashboard.");
  }

  return persistProjectState({ ...state, published }).published.map(
    cloneProject,
  );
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
  };
}

export function approvePendingProject(id) {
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
