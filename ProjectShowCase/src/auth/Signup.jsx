import { useEffect } from "react";
import Button from "../components/Button.jsx";
import Footer from "../components/Footer.jsx";
import Header from "../components/Header.jsx";
import { registerStudent, signIn } from "../services/authService.js";

const css = String.raw`@import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300;12..96,400;12..96,500;12..96,600;12..96,800&family=IBM+Plex+Mono:wght@400;500&display=swap");

      :root {
        --ground: #11120e;
        --ground-2: #1a1b16;
        --line: #2c2d26;
        --ink: #ecebe4;
        --muted: #9a998e;
        --accent: #ff4d2e;
        --display: "Bricolage Grotesque", system-ui, sans-serif;
        --mono: "IBM Plex Mono", ui-monospace, monospace;
      }
      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }
      body {
        background: var(--ground);
        color: var(--ink);
        font-family: var(--display);
        font-size: 1.0625rem;
        line-height: 1.5;
        overflow-x: hidden;
        -webkit-font-smoothing: antialiased;
      }
      a {
        color: inherit;
        text-decoration: none;
      }
      button {
        font: inherit;
        color: inherit;
        background: none;
        border: 0;
        cursor: pointer;
      }
      .mono {
        font-family: var(--mono);
        font-size: 0.6875rem;
        letter-spacing: 0.1em;
        text-transform: uppercase;
      }

      header {
        position: fixed;
        inset: 0 0 auto;
        z-index: 20;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 24px clamp(20px, 5vw, 72px);
      }
      .logo {
        font-weight: 800;
        font-size: 1.375rem;
        letter-spacing: -0.04em;
        display: flex;
        align-items: center;
        gap: 11px;
      }
      .logo i {
        width: 14px;
        height: 14px;
        background: var(--accent);
        display: inline-block;
        transform: rotate(45deg);
      }
      .back-link {
        color: var(--muted);
        border: 1px solid var(--line);
        padding: 8px 14px;
        transition: border-color 0.2s, color 0.2s;
      }
      .back-link:hover {
        border-color: var(--accent);
        color: var(--ink);
      }

      main {
        min-height: 100vh;
        padding: 110px clamp(20px, 5vw, 72px) 64px;
        display: grid;
        place-items: center;
      }
      .signup-card {
        width: min(520px, 100%);
        background: var(--ground-2);
        border: 1px solid var(--line);
        padding: clamp(28px, 4vw, 44px);
        display: grid;
        gap: 28px;
      }
      .signup-head {
        display: grid;
        gap: 10px;
      }
      .signup-head .mono {
        color: var(--accent);
      }
      .signup-head h1 {
        font-size: clamp(2rem, 4vw, 2.75rem);
        font-weight: 600;
        letter-spacing: -0.05em;
        line-height: 0.98;
      }
      .signup-head p {
        color: var(--muted);
        font-size: 0.9375rem;
      }

      .signup-form {
        display: grid;
        gap: 18px;
      }
      .field {
        display: grid;
        gap: 7px;
      }
      .field label {
        font-size: 0.875rem;
        font-weight: 500;
      }
      .input {
        width: 100%;
        background: var(--ground);
        border: 1px solid var(--line);
        color: var(--ink);
        font-family: var(--display);
        font-size: 0.9375rem;
        padding: 13px 15px;
        outline: none;
        transition: border-color 0.2s;
      }
      .input::placeholder {
        color: #6d6d64;
      }
      .input:focus {
        border-color: var(--accent);
      }
      .submit-btn {
        margin-top: 6px;
        padding: 15px 24px;
        background: var(--accent);
        color: var(--ground);
        font-weight: 600;
        font-size: 0.9375rem;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        transition: background-color 0.2s;
      }
      .submit-btn:hover {
        background: var(--ink);
      }
      .gmail-btn {
        width: 100%;
        padding: 13px 20px;
        background: var(--ground);
        border: 1px solid var(--line);
        color: var(--ink);
        font-weight: 500;
        font-size: 0.9375rem;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 11px;
        transition:
          border-color 0.2s,
          background-color 0.2s;
      }
      .gmail-btn:hover {
        border-color: var(--accent);
        background: #171813;
      }
      .gmail-btn svg {
        width: 18px;
        height: 18px;
        flex: none;
      }
      .auth-divider {
        display: flex;
        align-items: center;
        gap: 12px;
        color: var(--muted);
        font-family: var(--mono);
        font-size: 0.625rem;
        letter-spacing: 0.1em;
        text-transform: uppercase;
      }
      .auth-divider::before,
      .auth-divider::after {
        content: "";
        flex: 1;
        height: 1px;
        background: var(--line);
      }
      .signup-footer {
        padding-top: 18px;
        border-top: 1px solid var(--line);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        font-size: 0.875rem;
        color: var(--muted);
      }
      .signup-footer a {
        color: var(--ink);
        text-decoration: underline;
      }`;

