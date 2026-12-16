import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/SidebarAdmin.jsx";
import { signOutAdmin } from "../services/authServiceAdmin.js";
import { demoPosterFallback } from "../demo/media.js";
import {
  getDashboardData,
  permanentlyDeleteAdminProject,
  republishAdminProject,
  unpublishAdminProject,
} from "../services/projectServiceAdmin.js";
import { isApiMode } from "../services/dataMode.js";

const fieldLabelClass =
  "font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted";

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function ProjectCard({ project, index, onOpen }) {
  return (
    <button
      className="group grid grid-rows-[auto_1fr] overflow-hidden border border-line bg-surface text-left transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-accent motion-reduce:transition-none"
      onClick={() => onOpen(project)}
      type="button"
    >
      <div className="relative aspect-[2.2/1] overflow-hidden bg-[#080906]">
        <img
          alt={project.title}
          className="block size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          onError={(event) => {
            event.currentTarget.src = demoPosterFallback;
          }}
          src={project.poster || demoPosterFallback}
        />
        <span className="absolute top-3 left-3 border border-line bg-ground/85 px-[9px] py-1 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-[#a5b8a0]">
          {project.status === "unpublished" ? "Unpublished" : "Published"}
        </span>
      </div>
      <div className="grid content-between gap-1.5 p-2.5">
        <div className="grid gap-1">
          <div className="flex items-center justify-between gap-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
            <span className="min-w-0 truncate">
              {String(index + 1).padStart(2, "0")} · {project.lead}
            </span>
            <span className="shrink-0">{project.category}</span>
          </div>
          <h2 className="truncate text-[1.125rem] leading-[1.08] font-medium tracking-[-0.04em]">
            {project.title}
          </h2>
          <p className="truncate text-xs leading-[1.35] text-muted">
            {project.headline}
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line pt-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.1em]">
          <span className="truncate text-muted">
            {project.liveUrl.replace(/^https?:\/\//, "")}
          </span>
          <span className="shrink-0 text-accent">View ↗</span>
        </div>
      </div>
    </button>
  );
}

function ProjectDetailsModal({ project, onClose, onUnpublish, onRepublish, onDelete, isProcessing }) {
  if (!project) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[60] grid items-start justify-items-center overflow-y-auto bg-[rgba(17,18,14,0.78)] px-[clamp(16px,4vw,48px)] py-9 backdrop-blur-[10px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        aria-labelledby="project-details-heading"
        aria-modal="true"
        className="grid w-full max-w-[760px] gap-[22px] border border-line bg-surface p-[clamp(22px,3vw,34px)]"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
              {project.status === "unpublished" ? "Unpublished Project" : "Published Project"}
            </span>
            <h2
              className="text-[1.625rem] font-semibold tracking-[-0.04em]"
              id="project-details-heading"
            >
              {project.title || "Project Details"}
            </h2>
          </div>
          <button
            className="min-h-11 border border-line px-2.5 py-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted hover:border-accent hover:text-ink"
            onClick={onClose}
            type="button"
          >
            Close ✕
          </button>
        </div>

        <img
          alt={project.title}
          className="aspect-video max-h-[280px] w-full border border-line bg-[#080906] object-cover"
          onError={(event) => {
            event.currentTarget.src = demoPosterFallback;
          }}
          src={project.poster || demoPosterFallback}
        />

        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-[14px] max-[900px]:grid-cols-1">
            <div className="grid gap-[6px]">
              <span className={fieldLabelClass}>Category</span>
              <p>{project.category || "Not provided"}</p>
            </div>
            <div className="grid gap-[6px]">
              <span className={fieldLabelClass}>Team Lead</span>
              <p>{project.lead || "Not provided"}</p>
            </div>
          </div>

          <div className="grid gap-[6px]">
            <span className={fieldLabelClass}>Headline</span>
            <p>{project.headline || "Not provided"}</p>
          </div>

          <div className="grid gap-[6px]">
            <span className={fieldLabelClass}>Description</span>
            <p className="whitespace-pre-line leading-[1.5] text-muted">
              {project.description || "No description provided."}
            </p>
          </div>

          <div className="grid gap-[6px]">
            <span className={fieldLabelClass}>Tech Stack</span>
            <p>{project.stack || "Not provided"}</p>
          </div>

          <div className="flex flex-wrap gap-[10px] border-t border-line pt-4">
            {[
              { label: "GitHub Repository", url: project.github },
              { label: "Hosted Website", url: project.liveUrl },
            ].map(({ label, url }) => {
              const isHttpLink =
                typeof url === "string" && /^https?:\/\//i.test(url);

              return isHttpLink ? (
                <a
                  className="inline-flex min-h-11 items-center border border-line bg-ground px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] transition-colors duration-200 hover:border-accent motion-reduce:transition-none"
                  href={url}
                  key={label}
                  rel="noreferrer"
                  target="_blank"
                >
                  {label} ↗
                </a>
              ) : (
                <span
                  className="border border-line bg-ground px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted"
                  key={label}
                >
                  {label}: {url || "Not provided"}
                </span>
              );
            })}
          </div>
        </div>
        {isApiMode && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
            {project.status === "unpublished" ? (
              <>
                <button className="min-h-11 border border-line px-4 py-2 font-mono text-xs text-ink hover:border-accent disabled:opacity-60" disabled={isProcessing} onClick={() => onRepublish(project)} type="button">
                  Republish
                </button>
                <button className="min-h-11 border border-accent px-4 py-2 font-mono text-xs text-accent hover:bg-accent hover:text-ground disabled:opacity-60" disabled={isProcessing} onClick={() => onDelete(project)} type="button">
                  Permanently delete
                </button>
              </>
            ) : (
              <button className="min-h-11 border border-accent px-4 py-2 font-mono text-xs text-accent hover:bg-accent hover:text-ground disabled:opacity-60" disabled={isProcessing} onClick={() => onUnpublish(project)} type="button">
                Unpublish
              </button>
            )}
            {isProcessing && <span className="self-center text-sm text-muted" role="status">Saving…</span>}
          </div>
        )}
      </section>
    </div>
  );
}

