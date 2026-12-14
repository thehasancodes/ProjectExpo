import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import CustomCursor from "../components/CustomCursor.jsx";
import Header from "../components/Header.jsx";
import { exchangeGoogleCode, signIn } from "../services/authService.js";

function getDestination(search) {
  const requestedPath = new URLSearchParams(search).get("next");
  return ["/uploads", "/profile"].includes(requestedPath)
    ? requestedPath
    : "/projects";
}

export default function SignIn() {
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const googleExchange = useRef(null);
  const googleCode = new URLSearchParams(location.search).get("code");

  useEffect(() => {
    if (!googleCode) return undefined;

    let active = true;
    if (googleExchange.current?.code !== googleCode) {
      googleExchange.current = {
        code: googleCode,
        promise: exchangeGoogleCode(googleCode),
      };
    }

    googleExchange.current.promise
      .then(() => {
        if (active) navigate(getDestination(location.search), { replace: true });
      })
      .catch((exchangeError) => {
        if (active) {
          setError(
            exchangeError instanceof Error
              ? exchangeError.message
              : "Google sign-in could not be completed.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [googleCode, location.search, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const signedIn = await signIn(
        formData.get("email"),
        formData.get("password"),
        "student",
      );
      if (!signedIn) {
        setError("Email or password is incorrect. Check your details and try again.");
        return;
      }

      navigate(getDestination(location.search), { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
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
              Use your student email and password to continue.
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

          <form className="grid gap-[18px]" onSubmit={handleSubmit}>
            <div className="grid gap-[7px]">
              <label className="text-sm font-medium" htmlFor="student-email">
                Email
              </label>
              <input
                autoComplete="username"
                className="w-full border border-line bg-ground px-[15px] py-[13px] font-display text-[0.9375rem] text-ink outline-none transition-colors duration-200 placeholder:text-[#6d6d64] focus:border-accent motion-reduce:transition-none"
                id="student-email"
                name="email"
                placeholder="you@practiceschool.edu"
                required
                type="email"
              />
            </div>

            <div className="grid gap-[7px]">
              <label className="text-sm font-medium" htmlFor="student-password">
                Password
              </label>
              <input
                autoComplete="current-password"
                className="w-full border border-line bg-ground px-[15px] py-[13px] font-display text-[0.9375rem] text-ink outline-none transition-colors duration-200 placeholder:text-[#6d6d64] focus:border-accent motion-reduce:transition-none"
                id="student-password"
                name="password"
                placeholder="Enter your password"
                required
                type="password"
              />
            </div>

            <button
              className="mt-1 flex min-h-11 items-center justify-center gap-[10px] bg-accent px-6 py-[15px] text-[0.9375rem] font-semibold text-ground transition-colors duration-200 hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="grid gap-[16px]">
            <div className="flex items-center gap-[12px] text-[0.6875rem] text-muted">
              <span aria-hidden="true" className="h-px flex-1 bg-line" />
              <span>Or sign in with</span>
              <span aria-hidden="true" className="h-px flex-1 bg-line" />
            </div>

            <div className="grid grid-cols-2 gap-[10px]">
              <button
                className="flex min-h-11 items-center justify-center gap-[9px] border border-line bg-ground px-3 text-[0.875rem] font-medium text-muted opacity-60 disabled:cursor-not-allowed"
                disabled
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
                Google
              </button>

              <button
                className="flex min-h-11 items-center justify-center gap-[9px] border border-line bg-ground px-3 text-[0.875rem] font-medium text-muted opacity-60 disabled:cursor-not-allowed"
                disabled
                type="button"
              >
                <svg
                  aria-hidden="true"
                  className="size-[18px] fill-current"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.16c-3.18.69-3.85-1.34-3.85-1.34-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.12 1.17a10.8 10.8 0 0 1 5.68 0c2.16-1.48 3.12-1.17 3.12-1.17.62 1.58.23 2.74.11 3.03.73.8 1.18 1.82 1.18 3.07 0 4.4-2.67 5.36-5.22 5.65.41.36.78 1.07.78 2.16v3.2c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z" />
                </svg>
                GitHub
              </button>
            </div>

            <p className="text-center text-[0.8125rem] text-muted">
              Google and GitHub sign-in will be enabled when configured.
            </p>
          </div>
        </section>
      </main>
      <CustomCursor interactive="a,button,input" />
    </div>
  );
}
