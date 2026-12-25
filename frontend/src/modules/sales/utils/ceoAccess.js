const CEO_PASSWORD = "admin";
const CEO_AUTH_KEY = "vikram_ceo_access";

/**
 * Gate CEO navigation with the existing access password, remembering
 * authorization for the current browser session.
 */
export function openCeoWorkspace(navigate) {
  let authorized;

  try {
    authorized = sessionStorage.getItem(CEO_AUTH_KEY) === "true";
  } catch {
    authorized = false;
  }

  if (!authorized) {
    const password = window.prompt("Enter CEO Access Password:");
    if (password !== CEO_PASSWORD) {
      if (password !== null) alert("Unauthorized: Incorrect password.");
      return;
    }
    try {
      sessionStorage.setItem(CEO_AUTH_KEY, "true");
    } catch {
      // Ignore storage restrictions; password check still applies for this visit.
    }
  }

  navigate("/ceo/ceo-dashboard");
}
