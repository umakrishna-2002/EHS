// Patient Portal State, Supabase Live Sync & Router (index.html)

window.appState = {
  lang: "en", // "en" | "te"
  patientTab: "checkin", // "checkin" | "medicines" | "visits" | "brief" | "reports" | "profile"
  draftNote: "",
  // Live Supabase state
  user: null,
  profile: null,
  authMode: "signin",
  livePatients: null // null = Demo preview when signed out, array = Live DB when signed in
};

function getActivePatients() {
  if (window.appState.user && Array.isArray(window.appState.livePatients)) {
    return window.appState.livePatients;
  }
  return MOCK_PATIENTS;
}

function setLanguage(lang) {
  window.appState.lang = lang;
  document.documentElement.lang = lang;
  renderApp();
}

function setPatientTab(tab) {
  window.appState.patientTab = tab;
  renderApp();
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}

function clearAuthForm() {
  const form = document.getElementById("authForm");
  if (form) form.reset();
  ["authName", "authPhone", "authPassword"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

function getDisplayUserName() {
  if (window.appState.profile && window.appState.profile.full_name) {
    return window.appState.profile.full_name;
  }
  if (Array.isArray(window.appState.livePatients) && window.appState.livePatients[0]) {
    return window.appState.livePatients[0].name;
  }
  return "Account";
}

function openAuthModal() {
  if (window.appState.user) {
    const menu = document.getElementById("accountDropdown");
    if (menu) menu.classList.toggle("hidden");
    return;
  }
  clearAuthForm();
  document.getElementById("authError").style.display = "none";
  document.getElementById("authModal").classList.remove("hidden");
}

function closeAccountDropdown() {
  const menu = document.getElementById("accountDropdown");
  if (menu) menu.classList.add("hidden");
}

function goToProfileFromMenu() {
  closeAccountDropdown();
  window.appState.patientTab = "profile";
  renderApp();
}

async function performSignOut() {
  closeAccountDropdown();
  await sbSignOut();
  window.appState.user = null;
  window.appState.profile = null;
  window.appState.livePatients = null;
  clearAuthForm();
  showToast("Signed out.");
  renderApp();
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".account-menu-wrap")) {
    closeAccountDropdown();
  }
});

function closeAuthModal() {
  clearAuthForm();
  document.getElementById("authModal").classList.add("hidden");
}

function setAuthMode(mode) {
  window.appState.authMode = mode;
  const isSignUp = mode === "signup";
  document.getElementById("tabSignIn").classList.toggle("active", !isSignUp);
  document.getElementById("tabSignUp").classList.toggle("active", isSignUp);
  document.getElementById("signUpFields").classList.toggle("hidden", !isSignUp);
  document.getElementById("authSubmitBtn").textContent = isSignUp ? "Create Account" : "Sign In";
  document.getElementById("authError").style.display = "none";
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const errEl = document.getElementById("authError");
  const submitBtn = document.getElementById("authSubmitBtn");
  errEl.style.display = "none";
  submitBtn.disabled = true;

  const phone = document.getElementById("authPhone").value.trim();
  const password = document.getElementById("authPassword").value;

  try {
    if (window.appState.authMode === "signup") {
      const fullName = document.getElementById("authName").value.trim() || "Patient";
      await sbSignUp(phone, password, fullName);
      showToast("Account created! Welcome to ArogyaTrack.");
    } else {
      await sbSignIn(phone, password);
      showToast("Signed in successfully!");
    }
    closeAuthModal();
    await refreshLiveData();
  } catch (err) {
    errEl.textContent = err.message || "Authentication failed.";
    errEl.style.display = "block";
  } finally {
    submitBtn.disabled = false;
  }
}

async function refreshLiveData() {
  const { data } = await sb.auth.getSession();
  window.appState.user = data.session ? data.session.user : null;

  if (window.appState.user) {
    const profile = await sbGetProfile(window.appState.user.id);
    if (profile && profile.role === "doctor") {
      // Keep doctor accounts strictly in doctor.html
      await sbSignOut();
      window.appState.user = null;
      window.appState.profile = null;
      window.appState.livePatients = null;
      showToast("Please use the Doctor Portal for doctor accounts.");
      renderApp();
      return;
    }
    try {
      const live = await sbLoadLivePatients();
      window.appState.profile = profile;
      window.appState.livePatients = live;
    } catch (err) {
      showToast("DB Load Error: " + err.message);
    }
  } else {
    window.appState.profile = null;
    window.appState.livePatients = null;
  }
  renderApp();
}

function updateStaticLabels() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });
}

function renderApp() {
  const { lang, patientTab, user } = window.appState;

  document.getElementById("btnLangEn").classList.toggle("active", lang === "en");
  document.getElementById("btnLangTe").classList.toggle("active", lang === "te");

  const authLabel = document.getElementById("authBtnLabel");
  const authBtn = document.getElementById("btnAuthAction");
  const authChevron = document.getElementById("authChevron");
  if (user) {
    authLabel.textContent = getDisplayUserName();
    authBtn.style.borderColor = "var(--teal-600)";
    authBtn.style.color = "var(--teal-700)";
    authBtn.style.background = "var(--teal-50)";
    if (authChevron) authChevron.classList.remove("hidden");
  } else {
    authLabel.textContent = lang === "te" ? "లాగిన్" : "Sign In";
    authBtn.style.borderColor = "";
    authBtn.style.color = "";
    authBtn.style.background = "";
    if (authChevron) authChevron.classList.add("hidden");
    closeAccountDropdown();
  }

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === patientTab);
  });

  updateStaticLabels();

  const main = document.getElementById("appMain");
  const patients = getActivePatients();

  if (patients.length === 0) {
    main.innerHTML = `
      <div class="card" style="text-align:center;padding:40px;">
        <h2 style="margin-bottom:8px;">Welcome to ArogyaTrack</h2>
        <p style="color:var(--text-secondary);">No patient record found for this account yet.</p>
      </div>
    `;
  } else {
    renderPatientView(main, patients[0]);
  }

  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  refreshLiveData();
});