// Runs the page script and returns a cleanup that removes the window/document
// listeners it registered (plus any cleanup the script itself returns).
function runScript(init) {
  const added = [];
  const wrap = (t) => {
    const orig = t.addEventListener;
    t.addEventListener = function (type, fn, opts) { added.push([t, type, fn, opts]); return orig.call(this, type, fn, opts); };
    return () => { t.addEventListener = orig; };
  };
  const undo = [wrap(document), wrap(window)];
  let dispose;
  try { dispose = init(); } finally { undo.forEach((u) => u()); }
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

  function setMode(nextMode) {
    mode = nextMode;
    const isLogin = mode === "login";
    tabSignup.style.background = isLogin ? "var(--ground)" : "var(--accent)";
    tabSignup.style.color = isLogin ? "var(--muted)" : "var(--ground)";
    tabLogin.style.background = isLogin ? "var(--accent)" : "var(--ground)";
    tabLogin.style.color = isLogin ? "var(--ground)" : "var(--muted)";
    fieldName.style.display = isLogin ? "none" : "grid";
    fieldCohort.style.display = isLogin ? "none" : "grid";
    inputName.required = !isLogin;
    inputCohort.required = !isLogin;
    inputPassword.minLength = isLogin ? 0 : 8;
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

  form.addEventListener("submit", (event) => {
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
        if (result.error) {
          showError(result.error);
          return;
        }
      } else if (!signIn(inputEmail.value, inputPassword.value, "student")) {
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
    <>
      <style>{css}</style>
<><Header logoHref="/projects">
      <a href="/projects" className="back-link mono">&larr; Back to Projects</a>
    </Header>

    <main>
      <section className="signup-card">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", border: "1px solid var(--line)" }}>
          <Button type="button" id="tab-signup" className="mono" style={{ padding: 11, background: "var(--accent)", color: "var(--ground)", fontWeight: "500" }}>
            Sign Up
          </Button>
          <Button type="button" id="tab-login" className="mono" style={{ padding: 11, background: "var(--ground)", color: "var(--muted)" }}>
            Log In
          </Button>
        </div>

        <div className="signup-head">
          <span id="auth-eyebrow" className="mono">Student Registration</span>
          <h1 id="auth-title">Sign up.</h1>
          <p id="auth-desc">
            Create your Practice School student account to upload projects and access your profile.
          </p>
        </div>

        <p id="auth-error" role="alert" hidden />

        <form id="signup-form" className="signup-form">
          <div className="field" id="field-name">
            <label htmlFor="student-name">Full Name</label>
            <input id="student-name" className="input" type="text" required placeholder="Enter your full name (e.g. Aarav Mehta)" />
          </div>
          <div className="field">
            <label htmlFor="student-email">Student Email</label>
            <input id="student-email" className="input" type="email" required placeholder="you@practiceschool.edu" />
          </div>
          <div className="field" id="field-cohort">
            <label htmlFor="student-cohort">Cohort / Track</label>
            <input id="student-cohort" className="input" type="text" required placeholder="e.g. Practice School ’26 · Full-Stack" />
          </div>
          <div className="field">
            <label htmlFor="student-password">Password</label>
            <input id="student-password" className="input" type="password" required placeholder="Create a password (min 8 characters)" />
          </div>

          <Button type="submit" id="auth-submit-btn" className="submit-btn">
            Sign Up <span>&rarr;</span>
          </Button>
        </form>

        <Footer className="signup-footer">
          <span id="auth-footer-label">Already registered?</span>
          <a href="#" id="already-registered" className="mono">
            Log in &nearrow;
          </a>
        </Footer>
      </section>
    </main></>
    </>
  );
}
