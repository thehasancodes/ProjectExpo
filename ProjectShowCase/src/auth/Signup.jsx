import { useEffect } from "react";
import Button from "../components/Button.jsx";
import CustomCursor from "../components/CustomCursor.jsx";
import Footer from "../components/Footer.jsx";
import Header from "../components/Header.jsx";
import { exchangeGoogleCode, registerStudent, signIn } from "../services/authService.js";

// This page uses the demo auth adapter until the backend auth contract is ready.
// Tracks listeners registered by the page script so StrictMode cleanup is complete.
function runScript(init) {
  const added = [];
  const eventTarget = EventTarget.prototype;
  const originalAdd = eventTarget.addEventListener;
  eventTarget.addEventListener = function (type, fn, opts) {
    added.push([this, type, fn, opts]);
    return originalAdd.call(this, type, fn, opts);
  };
  let dispose;
  try {
    dispose = init();
  } finally {
    eventTarget.addEventListener = originalAdd;
  }
  return () => {
    added.forEach(([t, type, fn, opts]) => t.removeEventListener(type, fn, opts));
    if (typeof dispose === "function") dispose();
  };
}

function initPage() {
  const tabSignup = document.getElementById("tab-signup");
  const tabLogin = document.getElementById("tab-login");
  const fieldName = document.getElementById("field-name");
  const fieldCohort = document.getElementById("field-cohort");
  const inputName = document.getElementById("student-name");
  const inputCohort = document.getElementById("student-cohort");
  const inputEmail = document.getElementById("student-email");
  const inputPassword = document.getElementById("student-password");
  const authEyebrow = document.getElementById("auth-eyebrow");
  const authTitle = document.getElementById("auth-title");
  const authDesc = document.getElementById("auth-desc");
  const authSubmit = document.getElementById("auth-submit-btn");
  const errorEl = document.getElementById("auth-error");
  const form = document.getElementById("signup-form");
  let mode = "signup";

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
  }

  const googleCode = new URLSearchParams(window.location.search).get("code");
  if (googleCode) {
    exchangeGoogleCode(googleCode)
      .then(() => window.__go("/projects"))
      .catch((error) =>
        showError(error instanceof Error ? error.message : "Google sign-in could not be completed."),
      );
  }

  function setMode(nextMode) {
    mode = nextMode;
    const isLogin = mode === "login";
    tabSignup.classList.toggle("bg-accent", !isLogin);
    tabSignup.classList.toggle("bg-ground", isLogin);
    tabSignup.classList.toggle("text-ground", !isLogin);
    tabSignup.classList.toggle("text-muted", isLogin);
    tabLogin.classList.toggle("bg-accent", isLogin);
    tabLogin.classList.toggle("bg-ground", !isLogin);
    tabLogin.classList.toggle("text-ground", isLogin);
    tabLogin.classList.toggle("text-muted", !isLogin);
    tabSignup.setAttribute("aria-pressed", String(!isLogin));
    tabLogin.setAttribute("aria-pressed", String(isLogin));
    fieldName.hidden = isLogin;
    fieldCohort.hidden = isLogin;
    inputName.required = !isLogin;
    inputCohort.required = !isLogin;
    inputPassword.minLength = isLogin ? 0 : 12;
    authEyebrow.textContent = isLogin ? "Student Login" : "Student Registration";
    authTitle.textContent = isLogin ? "Welcome back." : "Sign up.";
    authDesc.textContent = isLogin
      ? "Log in with your registered student email and password to access the dashboard and your submissions."
      : "Create your Practice School student account to upload projects and access your profile.";
    authSubmit.innerHTML = isLogin
      ? "Log In &amp; Continue <span>→</span>"
      : "Sign Up <span>→</span>";
    document.getElementById("auth-footer-label").textContent = isLogin
      ? "New to Practice School?"
      : "Already registered?";
    document.getElementById("already-registered").textContent = isLogin
      ? "Create an account ↗"
      : "Log in ↗";
    showError("");
  }

  tabSignup.addEventListener("click", () => setMode("signup"));
  tabLogin.addEventListener("click", () => setMode("login"));
  document.getElementById("already-registered").addEventListener("click", (event) => {
    event.preventDefault();
    setMode(mode === "login" ? "signup" : "login");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showError("");
    try {
      if (mode === "signup") {
        const [cohort, ...trackParts] = inputCohort.value.split("·");
        const result = registerStudent({
          name: inputName.value,
          email: inputEmail.value,
          password: inputPassword.value,
          cohort: cohort.trim(),
          track: trackParts.join("·").trim() || "Not specified",
        });
        const registration = await result;
        if (registration.error) {
          showError(registration.error);
          return;
        }
        showError("Registration received. Check your email to verify the account before logging in.");
        setMode("login");
        inputPassword.value = "";
        return;
      } else if (!(await signIn(inputEmail.value, inputPassword.value, "student"))) {
        showError("Email or password is incorrect. Check your details and try again.");
        return;
      }

      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const destination = ["/uploads", "/profile"].includes(requestedPath)
        ? requestedPath
        : "/projects";
      window.__go(destination);
    } catch (error) {
      showError(error instanceof Error ? error.message : "Unable to save your account.");
    }
  });

  if (new URLSearchParams(window.location.search).has("next")) setMode("login");
}

