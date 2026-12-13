// Hosted-project tile used in the admin dashboard grid.
export default function ProjectCard({ project, index }) {
  const p = project;
  return (
    <button type="button" className="project-card" data-idx={index}>
      <div className="card-thumb">
        <img
          data-thumb-key={p.thumbnailKey || ""}
          src={p.poster || ""}
          alt={p.title || ""}
        />
        <span className="hosted-badge mono">Live</span>
      </div>
      <div className="card-body">
        <div style={{ display: "grid", gap: 8 }}>
          <div className="card-meta-top mono">
            <span>{`0${index + 1} · ${p.lead || ""}`}</span>
            <span>{p.category || ""}</span>
          </div>
          <h2>{p.title || ""}</h2>
          <p className="card-headline">{p.headline || ""}</p>
        </div>
        <div className="card-foot mono">
          <span style={{ color: "var(--muted)" }}>
            {(p.liveUrl || "No hosted link").replace(/^https?:\/\//, "")}
          </span>
          <span className="card-view-cta"> View ↗</span>
        </div>
      </div>
    </button>
  );
}
