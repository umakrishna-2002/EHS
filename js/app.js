// Patient Portal controller (index.html): state, auth, loading, rendering

window.appState = {
  lang: "en", // "en" | "te"
  patientTab: "checkin", // "checkin" | "medicines" | "visits" | "brief" | "reports" | "profile"
  draftNote: "",
  user: null,
  profile: null,
  authMode: "signin",
  livePatients: null,
  loading: true
};

function getActivePatients() {
  return Array.isArray(window.appState.livePatients) ? window.appState.livePatients : [];
}

function setLanguage(lang) {
  stopVoiceIfRunning();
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
  window._toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

// ---------------------------------------------------------------------------
// Auth UI
// ---------------------------------------------------------------------------
function clearAuthForm() {
  const form = document.getElementById("authForm");
  if (form) form.reset();
}

function getDisplayUserName() {
  if (window.appState.profile && window.appState.profile.full_name) return window.appState.profile.full_name;
  const first = getActivePatients()[0];
  return first ? first.name : "Account";
}

function openAuthModal(mode) {
  if (window.appState.user) {
    const menu = document.getElementById("accountDropdown");
    if (menu) menu.classList.toggle("hidden");
    return;
  }
  clearAuthForm();
  setAuthMode(mode || "signin");
  document.getElementById("authModal").classList.remove("hidden");
}

function closeAccountDropdown() {
  const menu = document.getElementById("accountDropdown");
  if (menu) menu.classList.add("hidden");
}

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
  document.getElementById("consentRow").classList.toggle("hidden", !isSignUp);
  document.getElementById("authSubmitBtn").textContent = t(isSignUp ? "createAccount" : "signIn");
  document.getElementById("authPassword").autocomplete = isSignUp ? "new-password" : "current-password";
  document.getElementById("authError").style.display = "none";
}

function goToProfileFromMenu() {
  closeAccountDropdown();
  window.appState.patientTab = "profile";
  renderApp();
}

function resetSession() {
  window.appState.user = null;
  window.appState.profile = null;
  window.appState.livePatients = null;
  window.appState.patientTab = "checkin";
  resetDraft();
}

async function performSignOut() {
  closeAccountDropdown();
  try {
    await sbSignOut();
  } catch (err) {
    console.error(err);
  }
  resetSession();
  clearAuthForm();
  showToast(t("signedOut"));
  renderApp();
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
      const consent = document.getElementById("authConsent").checked;
      await sbSignUp(phone, password, fullName, consent);
      showToast(t("accountCreated"));
    } else {
      await sbSignIn(phone, password);
      showToast(t("signedIn"));
    }
    closeAuthModal();
    resetDraft();
    window.appState.loading = true;
    renderApp();
    await refreshLiveData();
  } catch (err) {
    errEl.textContent = friendlyError(err);
    errEl.style.display = "block";
  } finally {
    submitBtn.disabled = false;
  }
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
async function refreshLiveData() {
  try {
    const { data } = await sb.auth.getSession();
    const user = data.session ? data.session.user : null;

    if (!user) {
      resetSession();
      return;
    }

    const profile = await sbGetProfile(user.id);
    if (profile && profile.role === "doctor") {
      await sbSignOut(); // doctors belong in doctor.html
      resetSession();
      showToast(t("useDoctorPortal"));
      return;
    }

    const live = await sbLoadPatientsLite();
    if (live[0]) await sbLoadVisitDetail(live[0], live[0].activeVisit);

    window.appState.user = user;
    window.appState.profile = profile;
    window.appState.livePatients = live;
  } catch (err) {
    showToast(friendlyError(err));
  } finally {
    window.appState.loading = false;
    renderApp();
  }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function updateStaticLabels() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
}

function renderSignedOutLanding(main) {
  main.innerHTML = `
    <div class="card" style="max-width:520px;margin:32px auto;text-align:center;padding:40px 28px;">
      <div class="brand-icon" style="margin:0 auto 16px;width:56px;height:56px;border-radius:14px;">
        <i data-lucide="heart-pulse" style="width:30px;height:30px;"></i>
      </div>
      <h1 class="page-title" style="margin-bottom:8px;">${esc(t("welcomeTitle"))}</h1>
      <p class="page-subtitle" style="margin-bottom:22px;">${esc(t("welcomeDesc"))}</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <button type="button" class="btn-primary" onclick="openAuthModal('signin')">${esc(t("signIn"))}</button>
        <button type="button" class="btn-secondary" onclick="openAuthModal('signup')">${esc(t("createAccount"))}</button>
      </div>
      <p style="margin-top:18px;font-size:0.82rem;"><a href="privacy.html" target="_blank" rel="noopener">${esc(t("privacyLink"))}</a></p>
    </div>`;
}

function renderApp() {
  const { lang, patientTab, user, loading } = window.appState;

  document.getElementById("btnLangEn").classList.toggle("active", lang === "en");
  document.getElementById("btnLangTe").classList.toggle("active", lang === "te");

  const authLabel = document.getElementById("authBtnLabel");
  const authBtn = document.getElementById("btnAuthAction");
  const authChevron = document.getElementById("authChevron");
  if (user) {
    authLabel.textContent = getDisplayUserName();
    authBtn.classList.add("signed-in");
    authChevron.classList.remove("hidden");
  } else {
    authLabel.textContent = t("signIn");
    authBtn.classList.remove("signed-in");
    authChevron.classList.add("hidden");
    closeAccountDropdown();
  }

  document.getElementById("patientNav").classList.toggle("hidden", !user);
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === patientTab);
  });

  updateStaticLabels();

  const main = document.getElementById("appMain");
  const patients = getActivePatients();

  if (loading) {
    main.innerHTML = `<div class="card" style="text-align:center;padding:40px;color:var(--text-secondary);">${esc(t("loading"))}</div>`;
  } else if (!user) {
    renderSignedOutLanding(main);
  } else if (patients.length === 0) {
    main.innerHTML = `<div class="card" style="text-align:center;padding:40px;color:var(--text-secondary);">${esc(t("noPatientRecord"))}</div>`;
  } else {
    renderPatientView(main, patients[0]);
  }

  if (typeof lucide !== "undefined") lucide.createIcons();
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".account-menu-wrap")) closeAccountDropdown();
});

// If the session ends elsewhere (token revoked, sign-out in another tab), reflect it immediately.
sb.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT" && window.appState.user) {
    resetSession();
    renderApp();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  renderApp();
  refreshLiveData();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
});
