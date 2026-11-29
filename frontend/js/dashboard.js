/**
 * JobTrack - Dashboard Controller
 * Pure Vanilla JavaScript implementation
 */

document.addEventListener("DOMContentLoaded", () => {
  if (!JobTrack.requireAuth()) return;

  initAppShell();
  loadDashboardData();
  initAddModal();
});

// Initialize Sidebar, Topbar, Date, and User Profile
async function initAppShell() {
  // Mobile Sidebar Toggle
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

  // Display Today's Date
  const dateDisplay = document.getElementById("current-date-pill");
  if (dateDisplay) {
    const today = new Date();
    dateDisplay.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      <span>${today.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
    `;
  }

  // Load User Profile
  const userAvatar = document.getElementById("user-avatar");
  const userName = document.getElementById("user-name");
  const userEmail = document.getElementById("user-email");
  const userGreeting = document.getElementById("user-greeting");
  const logoutBtn = document.getElementById("btn-logout");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => JobTrack.logout());
  }

  try {
    let user = JobTrack.getUser();
    if (!user || !user.email) {
      user = await JobTrack.apiFetch("/auth/me");
      JobTrack.setUser(user);
    }

    const preferredName = localStorage.getItem("jobtrack_preferred_name");
    const displayName = preferredName || (user && user.email ? user.email.split("@")[0] : "User");
    const initial = displayName.charAt(0).toUpperCase();

    if (userAvatar) userAvatar.textContent = initial;
    if (userName) userName.textContent = displayName;
    if (userEmail && user) userEmail.textContent = user.email || "";
    if (userGreeting) userGreeting.textContent = `Welcome back, ${displayName}!`;
  } catch (err) {
    console.warn("Could not load user profile:", err);
  }
}

// Fetch and Render Dashboard Metrics & Widgets
async function loadDashboardData() {
  try {
    // Parallel fetch: stats, recent applications, and deadlines
    const [stats, recentAppsData, upcomingData] = await Promise.all([
      JobTrack.apiFetch("/dashboard"),
      JobTrack.apiFetch("/applications?page=1&limit=5&sort_by=applied_date&sort_order=desc"),
      JobTrack.apiFetch("/applications?page=1&limit=50&sort_by=deadline&sort_order=asc"),
    ]);

    renderMetrics(stats);
    renderPipelineProgress(stats);
    renderRecentApplications(recentAppsData);
    renderUpcomingDeadlines(upcomingData);
  } catch (err) {
    console.error("Dashboard load error:", err);
    JobTrack.showToast(err.message || "Failed to load dashboard data.", "error");
  }
}

// Render Metric Cards
function renderMetrics(stats) {
  if (!stats) return;

  const total = stats.total || 0;
  const applied = stats.applied !== undefined ? stats.applied : 0;
  const assessment = stats.assessment !== undefined ? stats.assessment : 0;
  const interviews = stats.interviews || 0;
  const offers = stats.offers || 0;
  const rejected = stats.rejected !== undefined ? stats.rejected : 0;

  const elTotal = document.getElementById("stat-total");
  const elApplied = document.getElementById("stat-applied");
  const elAssessment = document.getElementById("stat-assessment");
  const elInterviews = document.getElementById("stat-interviews");
  const elOffers = document.getElementById("stat-offers");
  const elRejected = document.getElementById("stat-rejected");

  if (elTotal) elTotal.textContent = total;
  if (elApplied) elApplied.textContent = applied;
  if (elAssessment) elAssessment.textContent = assessment;
  if (elInterviews) elInterviews.textContent = interviews;
  if (elOffers) elOffers.textContent = offers;
  if (elRejected) elRejected.textContent = rejected;
}

// Render Status Pipeline Progress Bar & Legend
function renderPipelineProgress(stats) {
  const total = stats.total || 0;
  const applied = stats.applied || 0;
  const assessment = stats.assessment || 0;
  const interview = stats.interviews || 0;
  const offer = stats.offers || 0;
  const rejected = stats.rejected || 0;

  const segApplied = document.getElementById("seg-applied");
  const segAssessment = document.getElementById("seg-assessment");
  const segInterview = document.getElementById("seg-interview");
  const segOffer = document.getElementById("seg-offer");
  const segRejected = document.getElementById("seg-rejected");

  if (total === 0) {
    if (segApplied) segApplied.style.width = "0%";
    if (segAssessment) segAssessment.style.width = "0%";
    if (segInterview) segInterview.style.width = "0%";
    if (segOffer) segOffer.style.width = "0%";
    if (segRejected) segRejected.style.width = "0%";
  } else {
    if (segApplied) segApplied.style.width = `${((applied / total) * 100).toFixed(1)}%`;
    if (segAssessment) segAssessment.style.width = `${((assessment / total) * 100).toFixed(1)}%`;
    if (segInterview) segInterview.style.width = `${((interview / total) * 100).toFixed(1)}%`;
    if (segOffer) segOffer.style.width = `${((offer / total) * 100).toFixed(1)}%`;
    if (segRejected) segRejected.style.width = `${((rejected / total) * 100).toFixed(1)}%`;
  }

  // Update Legend counts
  const setLegendCount = (id, count) => {
    const el = document.getElementById(id);
    if (el) {
      const pct = total > 0 ? ` (${((count / total) * 100).toFixed(0)}%)` : "";
      el.textContent = `${count}${pct}`;
    }
  };

  setLegendCount("legend-applied-count", applied);
  setLegendCount("legend-assessment-count", assessment);
  setLegendCount("legend-interview-count", interview);
  setLegendCount("legend-offer-count", offer);
  setLegendCount("legend-rejected-count", rejected);
}

// Render Upcoming Deadlines List
function renderUpcomingDeadlines(appsData) {
  const container = document.getElementById("upcoming-deadlines-list");
  if (!container) return;

  const items = (appsData && appsData.items) ? appsData.items : (Array.isArray(appsData) ? appsData : []);
  const todayStr = new Date().toISOString().slice(0, 10);

  // Filter items that have a deadline or interview date
  const upcoming = items
    .filter((app) => (app.deadline && app.deadline >= todayStr) || (app.interview_date && app.interview_date >= todayStr))
    .slice(0, 5);

  if (upcoming.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 24px 12px;">
        <div class="empty-icon" style="width: 44px; height: 44px; margin-bottom: 8px;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </div>
        <p class="empty-title" style="font-size: 0.95rem;">No upcoming deadlines</p>
        <p class="empty-text" style="font-size: 0.78rem; margin-bottom: 0;">You're all caught up on current deadlines and interviews!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = upcoming.map((app) => {
    const targetDate = app.interview_date || app.deadline;
    const isInterview = !!app.interview_date;
    const daysDiff = Math.ceil((new Date(targetDate) - new Date(todayStr)) / (1000 * 60 * 60 * 24));

    let pillClass = "deadline-normal";
    let pillText = `In ${daysDiff} days`;

    if (daysDiff === 0) {
      pillClass = "deadline-urgent";
      pillText = "Today!";
    } else if (daysDiff === 1) {
      pillClass = "deadline-soon";
      pillText = "Tomorrow";
    } else if (daysDiff <= 3) {
      pillClass = "deadline-soon";
      pillText = `In ${daysDiff} days`;
    }

    return `
      <div class="deadline-item">
        <div class="deadline-item-info">
          <div class="deadline-company">${JobTrack.escapeHtml(app.company)}</div>
          <div class="deadline-role">${JobTrack.escapeHtml(app.role)} &bull; ${isInterview ? "Interview" : "Deadline"}: ${JobTrack.formatDate(targetDate)}</div>
        </div>
        <span class="deadline-pill ${pillClass}">${pillText}</span>
      </div>
    `;
  }).join("");
}

// Render Recent Applications Table
function renderRecentApplications(appsData) {
  const tbody = document.getElementById("recent-apps-tbody");
  if (!tbody) return;

  const items = (appsData && appsData.items) ? appsData.items : (Array.isArray(appsData) ? appsData : []);

  if (items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 40px 16px;">
          <div class="empty-state" style="padding: 0;">
            <div class="empty-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
            </div>
            <p class="empty-title">No applications yet</p>
            <p class="empty-text">Track your first job application to see real-time updates and stats.</p>
            <button type="button" class="btn btn-primary btn-sm btn-open-add-modal">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Job Application
            </button>
          </div>
        </td>
      </tr>
    `;
    // Rebind add button in empty state
    const emptyBtn = tbody.querySelector(".btn-open-add-modal");
    if (emptyBtn) {
      emptyBtn.addEventListener("click", () => openAddModal());
    }
    return;
  }

  tbody.innerHTML = items.map((app) => {
    const initial = (app.company || "C").charAt(0).toUpperCase();
    return `
      <tr>
        <td>
          <div class="company-meta">
            <div class="company-initial">${initial}</div>
            <div>
              <div class="company-name">${JobTrack.escapeHtml(app.company)}</div>
              <div class="company-role">${JobTrack.escapeHtml(app.role)}</div>
            </div>
          </div>
        </td>
        <td>${JobTrack.getStatusBadge(app.status)}</td>
        <td>${JobTrack.formatDate(app.applied_date)}</td>
        <td>${app.deadline ? JobTrack.formatDate(app.deadline) : "—"}</td>
        <td>
          <a href="applications.html?q=${encodeURIComponent(app.company)}" class="table-link-btn">
            View Details
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </a>
        </td>
      </tr>
    `;
  }).join("");
}

// Quick Add Modal Controller
function initAddModal() {
  const modal = document.getElementById("add-app-modal");
  const openBtns = document.querySelectorAll(".btn-open-add-modal");
  const closeBtns = document.querySelectorAll(".modal-close, .btn-modal-cancel");
  const form = document.getElementById("add-app-form");

  if (!modal || !form) return;

  const openModal = () => {
    form.reset();
    const appliedInput = document.getElementById("modal-applied-date");
    if (appliedInput) appliedInput.value = new Date().toISOString().slice(0, 10);
    modal.classList.add("active");
  };

  const closeModal = () => {
    modal.classList.remove("active");
  };

  window.openAddModal = openModal;

  openBtns.forEach((btn) => btn.addEventListener("click", openModal));
  closeBtns.forEach((btn) => btn.addEventListener("click", closeModal));

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector("button[type='submit']");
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
      await JobTrack.apiFetch("/applications", {
        method: "POST",
        body: payload,
      });

      JobTrack.showToast(`Application for ${payload.company} added!`, "success");
      closeModal();
      loadDashboardData();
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
}
