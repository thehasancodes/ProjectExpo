import { Link, NavLink } from 'react-router-dom'

const navigationClass =
  'flex items-center justify-between border border-transparent px-3 py-[11px] text-[0.9375rem] font-medium transition-colors duration-200 hover:border-line hover:bg-ground/55 motion-reduce:transition-none'

function Sidebar({ pendingCount, onSignOut }) {
  return (
    <aside className="sticky top-0 flex h-dvh flex-col justify-between border-r border-line bg-surface px-[18px] pt-[22px] pb-6 max-[900px]:static max-[900px]:h-auto max-[900px]:gap-4 max-[900px]:border-r-0 max-[900px]:border-b">
      <div className="grid gap-7">
        <div className="flex items-center gap-3">
          <Link
            aria-label="Pending approvals"
            className="relative grid size-11 shrink-0 place-items-center border border-line bg-ground text-ink transition-colors duration-200 hover:border-accent hover:text-accent motion-reduce:transition-none"
            to="/admin/approve"
          >
            <svg
              aria-hidden="true"
              className="size-[17px] fill-none stroke-current stroke-[1.8]"
              viewBox="0 0 24 24"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {pendingCount > 0 && (
              <span className="absolute top-[6px] right-[7px] size-[7px] rounded-full bg-accent ring-2 ring-ground" />
            )}
          </Link>
          <div>
            <div className="text-base leading-[1.1] font-extrabold tracking-[-0.04em]">
              Practice School
            </div>
            <div className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted">
              Admin
            </div>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="grid gap-[6px]">
          <NavLink
            className={({ isActive }) =>
              `${navigationClass} ${
                isActive
                  ? 'border-accent bg-accent/10 text-ink'
                  : 'text-ink'
              }`
            }
            end
            to="/admin/dashboard"
          >
            <span>Dashboard</span>
            <span className="font-mono text-[0.6875rem]">01</span>
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              `${navigationClass} ${
                isActive
                  ? 'border-accent bg-accent/10 text-ink'
                  : 'text-ink'
              }`
            }
            to="/admin/approve"
          >
            <span>Approve</span>
            <span className="font-mono text-[0.6875rem] text-accent">
              {pendingCount}
            </span>
          </NavLink>
        </nav>
      </div>

      <div className="grid gap-[10px] border-t border-line pt-4">
        <button
          className="flex min-h-11 items-center justify-between px-1 py-2 text-left font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted transition-colors duration-200 hover:text-accent motion-reduce:transition-none"
          onClick={onSignOut}
          type="button"
        >
          <span>Sign Out</span>
          <span aria-hidden="true">↗</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar