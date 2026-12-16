import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { exchangeGoogleCode } from "../services/authService.js";

export default function GoogleCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const params = new URLSearchParams(window.location.hash.slice(1));
  const code = useRef(params.get("code"));
  const providerError = useRef(params.get("error"));
  const exchange = useRef(null);

  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);

    if (providerError.current || !code.current) {
      setError("Google sign-in could not be completed. Please try again.");
      return;
    }

    let active = true;
    exchange.current ||= exchangeGoogleCode(code.current).then((session) => {
        if (session.role === "administrator") return "/admin/dashboard";
        const destination = sessionStorage.getItem("ps_auth_next") || "/projects";
        sessionStorage.removeItem("ps_auth_next");
        return destination;
      });
    exchange.current.then((destination) => {
      if (active) navigate(destination, { replace: true });
    })
      .catch((exchangeError) => {
        if (active) setError(exchangeError instanceof Error ? exchangeError.message : "Google sign-in could not be completed.");
      });
    return () => { active = false; };
  }, [navigate]);

  return (
    <main className="grid min-h-dvh place-items-center bg-ground p-6 text-ink" aria-live="polite">
      {error ? (
        <div role="alert" className="grid gap-4 text-center">
          <p>{error}</p>
          <a href="/login" className="underline">Back to sign in</a>
        </div>
      ) : <p>Completing Google sign-in...</p>}
    </main>
  );
}