function AdminDashboard() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [unpublishedProjects, setUnpublishedProjects] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const [processingProjectId, setProcessingProjectId] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(getDashboardData)
      .then((dashboardData) => {
        if (active) {
          setProjects(dashboardData.projects);
          setUnpublishedProjects(dashboardData.unpublishedProjects || []);
          setPendingCount(dashboardData.pendingCount);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  function retryLoading() {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  }

  function closeProjectDetails() {
    setSelectedProject(null);
  }

  async function runProjectAction(project, action) {
    setActionError("");
    setProcessingProjectId(project.id);
    try {
      await action(project.id);
      setSelectedProject(null);
      setIsLoading(true);
      setLoadAttempt((attempt) => attempt + 1);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setProcessingProjectId(null);
    }
  }

  function confirmUnpublish(project) {
    if (window.confirm(`Unpublish “${project.title}”? It will disappear from the public showcase. Its project record, review history, and video files will be retained, and it can be republished later.`)) {
      runProjectAction(project, unpublishAdminProject);
    }
  }

  function confirmRepublish(project) {
    if (window.confirm(`Republish “${project.title}”? It will become visible in the public showcase again.`)) {
      runProjectAction(project, republishAdminProject);
    }
  }

  function confirmDelete(project) {
    const confirmed = window.confirm(`Permanently delete “${project.title}”? This removes the project, its review history, associated notifications, and all video files from storage. A minimal admin audit record will remain. This cannot be undone.`);
    if (!confirmed) return;
    const titleConfirmation = window.prompt(`Type the project title to confirm permanent deletion:\n${project.title}`);
    if (titleConfirmation !== project.title) {
      setActionError("The title did not match. The project was not deleted.");
      return;
    }
    runProjectAction(project, permanentlyDeleteAdminProject);
  }

  function handleSignOut() {
    setActionError("");
    try {
      Promise.resolve(signOutAdmin()).finally(() => navigate("/admin/login", { replace: true }));
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  }

  return (
    <div className="grid min-h-dvh grid-cols-[230px_minmax(0,1fr)] bg-ground font-display text-ink max-[900px]:grid-cols-1">
      <title>Practice School Admin — Dashboard</title>
      <Sidebar pendingCount={pendingCount} onSignOut={handleSignOut} />

      <main className="grid content-start gap-3 px-[clamp(24px,4vw,56px)] pt-[clamp(18px,2.4vw,30px)] pb-2">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-3">
          <div>
            <span className="mb-2 block font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
              Hosted Showcase · Admin Dashboard
            </span>
            <h1 className="text-[clamp(1.875rem,4vw,2.875rem)] leading-[0.96] font-semibold tracking-[-0.05em]">
              Project Management
            </h1>
            <p className="mt-2 text-[0.9375rem] text-muted">
              Review pending work and manage published or unpublished showcase projects.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="grid gap-[2px] border border-line bg-surface px-[14px] py-[10px]">
              <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
                Published
              </span>
              <strong className="text-xl font-semibold tracking-[-0.03em]">
                {isLoading || loadError ? "—" : projects.length}
              </strong>
            </div>
            <div className="grid gap-[2px] border border-line bg-surface px-[14px] py-[10px]">
              <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">Unpublished</span>
              <strong className="text-xl font-semibold tracking-[-0.03em]">{isLoading || loadError ? "—" : unpublishedProjects.length}</strong>
            </div>
            <div className="grid gap-[2px] border border-line bg-surface px-[14px] py-[10px]">
              <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
                Pending
              </span>
              <strong className="text-xl font-semibold tracking-[-0.03em] text-accent">
                {isLoading || loadError ? "—" : pendingCount}
              </strong>
            </div>
          </div>
        </header>

        {actionError && (
          <p
            className="border border-accent bg-surface px-4 py-3 text-sm"
            role="alert"
          >
            {actionError}
          </p>
        )}

        <button className="flex flex-wrap items-center justify-between gap-4 border border-accent bg-surface px-5 py-4 text-left hover:bg-[#1f201a]" onClick={() => navigate("/admin/approve")} type="button">
          <span><strong className="block">Pending Approval</strong><span className="text-sm text-muted">Open the review queue to inspect videos and approve or reject submissions.</span></span>
          <span className="font-mono text-accent">{pendingCount} pending · Review queue →</span>
        </button>

        {isLoading ? (
          <p
            className="border border-line bg-surface px-6 py-8 text-muted"
            role="status"
          >
            Loading hosted projects…
          </p>
        ) : loadError ? (
          <div className="grid gap-3 border border-line bg-surface px-6 py-8">
            <p className="text-accent" role="alert">
              {loadError}
            </p>
            <button
              className="min-h-11 w-fit border border-line px-4 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] hover:border-accent"
              onClick={retryLoading}
              type="button"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="grid gap-8">
            <section className="grid gap-3" aria-labelledby="published-projects-heading">
              <h2 id="published-projects-heading" className="text-xl font-medium">Published projects</h2>
              {projects.length ? <div className="grid grid-cols-3 gap-1.5 max-[1200px]:grid-cols-2 max-[900px]:grid-cols-1">{projects.map((project, index) => <ProjectCard index={index} key={project.id} onOpen={setSelectedProject} project={project} />)}</div> : <p className="border border-dashed border-line bg-surface px-5 py-6 text-muted">No published projects.</p>}
            </section>
            <section className="grid gap-3" aria-labelledby="unpublished-projects-heading">
              <h2 id="unpublished-projects-heading" className="text-xl font-medium">Unpublished projects</h2>
              {unpublishedProjects.length ? <div className="grid grid-cols-3 gap-1.5 max-[1200px]:grid-cols-2 max-[900px]:grid-cols-1">{unpublishedProjects.map((project, index) => <ProjectCard index={index} key={project.id} onOpen={setSelectedProject} project={project} />)}</div> : <p className="border border-dashed border-line bg-surface px-5 py-6 text-muted">No unpublished projects.</p>}
            </section>
          </div>
        )}
      </main>

      <ProjectDetailsModal
        onClose={closeProjectDetails}
        project={selectedProject}
        onUnpublish={confirmUnpublish}
        onRepublish={confirmRepublish}
        onDelete={confirmDelete}
        isProcessing={processingProjectId === selectedProject?.id}
      />
    </div>
  );
}

export default AdminDashboard;
