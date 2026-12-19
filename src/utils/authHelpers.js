/**
 * Pure authentication helper for the BuildWise educational prototype.
 * NOTE: Client-side validation only. Real production systems require server-side
 * password hashing, HTTPS sessions, and backend authorization checks.
 */

const LEGACY_DEMO_EMAIL = "anshika.gupta@buildwise.in";
const LEGACY_DEMO_NAME = "anshika gupta";

export const DEMO_AUTH_ACCOUNT = Object.freeze({
  email: "tashu123@buildwise.in",
  password: "buildwise123",
  role: "Site Manager",
});

export function hydrateDemoUser(persistedUser, defaultUser) {
  if (!persistedUser || typeof persistedUser !== "object") {
    return defaultUser;
  }

  const email = String(persistedUser.email || "").trim().toLowerCase();
  const name = String(persistedUser.name || "").trim().toLowerCase();
  const firstName = String(persistedUser.firstName || "").trim().toLowerCase();

  if (
    email === LEGACY_DEMO_EMAIL ||
    name === LEGACY_DEMO_NAME ||
    (!email && firstName === "anshika")
  ) {
    return { ...defaultUser };
  }

  return {
    ...defaultUser,
    ...persistedUser,
  };
}

export function validateDemoCredentials({ email, password, workspaceEmail = "" }) {
  const trimmedEmail = String(email || "").trim().toLowerCase();
  const trimmedPassword = String(password || "");

  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return {
      ok: false,
      error: "Please enter a valid workspace email address.",
    };
  }

  if (trimmedPassword.length < 6) {
    return {
      ok: false,
      error: "Password must be at least 6 characters.",
    };
  }

  const normalizedWorkspaceEmail = String(workspaceEmail || "").trim().toLowerCase();
  const validEmails = new Set([DEMO_AUTH_ACCOUNT.email]);
  if (
    normalizedWorkspaceEmail &&
    normalizedWorkspaceEmail !== LEGACY_DEMO_EMAIL &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedWorkspaceEmail)
  ) {
    validEmails.add(normalizedWorkspaceEmail);
  }

  if (!validEmails.has(trimmedEmail) || trimmedPassword !== DEMO_AUTH_ACCOUNT.password) {
    return {
      ok: false,
      error:
        "Invalid demo credentials. Use tashu123@buildwise.in and password buildwise123.",
    };
  }

  return {
    ok: true,
    session: {
      mode: "demo",
      email: trimmedEmail,
      signedInAt: new Date().toISOString(),
      notice: "Client-side demo session stored in browser localStorage (educational prototype only).",
    },
  };
}
