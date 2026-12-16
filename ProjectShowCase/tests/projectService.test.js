import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { after, beforeEach, test } from "node:test";

const storage = new Map();
const previousWindow = globalThis.window;
globalThis.window = {
  localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  },
};

const projectService = await import("../src/services/projectServiceAdmin.js");
const studentProjectService = await import("../src/services/projectService.js");
const apiClient = await import("../src/services/apiClient.js");
const { demoProjects } = await import("../src/demo/projects.js");

beforeEach(() => {
  storage.clear();
});

after(() => {
  if (previousWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = previousWindow;
  }
});

function createSubmission(overrides = {}) {
  return {
    title: "Shared Test Project",
    description: "A project submitted from the student screen.",
    poster: "",
    github: "https://github.com/example/shared-test-project",
    liveUrl: "",
    submittedBy: "student@practiceschool.edu",
    submittedByName: "Practice School Student",
    members: [{ name: "Practice School Student", email: "student@practiceschool.edu" }],
    ...overrides,
  };
}

test("a student submission is approved into the shared published list", () => {
  const submission = projectService.submitPendingProject(createSubmission());

  assert.equal(submission.status, "pending");
  assert.equal(projectService.getStudentSubmissions(submission.submittedBy)[0].id, submission.id);
  assert.equal(projectService.getApprovalData().pendingCount, 3);

  projectService.approvePendingProject(submission.id);

  const dashboard = projectService.getDashboardData();
  assert.equal(dashboard.pendingCount, 2);
  assert.ok(dashboard.projects.some((project) => project.id === submission.id));
  assert.equal(
    projectService.getStudentSubmissions(submission.submittedBy)[0].status,
    "published",
  );
  assert.ok(
    studentProjectService
      .getHostedProjects()
      .some((project) => project.id === submission.id),
  );
  assert.throws(
    () => projectService.approvePendingProject(submission.id),
    /no longer pending/,
  );
});

test("rejection removes the submission from pending but keeps its reason and status", () => {
  const submission = projectService
    .getApprovalData()
    .pendingProjects.find((project) => project.slug === "code-mentor-ai");

  projectService.rejectPendingProject(submission.id, "Please add a working demo.");

  const rejected = projectService.getRejectedProjects().find((item) => item.id === submission.id);
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.reviewFeedback, "Please add a working demo.");
  assert.equal(
    projectService.getApprovalData().pendingProjects.some((item) => item.id === submission.id),
    false,
  );
  assert.equal(
    projectService.getStudentSubmissions(submission.submittedBy)[0].status,
    "rejected",
  );
  assert.equal(projectService.getDashboardData().rejectedCount, 1);
});

test("new submissions receive unique stable IDs and slugs", () => {
  const first = projectService.submitPendingProject(createSubmission());
  const second = projectService.submitPendingProject(createSubmission());

  assert.notEqual(first.id, second.id);
  assert.notEqual(first.slug, second.slug);
});

test("demo projects reference local MP4 assets without ESM media imports", () => {
  assert.equal(demoProjects.length, 5);
  for (const project of demoProjects) {
    assert.ok(project.videoUrl.startsWith("file:"));
    assert.ok(existsSync(fileURLToPath(project.videoUrl)));
  }
});

test("legacy project arrays migrate into one canonical state", () => {
  storage.set(
    "ps_admin_hosted",
    JSON.stringify([
      {
        slug: "legacy-project",
        title: "Legacy Project",
        category: "Student Project",
        poster: "",
        headline: "Migrated project",
        description: "Previously stored by the public project service.",
        github: "https://github.com/example/legacy-project",
        liveUrl: "",
        lead: "Legacy Student",
        stack: "React",
      },
    ]),
  );
  storage.set("ps_admin_pending", JSON.stringify([]));

  const dashboard = projectService.getDashboardData();
  const canonicalState = JSON.parse(storage.get("ps_admin_project_state"));

  assert.equal(dashboard.projects.length, 1);
  assert.equal(dashboard.projects[0].id, "published:legacy-project");
  assert.equal(canonicalState.published.length, 1);
  assert.deepEqual(canonicalState.pending, []);
});

test("API calls fail clearly until a backend base URL is configured", async () => {
  await assert.rejects(
    () => apiClient.apiRequest("projects"),
    /Set VITE_API_BASE_URL/,
  );
});

test("public API projects normalize the nested submission and team contract", () => {
  const project = studentProjectService.normalizeApiProject({
    id: "project-uuid",
    status: "published",
    submission: {
      title: "Published project",
      description: "A project read from the API.",
      technologyStack: ["React", "PostgreSQL"],
      githubUrl: "https://github.com/example/project",
      hostedUrl: "https://example.com",
    },
    team: [
      { name: "Primary Student", role: "primary_submitter" },
      { name: "Collaborator", role: "collaborator" },
    ],
  });

  assert.equal(project.id, "project-uuid");
  assert.equal(project.title, "Published project");
  assert.deepEqual(project.stack, ["React", "PostgreSQL"]);
  assert.equal(project.github, "https://github.com/example/project");
  assert.equal(project.liveUrl, "https://example.com");
  assert.equal(project.leadProfile.name, "Primary Student");
  assert.equal(project.members.length, 1);
  assert.equal(project.members[0].name, "Collaborator");
});
