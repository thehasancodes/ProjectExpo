import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import CustomCursor from "../components/CustomCursor.jsx";
import { signInAdmin } from "../services/authServiceAdmin.js";
import { isApiMode } from "../services/dataMode.js";

// Replace the demo sign-in service with the admin auth API when its contract exists.
function AdminLogin() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  if (isApiMode) return <Navigate to="/login?next=%2Fadmin%2Fdashboard" replace />;

  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);

    try {
      signInAdmin({
        email: formData.get("email"),
        password: formData.get("password"),
      });
      navigate("/admin/dashboard");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to sign in. Please try again.",
      );
    }
  }

  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-ground font-display text-[1.0625rem] leading-[1.5] text-ink antialiased">
      <header className="flex items-center justify-between gap-4 px-[clamp(20px,5vw,72px)] py-6 max-[380px]:gap-2">
        <div className="flex items-center gap-[11px] text-xl font-extrabold tracking-[-0.04em] max-[380px]:text-[1.125rem]">
          <span
            aria-hidden="true"
            className="size-[13px] rotate-45 bg-accent"
          />
          <span>Practice School</span>
        </div>
        <span className="border border-line bg-surface px-3 py-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted max-[380px]:px-2 max-[380px]:text-[0.625rem]">
          Admin Portal
        </span>
      </header>

      <main className="grid place-items-center px-[clamp(20px,5vw,72px)] pt-6 pb-16">
        <section
          aria-label="Admin Login"
          className="grid w-full max-w-[460px] gap-[26px] border border-line bg-surface p-[clamp(28px,4vw,44px)]"
        >
          <div className="grid gap-[10px]">
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
              Restricted Access
            </span>
            <h1 className="text-[clamp(2rem,4vw,2.625rem)] leading-[0.98] font-semibold tracking-[-0.05em]">
              Admin sign in.
            </h1>
            <p className="text-[0.9375rem] text-muted">
              Sign in with your Practice School administrator credentials to
              view published projects and review pending student submissions.
            </p>
          </div>

          <form className="grid gap-[18px]" onSubmit={handleSubmit}>
            <div className="grid gap-[7px]">
              <label className="text-sm font-medium" htmlFor="admin-email">
                Admin Email
              </label>
              <input
                autoComplete="username"
                className="w-full border border-line bg-ground px-[15px] py-[13px] font-display text-[0.9375rem] text-ink outline-none transition-colors duration-200 placeholder:text-[#6d6d64] focus:border-accent motion-reduce:transition-none"
                id="admin-email"
                name="email"
                placeholder="admin@practiceschool.edu"
                required
                type="email"
              />
            </div>

            <div className="grid gap-[7px]">
              <label className="text-sm font-medium" htmlFor="admin-password">
                Password
              </label>
              <input
                autoComplete="current-password"
                className="w-full border border-line bg-ground px-[15px] py-[13px] font-display text-[0.9375rem] text-ink outline-none transition-colors duration-200 placeholder:text-[#6d6d64] focus:border-accent motion-reduce:transition-none"
                id="admin-password"
                name="password"
                placeholder="Enter admin password"
                required
                type="password"
              />
            </div>

            {error && (
              <p
                aria-live="polite"
                className="border border-accent px-3 py-2 text-sm text-ink"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              className="mt-1 flex min-h-11 items-center justify-center gap-[10px] bg-accent px-6 py-[15px] text-[0.9375rem] font-semibold text-ground transition-colors duration-200 hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
              type="submit"
            >
              Sign In to Admin <span aria-hidden="true">→</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line pt-4 text-[0.8125rem] text-muted">
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em]">
              Cohort ’26 Operations
            </span>
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-accent">
              Independent Portal
            </span>
          </div>
        </section>
      </main>
      <CustomCursor interactive="button,input" />
    </div>
  );
}

export default AdminLogin;
