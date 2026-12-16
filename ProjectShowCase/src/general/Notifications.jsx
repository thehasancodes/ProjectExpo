import { useEffect, useState } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import { CurtainSidebar } from "../components/Sidebar.jsx";
import {
  clearNotifications,
  deleteNotification,
  getNotifications,
  markNotificationRead,
} from "../services/projectService.js";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    let active = true;
    getNotifications()
      .then((items) => { if (active) setNotifications(items); })
      .catch((error) => { if (active) setLoadError(error instanceof Error ? error.message : "Unable to load notifications."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  async function handleMarkRead(notification) {
    setActionError("");
    setBusyId(notification.id);
    try {
      await markNotificationRead(notification.id);
      setNotifications((items) => items.map((item) => item.id === notification.id
        ? { ...item, readAt: item.readAt || new Date().toISOString() }
        : item));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to update this notification.");
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(notification) {
    setActionError("");
    setBusyId(notification.id);
    try {
      await deleteNotification(notification.id);
      setNotifications((items) => items.filter((item) => item.id !== notification.id));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to remove this notification.");
    } finally {
      setBusyId("");
    }
  }

  async function handleClearInbox() {
    if (!notifications.length || !window.confirm("Clear all notifications from your inbox? Any email notifications already queued will still be delivered.")) return;
    setActionError("");
    setIsClearing(true);
    try {
      await clearNotifications();
      setNotifications([]);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to clear your inbox.");
    } finally {
      setIsClearing(false);
    }
  }

  const unreadCount = notifications.filter((item) => !item.readAt).length;

  return (
    <div className="min-h-dvh overflow-x-hidden bg-ground font-display text-[1.0625rem] leading-[1.5] text-ink antialiased">
      <Header
        className="fixed inset-x-0 top-0 z-20 flex items-center justify-between bg-[linear-gradient(180deg,rgba(17,18,14,0.88),transparent)] px-[clamp(20px,5vw,72px)] py-[24px]"
        logoClassName="flex items-center gap-[11px] text-[1.375rem] font-extrabold tracking-[-0.04em]"
        logoHref="/projects"
        markClassName="inline-block size-[14px] shrink-0 rotate-45 bg-accent"
      >
        <span className="header-note mono mr-[56px] text-muted max-[720px]:hidden">Student Inbox</span>
      </Header>
      <Button id="pull-ribbon" className="pull-ribbon fixed top-0 right-[clamp(20px,5vw,72px)] z-[44] flex h-[54px] w-[36px] flex-col items-center justify-end gap-[4px] overflow-hidden bg-accent pb-[14px] text-ground shadow-[0_10px_26px_rgba(0,0,0,0.38)] [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%_-_10px),0_100%)] transition-[height,background-color] duration-[420ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:h-[64px]" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="curtain-sidebar">
        <span className="absolute top-0 left-1/2 h-[18px] w-px -translate-x-1/2 bg-[rgba(17,18,14,0.28)]" />
        <span className="pull-ribbon-icon font-mono text-[0.6875rem] font-medium leading-none transition-transform duration-[350ms]">&darr;</span>
      </Button>
      <div id="curtain-backdrop" className="curtain-backdrop pointer-events-none fixed inset-0 z-[41] bg-[rgba(17,18,14,0.45)] opacity-0 backdrop-blur-[4px] transition-opacity duration-[400ms]" aria-hidden="true" />
      <CurtainSidebar active="notifications">
        <a href="/logout">Sign Out &rarr;</a>
      </CurtainSidebar>

      <main className="min-h-screen px-[clamp(20px,5vw,72px)] pt-[122px] pb-[84px]">
        <div className="mx-auto grid w-full max-w-[900px] gap-8">
          <header className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
            <div>
              <span className="mono mb-2 block text-accent">Your account</span>
              <h1 className="text-[clamp(2rem,5vw,3.25rem)] leading-[0.96] font-semibold tracking-[-0.05em]">Notifications</h1>
              <p className="mt-3 text-muted">{unreadCount} unread · {notifications.length} in your inbox</p>
            </div>
            <button
              className="min-h-11 border border-line px-4 py-2 font-mono text-xs uppercase tracking-[0.08em] text-muted hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isLoading || isClearing || notifications.length === 0}
              onClick={handleClearInbox}
              type="button"
            >
              {isClearing ? "Clearing…" : "Clear inbox"}
            </button>
          </header>

          {actionError && <p className="border border-accent bg-surface px-4 py-3 text-sm" role="alert">{actionError}</p>}
          {isLoading ? (
            <p className="border border-line bg-surface px-6 py-8 text-muted" role="status">Loading notifications…</p>
          ) : loadError ? (
            <p className="border border-line bg-surface px-6 py-8 text-accent" role="alert">{loadError}</p>
          ) : notifications.length === 0 ? (
            <div className="grid gap-2 border border-dashed border-line px-6 py-10 text-center">
              <h2 className="text-xl font-medium">Your inbox is clear</h2>
              <p className="text-sm text-muted">Updates about your project submissions will appear here.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {notifications.map((notification) => (
                <article className={`flex flex-wrap items-start justify-between gap-5 border bg-surface px-5 py-4 ${notification.readAt ? "border-line" : "border-accent/60"}`} key={notification.id}>
                  <div className="grid min-w-0 flex-1 gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-medium">{notification.title}</h2>
                      {!notification.readAt && <span className="font-mono text-[0.625rem] uppercase tracking-[0.08em] text-accent">Unread</span>}
                    </div>
                    <p className="text-sm text-muted">{notification.message}</p>
                    <time className="mt-1 font-mono text-xs text-muted" dateTime={notification.createdAt}>
                      {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ""}
                    </time>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    {!notification.readAt && <button className="font-mono text-xs text-accent underline disabled:opacity-50" disabled={busyId === notification.id} onClick={() => handleMarkRead(notification)} type="button">Mark read</button>}
                    <button className="font-mono text-xs text-muted underline hover:text-accent disabled:opacity-50" disabled={busyId === notification.id} onClick={() => handleDelete(notification)} type="button">Delete</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <CustomCursor />
    </div>
  );
}
