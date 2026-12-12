import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/SidebarAdmin.jsx'
import { signOutAdmin } from '../services/authServiceAdmin.js'
import {
  approvePendingProject,
  getApprovalData,
  rejectPendingProject,
} from '../services/projectServiceAdmin.js'

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.'
}

function MediaCheck({ detail, label }) {
  const isAvailable = typeof detail === 'string' && detail.trim().length > 0

  return (
    <div className="flex items-center justify-between gap-3 border border-line bg-ground px-3 py-[9px] text-xs">
      <span>{isAvailable ? detail : `${label} details unavailable`}</span>
      <span
        className={`shrink-0 font-mono text-[0.6875rem] uppercase tracking-[0.1em] ${
          isAvailable ? 'text-[#a5b8a0]' : 'text-accent'
        }`}
      >
        {isAvailable ? 'OK' : 'Missing'}
      </span>
    </div>
  )
}

function ExternalProjectLink({ href, children }) {
  const isHttpLink = typeof href === 'string' && /^https?:\/\//i.test(href)

  if (!isHttpLink) {
    return (
      <span className="border border-line bg-ground px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
        {children} unavailable
      </span>
    )
  }

  return (
    <a
      className="inline-flex min-h-11 items-center border border-line bg-ground px-3 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] transition-colors duration-200 hover:border-accent motion-reduce:transition-none"
      href={href}
      rel="noreferrer"
      target="_blank"
    >
      {children} ↗
    </a>
  )
}

function ReviewCard({ project, isProcessing, onApprove, onReject }) {
  const members = Array.isArray(project.members) ? project.members : []

  return (
    <article className="grid gap-5 border border-line bg-surface p-[clamp(20px,3vw,28px)]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
        <div>
          <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
            {project.submittedAt || 'Submission date unavailable'}
          </span>
          <h2 className="mt-1 text-[1.625rem] font-medium tracking-[-0.04em]">
            {project.title}
          </h2>
        </div>
        <span className="border border-accent px-2.5 py-[5px] font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
          Pending Review
        </span>
      </div>

      <div className="grid grid-cols-[minmax(15rem,min(36vw,26.25rem))_minmax(0,1fr)] items-start gap-[22px] max-[900px]:grid-cols-1">
        <div className="grid gap-[10px]">
          <img
            alt={`${project.title} thumbnail`}
            className="block aspect-video w-full border border-line bg-[#080906] object-cover"
            src={project.poster}
          />
          <div className="grid gap-2">
            <MediaCheck detail={project.clipInfo} label="Clip" />
            <MediaCheck detail={project.videoInfo} label="Main video" />
            <MediaCheck detail={project.thumbInfo} label="Thumbnail" />
          </div>
        </div>

        <div className="grid gap-4">
          <p className="text-[0.9375rem] leading-[1.6] text-muted">
            {project.description}
          </p>

          <div className="flex flex-wrap gap-[10px]">
            <ExternalProjectLink href={project.github}>GitHub Repo</ExternalProjectLink>
            <ExternalProjectLink href={project.liveUrl}>Hosted Site</ExternalProjectLink>
          </div>

          <div className="grid gap-2">
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
              Team Members ({members.length})
            </span>
            <div className="flex flex-wrap gap-2">
              {members.length === 0 ? (
                <span className="border border-line bg-ground px-[10px] py-1.5 text-xs text-muted">
                  No team members listed
                </span>
              ) : (
                members.map((member, index) => (
                  <div
                    className="inline-flex items-center gap-2 border border-line bg-ground px-[10px] py-1.5 text-xs"
                    key={`${member.email || member.name}-${index}`}
                  >
                    <span>{member.name}</span>
                    <span className="font-mono text-[0.6875rem] text-muted">
                      {member.email || 'Email unavailable'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
        <button
          className="min-h-11 border border-line px-[18px] py-[11px] font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted transition-colors duration-200 hover:border-accent hover:text-accent disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none"
          disabled={isProcessing}
          onClick={onReject}
          type="button"
        >
          Reject
        </button>
        <button
          className="min-h-11 bg-accent px-[22px] py-3 font-semibold text-ground transition-colors duration-200 hover:bg-ink disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none"
          disabled={isProcessing}
          onClick={onApprove}
          type="button"
        >
          Approve &amp; Publish ✓
        </button>
      </div>
    </article>
  )
}

function AdminApprove() {
  const navigate = useNavigate()
  const [pendingProjects, setPendingProjects] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionNotice, setActionNotice] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [processingId, setProcessingId] = useState(null)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(getApprovalData)
      .then(({ pendingProjects: projects }) => {
        if (active) {
          setPendingProjects(projects)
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

  function handleDecision(project, decision) {
    setActionError('')
    setActionNotice('')
    setProcessingId(project.id)

    try {
      const result =
        decision === 'approve'
          ? approvePendingProject(project.id)
          : rejectPendingProject(project.id)
      setPendingProjects(result.pendingProjects)
      setActionNotice(
        decision === 'approve'
          ? `${project.title} approved and published.`
          : `${project.title} rejected and moved to the rejection archive.`,
      )
    } catch (error) {
      setActionError(getErrorMessage(error))
    } finally {
      setProcessingId(null)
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

  const pendingCount = pendingProjects.length

  return (
    <div className="grid min-h-dvh grid-cols-[230px_minmax(0,1fr)] bg-ground font-display text-ink max-[900px]:grid-cols-1">
      <title>Practice School Admin — Approve</title>
      <Sidebar pendingCount={pendingCount} onSignOut={handleSignOut} />

      <main className="grid content-start gap-7 px-[clamp(24px,4vw,56px)] pt-[clamp(28px,4vw,48px)] pb-[72px]">
        <header className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-[22px]">
          <div>
            <span className="mb-2 block font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
              Pending Queue · Review &amp; Approval
            </span>
            <h1 className="text-[clamp(1.875rem,4vw,2.875rem)] leading-[0.96] font-semibold tracking-[-0.05em]">
              Pending Approvals
            </h1>
            <p className="mt-2 text-[0.9375rem] text-muted">
              Inspect submitted walkthroughs, 15-second clips, thumbnails,
              links, and team pairs before publishing to the showcase.
            </p>
          </div>
          <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
            {isLoading
              ? 'Loading queue'
              : pendingCount === 0
                ? 'All Caught Up'
                : `${pendingCount} Awaiting Review`}
          </span>
        </header>

        {actionError && (
          <p className="border border-accent bg-surface px-4 py-3 text-sm" role="alert">
            {actionError}
          </p>
        )}
        {actionNotice && (
          <p className="border border-line bg-surface px-4 py-3 text-sm text-[#a5b8a0]" role="status">
            {actionNotice}
          </p>
        )}

        {isLoading ? (
          <p className="border border-line bg-surface px-6 py-8 text-muted" role="status">
            Loading pending submissions…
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
        ) : pendingCount === 0 ? (
          <div className="grid gap-[10px] border border-line bg-surface px-6 py-12 text-center">
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-[#a5b8a0]">
              Queue Clear
            </span>
            <h2 className="text-2xl font-medium tracking-[-0.04em]">
              No pending approvals
            </h2>
            <p className="text-sm text-muted">
              All submitted student projects have been reviewed.
            </p>
          </div>
        ) : (
          <div className="grid gap-[22px]">
            {pendingProjects.map((project) => (
              <ReviewCard
                isProcessing={processingId !== null}
                key={project.id}
                onApprove={() => handleDecision(project, 'approve')}
                onReject={() => handleDecision(project, 'reject')}
                project={project}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default AdminApprove