import { useState } from "react";
import { useLocation } from "react-router-dom";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import { startGoogleLogin } from "../services/authService.js";

function getDestination(search) {
  const requestedPath = new URLSearchParams(search).get("next");
  return ["/uploads", "/profile", "/notifications", "/admin/dashboard"].includes(requestedPath)
    ? requestedPath
    : "/projects";
}

export default function SignIn() {
  const location = useLocation();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleGoogleSignIn() {
    setError("");
    setIsSubmitting(true);
    try {
      startGoogleLogin(getDestination(location.search));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to start Google sign-in.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-ground font-display text-[1.0625rem] leading-[1.5] text-ink antialiased">
      <Header
        className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-[clamp(20px,5vw,72px)] py-[24px]"
        logoClassName="flex items-center gap-[11px] text-[1.375rem] font-extrabold tracking-[-0.04em]"
        logoHref="/projects"
        markClassName="inline-block size-[14px] shrink-0 rotate-45 bg-accent"
      >
        <a
          href="/projects"
          className="inline-flex min-h-11 items-center border border-line px-[14px] py-2 font-mono text-[0.6875rem] tracking-[0.1em] text-muted uppercase transition-colors duration-200 hover:border-accent hover:text-ink max-[400px]:px-[10px]"
        >
          &larr; Projects
        </a>
      </Header>

      <main className="grid min-h-dvh place-items-center px-[clamp(20px,5vw,72px)] pt-[110px] pb-[64px]">
        <section
          aria-labelledby="signin-title"
          className="grid w-full max-w-[520px] gap-[26px] border border-line bg-surface p-[clamp(28px,4vw,44px)]"
        >
          <div className="grid gap-[10px]">
            <span className="font-mono text-[0.6875rem] tracking-[0.1em] text-accent uppercase">
              Student Access
            </span>
            <h1
              id="signin-title"
              className="text-[clamp(2rem,4vw,2.75rem)] leading-[0.98] font-semibold tracking-[-0.05em]"
            >
              Sign in.
            </h1>
            <p className="text-[0.9375rem] text-muted">
              Continue with your Google account. New students can sign in here too.
            </p>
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

          <div className="grid gap-[16px]">
              <button
                className="flex min-h-12 items-center justify-center gap-[9px] border border-line bg-ground px-4 text-[0.9375rem] font-medium text-ink transition-colors hover:border-accent disabled:cursor-wait disabled:opacity-60"
                disabled={isSubmitting}
                onClick={handleGoogleSignIn}
                type="button"
              >
                <svg
                  aria-hidden="true"
                  className="size-[18px]"
                  viewBox="0 0 48 48"
                >
                  <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.9-.4-4.3H24v8.2h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15.2Z" />
                  <path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z" />
                  <path fill="#4CAF50" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.2H5.8a20 20 0 0 0 0 17.6l6.8-5.2Z" />
                  <path fill="#1976D2" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.2l6.8 5.2C14.2 15.6 18.7 12 24 12Z" />
                </svg>
                {isSubmitting ? "Connecting to Google..." : "Continue with Google"}
              </button>

            <p className="text-center text-[0.8125rem] text-muted">
              Signing in for the first time creates your student account.
            </p>
          </div>
        </section>
      </main>
      <CustomCursor interactive="a,button,input" />
    </div>
  );
}
