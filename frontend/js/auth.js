// Session of the player (US15): logout (AC54) and access guard (AC55).
// Load it in the <head> of every protected page, before the other scripts
const Auth = (() => {
  const AUTH_URL = "https://whodunnit404.onrender.com:3000/api/auth";
  const LOGIN_URL = "login.html";
  const STORAGE_PREFIX = "whodunnit404:"; // saved boards and verdicts
  const PENDING_CLASS = "auth-pending";

  // The page stays hidden until the server confirms the session, so a page
  // restored with the "back" button never shows its data to a closed session
  const style = document.createElement("style");
  style.textContent = `html.${PENDING_CLASS} body { visibility: hidden; }`;
  document.head.append(style);
  document.documentElement.classList.add(PENDING_CLASS);

  // replace() keeps the protected page out of the history
  function goToLogin() {
    window.location.replace(LOGIN_URL);
  }

  // The session cookie is httpOnly, so only the server can say if it is valid.
  // Only a 401 closes the page: if the server is off, the page opens as usual
  async function sessionRejected() {
    try {
      const response = await fetch(`${AUTH_URL}/me`, {
        credentials: "include",
        cache: "no-store",
      });
      return response.status === 401;
    } catch (error) {
      return false;
    }
  }

  async function guard() {
    document.documentElement.classList.add(PENDING_CLASS);
    if (await sessionRejected()) {
      goToLogin();
      return;
    }
    document.documentElement.classList.remove(PENDING_CLASS);
  }

  // Saved boards and verdicts (they include the solution) are cleared
  function clearLocalSession() {
    [localStorage, sessionStorage].forEach((storage) => {
      try {
        Object.keys(storage)
          .filter((key) => key.startsWith(STORAGE_PREFIX))
          .forEach((key) => storage.removeItem(key));
      } catch (error) {
        // The browser does not allow storage: nothing to clear
      }
    });
  }

  async function logout(button) {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Cerrando...";

    try {
      const response = await fetch(`${AUTH_URL}/logout`, {
        method: "POST",
        credentials: "include",
      });
      // 401: the session was already closed, which is what we wanted
      if (!response.ok && response.status !== 401) throw new Error("Logout failed");
    } catch (error) {
      button.disabled = false;
      button.textContent = label;
      window.alert("No pudimos cerrar la sesión. Inténtalo de nuevo.");
      return;
    }

    clearLocalSession();
    goToLogin();
  }

  // One listener for the "Cerrar sesión" button of every page
  document.addEventListener("click", (event) => {
    const button = event.target.closest(".btn-logout");
    if (button) logout(button);
  });

  // First load, and pages restored from the browser history ("back" button)
  guard();
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) guard();
  });

  return { logout, guard };
})();