/**
 * JobTrack - Applications Controller
 * Full CRUD, Filter, Search, Sort, Inline Status Update, and Pagination
 * Pure Vanilla JavaScript implementation
 */

document.addEventListener("DOMContentLoaded", () => {
  if (!JobTrack.requireAuth()) return;

  initAppShell();
  initApplicationsManager();
});

// App Shell Init
function initAppShell() {
  const menuToggle = document.getElementById("menu-toggle");
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");

  if (menuToggle && sidebar && overlay) {
    const toggleSidebar = () => {
      sidebar.classList.toggle("open");
      overlay.classList.toggle("active");
    };

    menuToggle.addEventListener("click", toggleSidebar);
    overlay.addEventListener("click", toggleSidebar);
  }

  const dateDisplay = document.getElementById("current-date-pill");
  if (dateDisplay) {
    const today = new Date();
    dateDisplay.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      <span>${today.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
    `;
  }

  const userAvatar = document.getElementById("user-avatar");
  const userName = document.getElementById("user-name");
  const userEmail = document.getElementById("user-email");
  const logoutBtn = document.getElementById("btn-logout");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => JobTrack.logout());
  }

  try {
    const user = JobTrack.getUser();
    const preferredName = localStorage.getItem("jobtrack_preferred_name");
    const displayName = preferredName || (user && user.email ? user.email.split("@")[0] : "User");
    const initial = displayName.charAt(0).toUpperCase();

    if (userAvatar) userAvatar.textContent = initial;
    if (userName) userName.textContent = displayName;
    if (userEmail && user) userEmail.textContent = user.email || "";
  } catch (err) {
    console.warn("Could not load user profile:", err);
  }
}

// Applications Management Core
function initApplicationsManager() {
  // State
  const state = {
    page: 1,
    limit: 10,
    query: "",
    status: "",
    sortKey: "applied_date:desc",
    deadlineFrom: "",
    deadlineTo: "",
    totalItems: 0,
    totalPages: 1,
    items: [],
    editingApp: null,
    deletingApp: null,
  };

  // DOM Elements
  const searchInput = document.getElementById("search-input");
  const statusFilter = document.getElementById("status-filter");
  const sortSelect = document.getElementById("sort-select");
  const deadlineFromInput = document.getElementById("deadline-from");
  const deadlineToInput = document.getElementById("deadline-to");
  const resetFiltersBtn = document.getElementById("btn-reset-filters");
  const limitSelect = document.getElementById("limit-select");
  const tbody = document.getElementById("applications-tbody");
  const paginationInfo = document.getElementById("pagination-info");
  const paginationControls = document.getElementById("pagination-controls");
  const appModal = document.getElementById("app-modal");
  const appForm = document.getElementById("app-form");
  const modalTitle = document.getElementById("app-modal-title");
  const deleteModal = document.getElementById("delete-modal");
  const deleteConfirmText = document.getElementById("delete-confirm-text");
  const deleteConfirmBtn = document.getElementById("btn-confirm-delete");

  // Check URL query parameters (e.g. ?q=Google or ?status=Interview)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("q")) {
    state.query = urlParams.get("q");
    if (searchInput) searchInput.value = state.query;
  }
  if (urlParams.get("status")) {
    state.status = urlParams.get("status");
    if (statusFilter) statusFilter.value = state.status;
  }

  // Initial Data Load
  loadApplications();

  // Search input with 300ms debounce
  let searchTimeout = null;
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        state.query = searchInput.value.trim();
        state.page = 1;
        loadApplications();
      }, 300);
    });
  }

  // Filter & Sort Change Events
  if (statusFilter) {
    statusFilter.addEventListener("change", () => {
      state.status = statusFilter.value;
      state.page = 1;
      loadApplications();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      state.sortKey = sortSelect.value;
      state.page = 1;
      loadApplications();
    });
  }

  if (deadlineFromInput) {
    deadlineFromInput.addEventListener("change", () => {
      state.deadlineFrom = deadlineFromInput.value;
      state.page = 1;
      loadApplications();
    });
  }

  if (deadlineToInput) {
    deadlineToInput.addEventListener("change", () => {
      state.deadlineTo = deadlineToInput.value;
      state.page = 1;
      loadApplications();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener("click", () => {
      state.query = "";
      state.status = "";
      state.sortKey = "applied_date:desc";
      state.deadlineFrom = "";
      state.deadlineTo = "";
      state.page = 1;

      if (searchInput) searchInput.value = "";
      if (statusFilter) statusFilter.value = "";
      if (sortSelect) sortSelect.value = "applied_date:desc";
      if (deadlineFromInput) deadlineFromInput.value = "";
      if (deadlineToInput) deadlineToInput.value = "";

      loadApplications();
    });
  }

  if (limitSelect) {
    limitSelect.addEventListener("change", () => {
      state.limit = parseInt(limitSelect.value, 10) || 10;
      state.page = 1;
      loadApplications();
    });
  }

  // Fetch from API
  async function loadApplications() {
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px 16px;">
            <div class="spinner spinner-dark" style="margin: auto; width: 30px; height: 30px;"></div>
            <p style="margin-top: 12px; color: var(--text-muted); font-size: 0.85rem;">Loading applications...</p>
          </td>
        </tr>
      `;
    }

    try {
      const [sortBy, sortOrder] = state.sortKey.split(":");
      const params = new URLSearchParams({
        page: String(state.page),
        limit: String(state.limit),
        sort_by: sortBy || "applied_date",
        sort_order: sortOrder || "desc",
      });

      if (state.query) params.set("q", state.query);
      if (state.status) params.set("status", state.status);
      if (state.deadlineFrom) params.set("deadline_from", state.deadlineFrom);
      if (state.deadlineTo) params.set("deadline_to", state.deadlineTo);

      const data = await JobTrack.apiFetch(`/applications?${params.toString()}`);

      state.items = data.items || [];
      state.totalItems = data.total || 0;
      state.totalPages = data.total_pages || 1;

      renderTable();
      renderPagination();
    } catch (err) {
      console.error("Load applications error:", err);
      if (tbody) {
        tbody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; padding: 30px 16px; color: #ef4444;">
              Failed to load applications: ${JobTrack.escapeHtml(err.message)}
            </td>
          </tr>
        `;
      }
      JobTrack.showToast(err.message, "error");
    }
  }

  // Render Table
  function renderTable() {
    if (!tbody) return;

    if (state.items.length === 0) {
      const isFiltered = state.query || state.status || state.deadlineFrom || state.deadlineTo;
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 50px 20px;">
            <div class="empty-state" style="padding: 0;">
              <div class="empty-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </div>
              <p class="empty-title">${isFiltered ? "No matching applications" : "No job applications yet"}</p>
              <p class="empty-text">
                ${isFiltered ? "Try adjusting your search criteria or resetting filters." : "Start tracking your career opportunities right away."}
              </p>
              ${isFiltered ? `
                <button type="button" class="btn btn-outline btn-sm" id="empty-clear-btn">Clear All Filters</button>
              ` : `
                <button type="button" class="btn btn-primary btn-sm btn-open-add">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  Add Your First Application
                </button>
              `}
            </div>
          </td>
        </tr>
      `;

      const emptyClearBtn = document.getElementById("empty-clear-btn");
      if (emptyClearBtn && resetFiltersBtn) {
        emptyClearBtn.addEventListener("click", () => resetFiltersBtn.click());
      }
      const emptyAddBtn = tbody.querySelector(".btn-open-add");
      if (emptyAddBtn) {
        emptyAddBtn.addEventListener("click", () => openCreateModal());
      }
      return;
    }

    tbody.innerHTML = state.items.map((app) => {
      const initial = (app.company || "C").charAt(0).toUpperCase();
      const statusOptions = ["Applied", "Assessment", "Interview", "Offer", "Rejected"];

      return `
        <tr data-id="${app.id}">
          <td>
            <div class="company-meta">
              <div class="company-initial">${initial}</div>
              <div>
                <div class="company-name">
                  ${JobTrack.escapeHtml(app.company)}
                  ${app.job_url ? `
                    <a href="${JobTrack.escapeHtml(app.job_url)}" target="_blank" rel="noopener noreferrer" title="View Job Posting" style="margin-left: 6px; display: inline-flex; vertical-align: middle;">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    </a>
                  ` : ""}
                </div>
                <div class="company-role">${JobTrack.escapeHtml(app.role)}</div>
              </div>
            </div>
          </td>
          <td>
            <select class="form-select inline-status-select" data-id="${app.id}" style="padding: 4px 8px; font-size: 0.78rem; font-weight: 700; width: auto; border-radius: 9999px;">
              ${statusOptions.map((st) => `<option value="${st}" ${st === app.status ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </td>
          <td>${JobTrack.formatDate(app.applied_date)}</td>
          <td>${app.deadline ? JobTrack.formatDate(app.deadline) : "—"}</td>
          <td>${app.interview_date ? JobTrack.formatDate(app.interview_date) : "—"}</td>
          <td>
            <div class="notes-preview" title="${JobTrack.escapeHtml(app.notes || "")}">
              ${app.notes ? JobTrack.escapeHtml(app.notes) : "—"}
            </div>
          </td>
          <td>
            <div class="table-actions-cell">
              <button type="button" class="action-btn btn-edit-app" data-id="${app.id}" title="Edit application">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
              </button>
              <button type="button" class="action-btn action-btn-delete btn-delete-app" data-id="${app.id}" title="Delete application">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 1-2h6c1 0 1 1 1 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    // Bind Inline Status Change Events
    tbody.querySelectorAll(".inline-status-select").forEach((select) => {
      select.addEventListener("change", async () => {
        const appId = select.getAttribute("data-id");
        const newStatus = select.value;
        try {
          await JobTrack.apiFetch(`/applications/${appId}`, {
            method: "PATCH",
            body: { status: newStatus },
          });
          JobTrack.showToast(`Status updated to ${newStatus}`, "success");
        } catch (err) {
          JobTrack.showToast(err.message || "Failed to update status", "error");
          loadApplications();
        }
      });
    });

    // Bind Edit Buttons
    tbody.querySelectorAll(".btn-edit-app").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = parseInt(btn.getAttribute("data-id"), 10);
        const app = state.items.find((a) => a.id === id);
        if (app) openEditModal(app);
      });
    });

    // Bind Delete Buttons
    tbody.querySelectorAll(".btn-delete-app").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = parseInt(btn.getAttribute("data-id"), 10);
        const app = state.items.find((a) => a.id === id);
        if (app) openDeleteModal(app);
      });
    });
  }

  // Render Pagination
  function renderPagination() {
    if (!paginationInfo || !paginationControls) return;

    if (state.totalItems === 0) {
      paginationInfo.textContent = "0 applications";
      paginationControls.innerHTML = "";
      return;
    }

    const start = (state.page - 1) * state.limit + 1;
    const end = Math.min(state.page * state.limit, state.totalItems);
    paginationInfo.textContent = `Showing ${start}–${end} of ${state.totalItems} applications`;

    let html = `
      <button type="button" class="page-btn" id="prev-page" ${state.page <= 1 ? "disabled" : ""} title="Previous page">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
      </button>
    `;

    for (let p = 1; p <= state.totalPages; p++) {
      if (
        p === 1 ||
        p === state.totalPages ||
        (p >= state.page - 1 && p <= state.page + 1)
      ) {
        html += `<button type="button" class="page-btn ${p === state.page ? "active" : ""}" data-page="${p}">${p}</button>`;
      } else if (p === state.page - 2 || p === state.page + 2) {
        html += `<span style="padding: 0 4px; color: var(--text-subtle);">...</span>`;
      }
    }

    html += `
      <button type="button" class="page-btn" id="next-page" ${state.page >= state.totalPages ? "disabled" : ""} title="Next page">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
      </button>
    `;

    paginationControls.innerHTML = html;

    const prevBtn = document.getElementById("prev-page");
    const nextBtn = document.getElementById("next-page");

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (state.page > 1) {
          state.page -= 1;
          loadApplications();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (state.page < state.totalPages) {
          state.page += 1;
          loadApplications();
        }
      });
    }

    paginationControls.querySelectorAll(".page-btn[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const page = parseInt(btn.getAttribute("data-page"), 10);
        if (page && page !== state.page) {
          state.page = page;
          loadApplications();
        }
      });
    });
  }

  // Add / Edit Modal Controls
  const openModalBtns = document.querySelectorAll(".btn-open-add-modal");
  openModalBtns.forEach((btn) => btn.addEventListener("click", () => openCreateModal()));

  function openCreateModal() {
    state.editingApp = null;
    appForm.reset();
    if (modalTitle) modalTitle.textContent = "Add New Application";
    const appliedInput = document.getElementById("modal-applied-date");
    if (appliedInput) appliedInput.value = new Date().toISOString().slice(0, 10);
    const errorBox = document.getElementById("modal-form-error");
    if (errorBox) errorBox.style.display = "none";
    appModal.classList.add("active");
  }

  function openEditModal(app) {
    state.editingApp = app;
    if (modalTitle) modalTitle.textContent = `Edit Application: ${app.company}`;

    document.getElementById("modal-company").value = app.company || "";
    document.getElementById("modal-role").value = app.role || "";
    document.getElementById("modal-status").value = app.status || "Applied";
    document.getElementById("modal-applied-date").value = app.applied_date || "";
    document.getElementById("modal-deadline").value = app.deadline || "";
    document.getElementById("modal-interview-date").value = app.interview_date || "";
    document.getElementById("modal-job-url").value = app.job_url || "";
    document.getElementById("modal-notes").value = app.notes || "";

    const errorBox = document.getElementById("modal-form-error");
    if (errorBox) errorBox.style.display = "none";
    appModal.classList.add("active");
  }

  function closeAppModal() {
    appModal.classList.remove("active");
    state.editingApp = null;
  }

  document.querySelectorAll("#app-modal .modal-close, #app-modal .btn-modal-cancel").forEach((btn) => {
    btn.addEventListener("click", closeAppModal);
  });

  appModal.addEventListener("click", (e) => {
    if (e.target === appModal) closeAppModal();
  });

  // Modal Form Submission
  appForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = appForm.querySelector("button[type='submit']");
    const errorBox = document.getElementById("modal-form-error");
    if (errorBox) errorBox.style.display = "none";

    const payload = {
      company: document.getElementById("modal-company").value.trim(),
      role: document.getElementById("modal-role").value.trim(),
      status: document.getElementById("modal-status").value,
      applied_date: document.getElementById("modal-applied-date").value || new Date().toISOString().slice(0, 10),
      deadline: document.getElementById("modal-deadline").value || null,
      interview_date: document.getElementById("modal-interview-date").value || null,
      job_url: document.getElementById("modal-job-url").value.trim() || null,
      notes: document.getElementById("modal-notes").value.trim() || null,
    };

    if (!payload.company || !payload.role) {
      if (errorBox) {
        errorBox.textContent = "Company name and job role are required.";
        errorBox.style.display = "block";
      }
      return;
    }

    if (payload.job_url && !/^https?:\/\//i.test(payload.job_url)) {
      if (errorBox) {
        errorBox.textContent = "Job link must start with http:// or https://";
        errorBox.style.display = "block";
      }
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner"></span> Saving...`;
    }

    try {
      if (state.editingApp) {
        await JobTrack.apiFetch(`/applications/${state.editingApp.id}`, {
          method: "PATCH",
          body: payload,
        });
        JobTrack.showToast(`Updated application for ${payload.company}!`, "success");
      } else {
        await JobTrack.apiFetch("/applications", {
          method: "POST",
          body: payload,
        });
        JobTrack.showToast(`Application for ${payload.company} created!`, "success");
      }

      closeAppModal();
      loadApplications();
    } catch (err) {
      if (errorBox) {
        errorBox.textContent = err.message || "Failed to save application.";
        errorBox.style.display = "block";
      } else {
        JobTrack.showToast(err.message, "error");
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = "Save Application";
      }
    }
  });

  // Delete Modal Controls
  function openDeleteModal(app) {
    state.deletingApp = app;
    if (deleteConfirmText) {
      deleteConfirmText.innerHTML = `Are you sure you want to delete the application for <strong>${JobTrack.escapeHtml(app.company)}</strong> (${JobTrack.escapeHtml(app.role)})? This action cannot be undone.`;
    }
    deleteModal.classList.add("active");
  }

  function closeDeleteModal() {
    deleteModal.classList.remove("active");
    state.deletingApp = null;
  }

  document.querySelectorAll("#delete-modal .modal-close, #delete-modal .btn-modal-cancel").forEach((btn) => {
    btn.addEventListener("click", closeDeleteModal);
  });

  deleteModal.addEventListener("click", (e) => {
    if (e.target === deleteModal) closeDeleteModal();
  });

  if (deleteConfirmBtn) {
    deleteConfirmBtn.addEventListener("click", async () => {
      if (!state.deletingApp) return;

      deleteConfirmBtn.disabled = true;
      deleteConfirmBtn.innerHTML = `<span class="spinner"></span> Deleting...`;

      try {
        await JobTrack.apiFetch(`/applications/${state.deletingApp.id}`, {
          method: "DELETE",
        });
        JobTrack.showToast("Application deleted successfully.", "info");
        closeDeleteModal();
        loadApplications();
      } catch (err) {
        JobTrack.showToast(err.message || "Failed to delete application.", "error");
      } finally {
        deleteConfirmBtn.disabled = false;
        deleteConfirmBtn.innerHTML = "Delete";
      }
    });
  }
}
