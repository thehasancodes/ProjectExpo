import Footer from "./Footer.jsx";

// Admin sidebar (Dashboard / Approve).
export default function Sidebar({ active = "dashboard", pendingCount = 0 }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="sidebar-header">
          <a
            href="/admin-approve"
            id="notify-btn"
            className="notify-btn"
            aria-label="Pending approvals"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span
              id="notify-dot"
              className="notify-dot"
              hidden={pendingCount === 0}
            />
          </a>
          <div>
            <div className="brand-title">Practice School</div>
            <div className="brand-sub mono">Admin</div>
          </div>
        </div>
        <nav className="sidebar-nav" aria-label="Admin navigation">
          <a
            href="/admin-dashboard"
            className={"nav-item" + (active === "dashboard" ? " active" : "")}
          >
            <span>Dashboard</span>
            <span className="mono">01</span>
          </a>
          <a
            href="/admin-approve"
            className={"nav-item" + (active === "approve" ? " active" : "")}
          >
            <span>Approve</span>
            <span id="pending-nav-count" className="nav-count mono">
              {pendingCount}
            </span>
          </a>
        </nav>
      </div>
      <Footer className="sidebar-foot">
        <a href="/logout" className="logout-link mono">
          <span>Sign Out</span>
          <span>↗</span>
        </a>
      </Footer>
    </aside>
  );
}

const CURTAIN_ITEMS = [
  { id: "dashboard", idx: "01", label: "Dashboard", href: "/projects" },
  { id: "uploads", idx: "02", label: "Uploads", href: "/uploads" },
  { id: "profile", idx: "03", label: "Profile", href: "/profile" },
  { id: "auth", idx: "04", label: "Log in / Sign up", href: "/signup" },
];

// Slide-out "curtain" menu on the public pages. `asButtons` renders buttons that the
// page script routes (home); `withAuth` adds the Log in / Sign up item; children
// fill the footer strip.
export function CurtainSidebar({
  active,
  asButtons = false,
  withAuth = false,
  ariaLabel,
  children,
}) {
  const items = withAuth ? CURTAIN_ITEMS : CURTAIN_ITEMS.slice(0, 3);
  return (
    <aside
      id="curtain-sidebar"
      className="curtain-sidebar fixed top-0 right-[clamp(20px,5vw,72px)] z-[43] grid w-[min(320px,calc(100vw-40px))] gap-[28px] border border-line border-t-0 bg-[rgba(26,27,22,0.96)] px-[28px] pt-[36px] pb-[32px] shadow-[0_32px_80px_rgba(0,0,0,0.65)] [transform-origin:top_center] [clip-path:inset(0_0_100%_0)] translate-y-[-18px] opacity-0 pointer-events-none transition-[clip-path,transform,opacity] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
      aria-label={ariaLabel}
      aria-hidden="true"
    >
      <div className="curtain-header flex items-center justify-between border-b border-line pb-[16px] pr-[44px]">
        <span className="mono text-accent">Menu</span>
        <span className="mono text-muted">
          Practice School
        </span>
      </div>
      <nav className="curtain-nav grid gap-[6px]">
        {items.map((item) => {
          const isActive = active === item.id;
          const cls = `curtain-item flex items-baseline justify-between border border-transparent px-[12px] py-[14px] transition-[border-color,background-color,transform] duration-200 hover:translate-x-[4px] hover:border-line hover:bg-[rgba(17,18,14,0.6)] ${
            isActive ? "border-accent bg-[rgba(255,77,46,0.08)]" : ""
          }`;
          const inner = (
            <>
              <span className="curtain-item-left flex items-baseline gap-[14px]">
                <span className={`curtain-item-idx mono text-muted ${isActive ? "text-accent" : ""}`}>{item.idx}</span>
                <span className="curtain-item-label text-[1.5rem] font-medium tracking-[-0.04em]">{item.label}</span>
              </span>
              <span className="mono">↗</span>
            </>
          );
          return asButtons ? (
            <button key={item.id} className={cls} data-nav={item.id}>
              {inner}
            </button>
          ) : (
            <a key={item.id} href={item.href} className={cls}>
              {inner}
            </a>
          );
        })}
      </nav>
      {children && <Footer className="curtain-footer mono flex items-center justify-between border-t border-line pt-[16px] text-muted">{children}</Footer>}
    </aside>
  );
}
