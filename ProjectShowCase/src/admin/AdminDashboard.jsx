import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/SidebarAdmin.jsx'
import { signOutAdmin } from '../services/authServiceAdmin.js'
import { demoPosterFallback } from '../demo/media.js'
import {
  getDashboardData,
  removePublishedProject,
  updatePublishedProject,
} from '../services/projectServiceAdmin.js'

// Keep project reads and writes in the shared service, not in this UI component.
const fieldClass =
  'w-full border border-line bg-ground px-[13px] py-[11px] font-display text-sm text-ink outline-none focus:border-accent'
const fieldLabelClass =
  'font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted'

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.'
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
            event.currentTarget.src = demoPosterFallback
          }}
          src={project.poster || demoPosterFallback}
        />
        <span className="absolute top-3 left-3 border border-line bg-ground/85 px-[9px] py-1 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-[#a5b8a0]">
          Live
        </span>
      </div>
      <div className="grid content-between gap-1.5 p-2.5">
        <div className="grid gap-1">
          <div className="flex items-center justify-between gap-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
            <span className="min-w-0 truncate">
              {String(index + 1).padStart(2, '0')} · {project.lead}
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
            {project.liveUrl.replace(/^https?:\/\//, '')}
          </span>
          <span className="shrink-0 text-accent">View / Edit ↗</span>
        </div>
      </div>
    </button>
  )
}

function ProjectEditModal({
  project,
  draft,
  error,
  isSaving,
  isSaved,
  onChange,
  onClose,
  onRemove,
  onSave,
}) {
  if (!project || !draft) {
    return null
  }

  return (
    <div
      className="fixed inset-0 z-[60] grid items-start justify-items-center overflow-y-auto bg-[rgba(17,18,14,0.78)] px-[clamp(16px,4vw,48px)] py-9 backdrop-blur-[10px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section
        aria-labelledby="edit-modal-heading"
        aria-modal="true"
        className="grid w-full max-w-[760px] gap-[22px] border border-line bg-surface p-[clamp(22px,3vw,34px)]"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
              View &amp; Edit Project
            </span>
            <h2
              className="text-[1.625rem] font-semibold tracking-[-0.04em]"
              id="edit-modal-heading"
            >
              {draft.title || 'Project Details'}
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
          alt={draft.title}
          className="aspect-video max-h-[280px] w-full border border-line bg-[#080906] object-cover"
          onError={(event) => {
            event.currentTarget.src = demoPosterFallback
          }}
          src={draft.poster || demoPosterFallback}
        />

        <form className="grid gap-4" onSubmit={onSave}>
          <div className="grid grid-cols-2 gap-[14px] max-[900px]:grid-cols-1">
            <label className="grid gap-[6px]">
              <span className={fieldLabelClass}>Project Name</span>
              <input
                className={fieldClass}
                name="title"
                onChange={onChange}
                required
                type="text"
                value={draft.title}
              />
            </label>
            <label className="grid gap-[6px]">
              <span className={fieldLabelClass}>Category</span>
              <input
                className={fieldClass}
                name="category"
                onChange={onChange}
                required
                type="text"
                value={draft.category}
              />
            </label>
          </div>

          <label className="grid gap-[6px]">
            <span className={fieldLabelClass}>Headline</span>
            <input
              className={fieldClass}
              name="headline"
              onChange={onChange}
              required
              type="text"
              value={draft.headline}
            />
          </label>

          <label className="grid gap-[6px]">
            <span className={fieldLabelClass}>Description</span>
            <textarea
              className={`${fieldClass} min-h-[92px] resize-y leading-[1.5]`}
              name="description"
              onChange={onChange}
              required
              value={draft.description}
            />
          </label>

          <div className="grid grid-cols-2 gap-[14px] max-[900px]:grid-cols-1">
            <label className="grid gap-[6px]">
              <span className={fieldLabelClass}>GitHub Repository</span>
              <input
                className={fieldClass}
                name="github"
                onChange={onChange}
                required
                type="url"
                value={draft.github}
              />
            </label>
            <label className="grid gap-[6px]">
              <span className={fieldLabelClass}>Hosted Website</span>
              <input
                className={fieldClass}
                name="liveUrl"
                onChange={onChange}
                required
                type="url"
                value={draft.liveUrl}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-[14px] max-[900px]:grid-cols-1">
            <label className="grid gap-[6px]">
              <span className={fieldLabelClass}>Team Lead</span>
              <input
                className={fieldClass}
                name="lead"
                onChange={onChange}
                required
                type="text"
                value={draft.lead}
              />
            </label>
            <label className="grid gap-[6px]">
              <span className={fieldLabelClass}>Tech Stack (comma separated)</span>
              <input
                className={fieldClass}
                name="stack"
                onChange={onChange}
                required
                type="text"
                value={draft.stack}
              />
            </label>
          </div>

          {error && (
            <p className="border border-accent px-3 py-2 text-sm" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-[14px]">
            <button
              className="min-h-11 border border-line px-4 py-[11px] font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted hover:border-accent hover:text-accent"
              onClick={onRemove}
              type="button"
            >
              Remove from Hosted
            </button>
            <div className="flex items-center gap-3.5">
              {isSaved && (
                <span className="font-mono text-xs text-[#a5b8a0]" role="status">
                  Saved ✓
                </span>
              )}
              <button
                className="bg-accent px-[22px] py-3 font-semibold text-ground transition-colors duration-200 hover:bg-ink disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}

function AdminDashboard() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [pendingCount, setPendingCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [editingProject, setEditingProject] = useState(null)
  const [draft, setDraft] = useState(null)
  const [modalError, setModalError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(getDashboardData)
      .then((dashboardData) => {
        if (active) {
          setProjects(dashboardData.projects)
          setPendingCount(dashboardData.pendingCount)
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(getErrorMessage(error))
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [loadAttempt])

  function retryLoading() {
    setLoadError('')
    setIsLoading(true)
    setLoadAttempt((attempt) => attempt + 1)
  }

  function openEditor(project) {
    setEditingProject(project)
    setDraft({ ...project })
    setModalError('')
    setIsSaved(false)
  }

  function closeEditor() {
    setEditingProject(null)
    setDraft(null)
    setModalError('')
    setIsSaved(false)
  }

  function handleFieldChange(event) {
    const { name, value } = event.currentTarget
    setDraft((currentDraft) => ({ ...currentDraft, [name]: value }))
    setIsSaved(false)
    setModalError('')
  }

  function handleSave(event) {
    event.preventDefault()
    if (!editingProject || !draft) {
      return
    }

    setIsSaving(true)
    setModalError('')

    try {
      const updatedProjects = updatePublishedProject(editingProject.id, {
        title: draft.title.trim(),
        category: draft.category.trim(),
        headline: draft.headline.trim(),
        description: draft.description.trim(),
        github: draft.github.trim(),
        liveUrl: draft.liveUrl.trim(),
        lead: draft.lead.trim(),
        stack: draft.stack.trim(),
      })
      const updatedProject = updatedProjects.find(
        (project) => project.id === editingProject.id,
      )

      setProjects(updatedProjects)
      setEditingProject(updatedProject)
      setDraft({ ...updatedProject })
      setIsSaved(true)
    } catch (error) {
      setModalError(getErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  function handleRemove() {
    if (!editingProject) {
      return
    }

    if (!window.confirm(`Remove "${editingProject.title}" from the hosted showcase?`)) {
      return
    }

    setModalError('')
    try {
      setProjects(removePublishedProject(editingProject.id))
      closeEditor()
    } catch (error) {
      setModalError(getErrorMessage(error))
    }
  }

  function handleSignOut() {
    setActionError('')
    try {
      signOutAdmin()
      navigate('/admin/login', { replace: true })
    } catch (error) {
      setActionError(getErrorMessage(error))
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
              Approved Projects
            </h1>
            <p className="mt-2 text-[0.9375rem] text-muted">
              Currently hosted Practice School projects. Click any project to
              view or edit its published details.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="grid gap-[2px] border border-line bg-surface px-[14px] py-[10px]">
              <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
                Hosted
              </span>
              <strong className="text-xl font-semibold tracking-[-0.03em]">
                {isLoading || loadError ? '—' : projects.length}
              </strong>
            </div>
            <div className="grid gap-[2px] border border-line bg-surface px-[14px] py-[10px]">
              <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
                Pending
              </span>
              <strong className="text-xl font-semibold tracking-[-0.03em] text-accent">
                {isLoading || loadError ? '—' : pendingCount}
              </strong>
            </div>
          </div>
        </header>

        {actionError && (
          <p className="border border-accent bg-surface px-4 py-3 text-sm" role="alert">
            {actionError}
          </p>
        )}

        {isLoading ? (
          <p className="border border-line bg-surface px-6 py-8 text-muted" role="status">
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
        ) : projects.length === 0 ? (
          <div className="grid gap-2 border border-line bg-surface px-6 py-12 text-center">
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-[#a5b8a0]">
              Showcase Clear
            </span>
            <h2 className="text-2xl font-medium tracking-[-0.04em]">
              No hosted projects
            </h2>
            <p className="text-sm text-muted">
              Published projects will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 max-[1200px]:grid-cols-2 max-[900px]:grid-cols-1">
            {projects.map((project, index) => (
              <ProjectCard
                index={index}
                key={project.id}
                onOpen={openEditor}
                project={project}
              />
            ))}
          </div>
        )}
      </main>

      <ProjectEditModal
        draft={draft}
        error={modalError}
        isSaved={isSaved}
        isSaving={isSaving}
        onChange={handleFieldChange}
        onClose={closeEditor}
        onRemove={handleRemove}
        onSave={handleSave}
        project={editingProject}
      />
    </div>
  )
}

export default AdminDashboard