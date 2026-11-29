/**
 * JobTrack - Auth Controller (Login & Signup)
 * Pure Vanilla JavaScript implementation
 */

document.addEventListener("DOMContentLoaded", () => {
  const isLoginPage = !!document.getElementById("login-form");
  const isSignupPage = !!document.getElementById("signup-form");

  if (!isLoginPage && !isSignupPage) return;

  // If already authenticated, redirect to dashboard
  if (JobTrack.redirectIfAuth()) return;

  // Password visibility toggle setup
  document.querySelectorAll(".btn-toggle-pw").forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.getAttribute("data-target");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.getAttribute("type") === "password";
      input.setAttribute("type", isPassword ? "text" : "password");
      button.innerHTML = isPassword
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    });
  });

  // --- LOGIN PAGE LOGIC ---
  if (isLoginPage) {
    const loginForm = document.getElementById("login-form");
    const alertBox = document.getElementById("auth-alert");
    const submitBtn = document.getElementById("login-submit-btn");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const demoFillBtn = document.getElementById("demo-fill-btn");

    // Check URL parameters for status messages
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("registered") === "1") {
      showAlert("Account created successfully! Please sign in with your credentials.", "success");
    } else if (urlParams.get("expired") === "1") {
      showAlert("Session expired. Please sign in again.", "info");
    }

    // Demo fill button
    if (demoFillBtn) {
      demoFillBtn.addEventListener("click", () => {
        emailInput.value = "user@example.com";
        passwordInput.value = "password123";
        emailInput.focus();
      });
    }

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearAlert();

      const email = emailInput.value.trim();
      const password = passwordInput.value;

      if (!email || !password) {
        showAlert("Please fill in both email and password.", "error");
        return;
      }

      setLoading(true);

      try {
        const data = await JobTrack.apiFetch("/auth/login", {
          method: "POST",
          body: { email, password },
        });

        if (!data || !data.access_token) {
          throw new Error("Invalid response from server: access token missing.");
        }

        JobTrack.setToken(data.access_token);

        // Fetch user profile info
        try {
          const profile = await JobTrack.apiFetch("/auth/me");
          if (profile) {
            JobTrack.setUser(profile);
          }
        } catch {
          JobTrack.setUser({ email });
        }

        JobTrack.showToast("Welcome back! Redirecting to dashboard...", "success");
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 600);
      } catch (err) {
        let msg = err.message || "Failed to sign in. Please verify your credentials.";
        if (err.status === 429) {
          msg = "Too many failed attempts. Please wait a minute before trying again.";
        } else if (err.status === 401) {
          msg = "Invalid email or password. Please try again.";
        }
        showAlert(msg, "error");
        setLoading(false);
      }
    });

    function setLoading(isLoading) {
      submitBtn.disabled = isLoading;
      submitBtn.innerHTML = isLoading
        ? `<span class="spinner"></span> Signing in...`
        : `Sign In`;
    }
  }

  // --- SIGNUP PAGE LOGIC ---
  if (isSignupPage) {
    const signupForm = document.getElementById("signup-form");
    const alertBox = document.getElementById("auth-alert");
    const submitBtn = document.getElementById("signup-submit-btn");
    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const confirmPasswordInput = document.getElementById("confirm-password");
    const strengthBars = document.querySelectorAll(".strength-bar");
    const strengthText = document.getElementById("strength-text");

    // Real-time password strength meter
    if (passwordInput && strengthBars.length > 0) {
      passwordInput.addEventListener("input", () => {
        const val = passwordInput.value;
        const strength = evaluatePasswordStrength(val);
        updateStrengthUI(strength);
      });
    }

    function evaluatePasswordStrength(pwd) {
      if (!pwd) return 0;
      let score = 0;
      if (pwd.length >= 8) score += 1;
      if (pwd.length >= 12) score += 1;
      if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
      if (/[0-9]/.test(pwd)) score += 1;
      if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
      return Math.min(score, 4);
    }

    function updateStrengthUI(score) {
      const colors = ["#e2e8f0", "#ef4444", "#f59e0b", "#3b82f6", "#10b981"];
      const labels = ["", "Weak", "Fair", "Good", "Strong"];

      strengthBars.forEach((bar, idx) => {
        if (score > idx) {
          bar.style.backgroundColor = colors[score];
        } else {
          bar.style.backgroundColor = "var(--border-light)";
        }
      });

      if (strengthText) {
        strengthText.textContent = labels[score];
        strengthText.style.color = colors[score];
      }
    }

    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearAlert();

      const name = nameInput ? nameInput.value.trim() : "";
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const confirmPassword = confirmPasswordInput.value;

      if (!email || !password) {
        showAlert("Email and password are required.", "error");
        return;
      }

      if (password.length < 8) {
        showAlert("Password must be at least 8 characters long.", "error");
        return;
      }

      if (password !== confirmPassword) {
        showAlert("Passwords do not match.", "error");
        return;
      }

      setLoading(true);

      try {
        await JobTrack.apiFetch("/auth/signup", {
          method: "POST",
          body: { email, password },
        });

        // Store preferred name for personalized greetings
        if (name) {
          localStorage.setItem("jobtrack_preferred_name", name);
        }

        JobTrack.showToast("Account created successfully! Redirecting to login...", "success");
        setTimeout(() => {
          window.location.href = "login.html?registered=1";
        }, 700);
      } catch (err) {
        let msg = err.message || "Registration failed.";
        if (err.status === 400 && msg.toLowerCase().includes("already registered")) {
          msg = "This email is already registered. Please sign in instead.";
        }
        showAlert(msg, "error");
        setLoading(false);
      }
    });

    function setLoading(isLoading) {
      submitBtn.disabled = isLoading;
      submitBtn.innerHTML = isLoading
        ? `<span class="spinner"></span> Creating account...`
        : `Create Account`;
    }
  }

  // --- Helper Alert Display ---
  function showAlert(message, type = "error") {
    const alertBox = document.getElementById("auth-alert");
    if (!alertBox) return;
    alertBox.className = `auth-alert ${type}`;
    alertBox.style.display = "flex";

    const iconSvg = {
      error: `<svg class="auth-alert-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
      success: `<svg class="auth-alert-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
      info: `<svg class="auth-alert-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    }[type] || "";

    alertBox.innerHTML = `
      ${iconSvg}
      <span>${JobTrack.escapeHtml(message)}</span>
    `;
  }

  function clearAlert() {
    const alertBox = document.getElementById("auth-alert");
    if (alertBox) {
      alertBox.style.display = "none";
      alertBox.innerHTML = "";
    }
  }
});
