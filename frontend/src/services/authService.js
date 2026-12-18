const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "https://lms-project-n1x2.onrender.com/api"
).replace(/\/+$/, "");

const TOKEN_KEY = "lms_token";
const USER_KEY = "lms_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}


export async function login(email, password, instructorCode) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      ...(instructorCode ? { instructorCode } : {}),
    }),
  });

  const data = await response.json();

  if (!response.ok || !data.success || !data.token || !data.user) {
    throw new Error(data.message || "Login failed.");
  }

  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));

  return data.user;
}


export async function register(fields) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });

  const data = await response.json();

  if (!response.ok || !data.success || !data.token || !data.user) {
    throw new Error(data.message || "Registration failed.");
  }

  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));

  return data.user;
}

export async function logout() {
  const token = getToken();

  try {
    if (token) {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  } finally {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.hash = "#login";
  }
}
