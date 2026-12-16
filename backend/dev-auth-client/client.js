const apiBase = 'http://localhost:3000/api/v1/auth';
const statusElement = document.querySelector('#status');
const sessionElement = document.querySelector('#session');
let accessToken;

function setStatus(message, kind = 'info') {
  statusElement.textContent = message;
  statusElement.dataset.kind = kind;
}

function showSession(user) {
  document.querySelector('#user-name').textContent = user.name ?? '';
  document.querySelector('#user-email').textContent = user.email ?? '';
  document.querySelector('#user-role').textContent = user.role ?? '';
  sessionElement.hidden = false;
}

function clearSession() {
  accessToken = undefined;
  sessionElement.hidden = true;
}

async function parseResponse(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success !== true) {
    const code = body.errors?.[0]?.code ?? `HTTP_${response.status}`;
    throw new Error(code);
  }
  return body.data;
}

async function exchangeCode(code) {
  setStatus('Exchanging the one-time sign-in code…');
  try {
    const response = await fetch(`${apiBase}/google/exchange`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const data = await parseResponse(response);
    accessToken = data.accessToken;
    showSession(data.user);
    setStatus('Google sign-in completed. The refresh cookie is set for this browser.', 'success');
  } catch (error) {
    setStatus(`Sign-in exchange failed: ${error.message}`, 'error');
  }
}

async function refreshSession() {
  setStatus('Refreshing the session…');
  try {
    const response = await fetch(`${apiBase}/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    const data = await parseResponse(response);
    accessToken = data.accessToken;
    showSession(data.user);
    setStatus('Session refresh succeeded.', 'success');
  } catch (error) {
    clearSession();
    setStatus(`Session refresh failed: ${error.message}`, 'error');
  }
}

async function logout() {
  setStatus('Signing out…');
  try {
    const response = await fetch(`${apiBase}/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    await parseResponse(response);
    clearSession();
    setStatus('Signed out; the refresh session was revoked.', 'success');
  } catch (error) {
    setStatus(`Sign-out failed: ${error.message}`, 'error');
  }
}

document.querySelector('#google-login').addEventListener('click', () => {
  setStatus('Redirecting to Google…');
  window.location.assign(`${apiBase}/google/login`);
});
document.querySelector('#refresh').addEventListener('click', refreshSession);
document.querySelector('#logout').addEventListener('click', logout);

const callbackUrl = new URL(window.location.href);
const callbackError = callbackUrl.searchParams.get('error');
const callbackCode = new URLSearchParams(callbackUrl.hash.slice(1)).get('code');
if (callbackCode) {
  window.history.replaceState(null, '', '/auth/callback');
  void exchangeCode(callbackCode);
} else if (callbackError) {
  window.history.replaceState(null, '', '/auth/callback');
  setStatus('Google sign-in could not be completed. Check the backend logs for the callback error.', 'error');
}
