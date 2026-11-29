/**
 * JobTrack - API & Core Utilities
 * Pure Vanilla JavaScript Client for FastAPI Backend
 */

const API_BASE = window.JOBTRACK_API_URL || (window.location && window.location.hostname === "localhost" ? "http://localhost:8000" : "http://127.0.0.1:8000");

// --- Token & Session Management ---
function getToken() {
  return localStorage.getItem("jobtrack_token") || "";
}

function setToken(token) {
  if (token) {
    localStorage.setItem("jobtrack_token", token);
  } else {
    localStorage.removeItem("jobtrack_token");
  }
}

function getUser() {
  const user = localStorage.getItem("jobtrack_user");
  try {
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
}

function setUser(user) {
  if (user) {
    localStorage.setItem("jobtrack_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("jobtrack_user");
  }
}

function clearAuth() {
  localStorage.removeItem("jobtrack_token");
  localStorage.removeItem("jobtrack_user");
}

function logout() {
  clearAuth();
  showToast("You have been signed out.", "info");
  setTimeout(() => {
    window.location.href = "login.html";
  }, 400);
}

function requireAuth() {
  const token = getToken();
  if (!token) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

function redirectIfAuth() {
  const token = getToken();
  if (token) {
    window.location.href = "dashboard.html";
    return true;
  }
  return false;
}

// --- Universal API Fetch Wrapper ---
async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    Accept: "application/json",
    ...options.headers,
  };

  // Add auth header if token exists
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Handle JSON bodies
  let body = options.body;
  if (body && typeof body === "object" && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }

  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      body,
    });

    // 401 Unauthorized -> redirect to login
    if (response.status === 401) {
      clearAuth();
      showToast("Session expired. Please sign in again.", "warning");
      setTimeout(() => {
        window.location.href = "login.html?expired=1";
      }, 800);
      throw new Error("Session expired. Please sign in again.");
    }

    // Parse JSON response body if available
    let data = null;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      data = await response.json().catch(() => null);
    } else if (response.status !== 204) {
      data = await response.text().catch(() => null);
    }

    if (!response.ok) {
      let message = "Request failed.";
      if (data && typeof data === "object") {
        if (typeof data.detail === "string") {
          message = data.detail;
        } else if (Array.isArray(data.detail)) {
          message = data.detail.map((err) => `${err.loc ? err.loc.slice(-1) + ": " : ""}${err.msg}`).join(", ");
        }
      } else if (typeof data === "string" && data.trim()) {
        message = data;
      }
      const error = new Error(message);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === "TypeError" && err.message.toLowerCase().includes("fetch")) {
      const connErr = new Error(`Cannot connect to backend server (${API_BASE}). Make sure the FastAPI backend is running.`);
      connErr.status = 0;
      throw connErr;
    }
    throw err;
  }
}

// --- Toast Notification System ---
function ensureToastContainer() {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  return container;
}

function showToast(message, type = "info", duration = 4000) {
  const container = ensureToastContainer();
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const iconSvg = {
    success: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`,
    error: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    warning: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    info: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  }[type] || iconSvg.info;

  toast.innerHTML = `
    <span class="toast-icon">${iconSvg}</span>
    <span class="toast-message">${escapeHtml(message)}</span>
    <button type="button" class="toast-close" aria-label="Close">&times;</button>
  `;

  const closeBtn = toast.querySelector(".toast-close");
  const dismiss = () => {
    toast.classList.add("toast-hiding");
    setTimeout(() => toast.remove(), 250);
  };

  closeBtn.addEventListener("click", dismiss);
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(dismiss, duration);
  }
}

// --- Utility Helpers ---
function escapeHtml(text) {
  if (text === null || text === undefined) return "";
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
}

function formatDate(dateString) {
  if (!dateString) return "—";
  try {
    const parts = dateString.split("-");
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
    const d = new Date(dateString);
    return isNaN(d.getTime()) ? dateString : d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateString;
  }
}

function getStatusBadge(status) {
  const norm = (status || "").toLowerCase();
  const config = {
    applied: { label: "Applied", cls: "badge-applied" },
    assessment: { label: "Assessment", cls: "badge-assessment" },
    interview: { label: "Interview", cls: "badge-interview" },
    offer: { label: "Offer", cls: "badge-offer" },
    rejected: { label: "Rejected", cls: "badge-rejected" },
  }[norm] || { label: status || "Unknown", cls: "badge-default" };

  return `<span class="badge ${config.cls}">${escapeHtml(config.label)}</span>`;
}

// Export for module or global use
window.JobTrack = {
  API_BASE,
  getToken,
  setToken,
  getUser,
  setUser,
  clearAuth,
  logout,
  requireAuth,
  redirectIfAuth,
  apiFetch,
  showToast,
  escapeHtml,
  formatDate,
  getStatusBadge,
};