export default function Signup() {
  useEffect(() => runScript(initPage), []);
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
          className="border border-line px-[14px] py-2 font-mono text-[0.6875rem] tracking-[0.1em] text-muted uppercase transition-colors duration-200 hover:border-accent hover:text-ink"
        >
          &larr; Back to Projects
        </a>
      </Header>

      <main className="grid min-h-screen place-items-center px-[clamp(20px,5vw,72px)] pt-[110px] pb-[64px]">
        <section className="grid w-full max-w-[520px] gap-[28px] border border-line bg-surface p-[clamp(28px,4vw,44px)]">
          <div className="grid grid-cols-2 border border-line">
            <Button
              type="button"
              id="tab-signup"
              aria-pressed="true"
              className="bg-accent p-[11px] font-mono text-[0.6875rem] font-medium tracking-[0.1em] text-ground uppercase"
            >
              Sign Up
            </Button>
            <Button
              type="button"
              id="tab-login"
              aria-pressed="false"
              className="bg-ground p-[11px] font-mono text-[0.6875rem] tracking-[0.1em] text-muted uppercase"
            >
              Log In
            </Button>
          </div>

          <div className="grid gap-[10px]">
            <span id="auth-eyebrow" className="font-mono text-[0.6875rem] tracking-[0.1em] text-accent uppercase">
              Student Registration
            </span>
            <h1 id="auth-title" className="text-[clamp(2rem,4vw,2.75rem)] leading-[0.98] font-semibold tracking-[-0.05em]">
              Sign up.
            </h1>
            <p id="auth-desc" className="text-[0.9375rem] text-muted">
              Create your Practice School student account to upload projects and access your profile.
            </p>
          </div>

          <p
            id="auth-error"
            className="border border-accent px-3 py-2 text-sm text-ink"
            role="alert"
            hidden
          />

          <form id="signup-form" className="grid gap-[18px]">
            <div className="grid gap-[7px]" id="field-name">
              <label className="text-sm font-medium" htmlFor="student-name">Full Name</label>
              <input
                id="student-name"
                className="w-full border border-line bg-ground px-[15px] py-[13px] font-display text-[0.9375rem] text-ink outline-none transition-colors duration-200 placeholder:text-[#6d6d64] focus:border-accent"
                type="text"
                required
                placeholder="Enter your full name (e.g. Aarav Mehta)"
              />
            </div>
            <div className="grid gap-[7px]">
              <label className="text-sm font-medium" htmlFor="student-email">Student Email</label>
              <input
                id="student-email"
                className="w-full border border-line bg-ground px-[15px] py-[13px] font-display text-[0.9375rem] text-ink outline-none transition-colors duration-200 placeholder:text-[#6d6d64] focus:border-accent"
                type="email"
                required
                placeholder="you@practiceschool.edu"
              />
            </div>
            <div className="grid gap-[7px]" id="field-cohort">
              <label className="text-sm font-medium" htmlFor="student-cohort">Cohort / Track</label>
              <input
                id="student-cohort"
                className="w-full border border-line bg-ground px-[15px] py-[13px] font-display text-[0.9375rem] text-ink outline-none transition-colors duration-200 placeholder:text-[#6d6d64] focus:border-accent"
                type="text"
                required
                placeholder="e.g. Practice School ’26 · Full-Stack"
              />
            </div>
            <div className="grid gap-[7px]">
              <label className="text-sm font-medium" htmlFor="student-password">Password</label>
              <input
                id="student-password"
                className="w-full border border-line bg-ground px-[15px] py-[13px] font-display text-[0.9375rem] text-ink outline-none transition-colors duration-200 placeholder:text-[#6d6d64] focus:border-accent"
                type="password"
                required
                placeholder="Create a password (min 12 characters)"
              />
            </div>

            <Button
              type="submit"
              id="auth-submit-btn"
              className="mt-[6px] flex items-center justify-center gap-[10px] bg-accent px-6 py-[15px] text-[0.9375rem] font-semibold text-ground transition-colors duration-200 hover:bg-ink"
            >
              Sign Up <span>&rarr;</span>
            </Button>
          </form>

          <Footer className="flex flex-wrap items-center justify-between gap-[12px] border-t border-line pt-[18px] text-sm text-muted">
            <span id="auth-footer-label">Already registered?</span>
            <a
              href="#"
              id="already-registered"
              className="font-mono text-[0.6875rem] tracking-[0.1em] text-ink uppercase underline"
            >
              Log in &nearrow;
            </a>
          </Footer>
        </section>
      </main>
      <CustomCursor interactive="a,button,input" />
    </div>
  );
}
