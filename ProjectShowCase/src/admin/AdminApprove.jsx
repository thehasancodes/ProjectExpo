import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/SidebarAdmin.jsx'
import { demoPosterFallback } from '../demo/media.js'
import { signOutAdmin } from '../services/authServiceAdmin.js'
import { getProjectFileUrl } from '../services/projectService.js'
import { getAdminProjectMedia } from '../services/projectService.js'
import { isApiMode } from '../services/dataMode.js'
import {
  approvePendingProject,
  getApprovalData,
  rejectPendingProject,
} from '../services/projectServiceAdmin.js'

// Approval actions update the same store read by the dashboard and showcase.
function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.'
}

function useProjectMedia(project, fallbackUrl = '') {
  const key = project.walkthroughKey
  const projectId = project.id
  const canLoadApiMedia = isApiMode && project.mediaStatus === 'ready'
  const [url, setUrl] = useState(key || canLoadApiMedia ? '' : fallbackUrl)
  const [isLoading, setIsLoading] = useState(Boolean(key || canLoadApiMedia))
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let objectUrl = ''

    Promise.resolve()
      .then(() => {
        setIsLoading(Boolean(key || canLoadApiMedia))
        setError('')
        if (canLoadApiMedia) return getAdminProjectMedia(projectId).then((media) => media?.videoUrl || '')
        return key ? getProjectFileUrl(key) : fallbackUrl
      })
      .then((resolvedUrl) => {
        const mediaUrl = resolvedUrl || ''
        if (active) {
          objectUrl = key ? mediaUrl : ''
          setUrl(mediaUrl)
        } else if (mediaUrl.startsWith('blob:')) {
          URL.revokeObjectURL(mediaUrl)
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(getErrorMessage(loadError))
          setUrl(fallbackUrl)
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
      if (objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [fallbackUrl, key, projectId, canLoadApiMedia])

  return { error, isLoading, setError, setUrl, url }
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
  const video = useProjectMedia(project, project.videoUrl || '')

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
          {video.url ? (
            <video
              aria-label={`${project.title} walkthrough video`}
              className="block aspect-video w-full border border-line bg-[#080906]"
              controls
              onError={() => {
                video.setError('The walkthrough video could not be played.')
                video.setUrl('')
              }}
              preload="metadata"
              src={video.url}
            >
              Your browser does not support video playback.
            </video>
          ) : project.poster ? (
            <div className="relative">
              <img
                alt={`${project.title} poster`}
                className="block aspect-video w-full border border-line bg-[#080906] object-cover"
                onError={(event) => {
                  event.currentTarget.src = demoPosterFallback
                }}
                src={project.poster}
              />
              <p className="absolute inset-x-0 bottom-0 bg-ground/85 px-3 py-2 text-xs text-muted" role="status">
                {video.isLoading
                  ? 'Preparing walkthrough preview…'
                  : video.error || 'Walkthrough video unavailable'}
              </p>
            </div>
          ) : (
            <p className="grid aspect-video place-items-center border border-line bg-ground px-3 py-3 text-xs text-muted" role="status">
              {video.isLoading
                ? 'Preparing walkthrough preview…'
                : video.error || 'Walkthrough video unavailable'}
            </p>
          )}
          <div className="grid gap-2">
            <MediaCheck detail={project.videoInfo} label="Main video" />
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
          disabled={isProcessing || Boolean(project.mediaStatus && project.mediaStatus !== 'ready')}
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
  const [rejectionTarget, setRejectionTarget] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')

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

  async function handleDecision(project, decision, reason) {
    setActionError('')
    setActionNotice('')
    setProcessingId(project.id)

    try {
      const result = await (
        decision === 'approve'
          ? approvePendingProject(project.id)
          : rejectPendingProject(project.id, reason)
      )
      if (Array.isArray(result?.pendingProjects)) setPendingProjects(result.pendingProjects)
      else setPendingProjects((projects) => projects.filter((item) => item.id !== project.id))
      setActionNotice(
        decision === 'approve'
          ? `${project.title} approved and published.`
          : `${project.title} rejected. The student can now review your feedback.`,
      )
      if (decision === 'reject') {
        setRejectionTarget(null)
        setRejectionReason('')
      }
    } catch (error) {
      setActionError(getErrorMessage(error))
    } finally {
      setProcessingId(null)
    }
  }

  function requestApproval(project) {
    if (window.confirm(`Approve and publish "${project.title}"?`)) {
      handleDecision(project, 'approve')
    }
  }

  async function handleSignOut() {
    setActionError('')
    try {
      await signOutAdmin()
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
              Review the main walkthrough video, links, and team members before
              publishing submissions to the showcase.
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
                onApprove={() => requestApproval(project)}
                onReject={() => {
                  setActionError('')
                  setRejectionTarget(project)
                  setRejectionReason('')
                }}
                project={project}
              />
            ))}
          </div>
        )}
      </main>
      {rejectionTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
          <form
            aria-labelledby="rejection-dialog-title"
            aria-modal="true"
            className="grid w-full max-w-xl gap-4 border border-line bg-surface p-6 shadow-2xl"
            onSubmit={(event) => {
              event.preventDefault()
              handleDecision(rejectionTarget, 'reject', rejectionReason)
            }}
            role="dialog"
          >
            <div>
              <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
                Review feedback
              </span>
              <h2 className="mt-1 text-xl font-medium" id="rejection-dialog-title">
                Reject {rejectionTarget.title}
              </h2>
              <p className="mt-2 text-sm text-muted">
                Provide a reason so the student knows what to address before resubmitting.
              </p>
            </div>
            <label className="grid gap-2 text-sm" htmlFor="rejection-reason">
              Rejection reason
              <textarea
                autoFocus
                className="min-h-32 resize-y border border-line bg-ground px-3 py-2 text-ink outline-none focus:border-accent"
                id="rejection-reason"
                maxLength={2000}
                onChange={(event) => setRejectionReason(event.target.value)}
                required
                value={rejectionReason}
              />
            </label>
            {actionError && (
              <p className="text-sm text-accent" role="alert">
                {actionError}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-3">
              <button
                className="min-h-11 border border-line px-4 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] hover:border-accent"
                onClick={() => setRejectionTarget(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="min-h-11 bg-accent px-4 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-ground disabled:cursor-wait disabled:opacity-60"
                disabled={processingId !== null}
                type="submit"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AdminApprove
