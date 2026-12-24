// Doctor Portal controller (doctor.html) — completely separate session from the patient portal

const initialUrlParams = new URLSearchParams(window.location.search);

window.appState = {
  lang: "en",
  selectedPatientId: initialUrlParams.get("patient") || null,
  selectedDoctorVisitId: initialUrlParams.get("visit") || null,
  showOriginalRows: {},
  user: null,
  profile: null,
  livePatients: null,
  loading: true
};

function syncDoctorUrl(patientId, visitId) {
  try {
    const url = new URL(window.location.href);
    if (patientId) url.searchParams.set("patient", String(patientId));
    else url.searchParams.delete("patient");
    if (visitId) url.searchParams.set("visit", String(visitId));
    else url.searchParams.delete("visit");
    window.history.replaceState(null, "", url.pathname + url.search);
  } catch (err) {
    // Ignore history errors on restricted origins (e.g. file://)
  }
}

function getActivePatients() {
  return Array.isArray(window.appState.livePatients) ? window.appState.livePatients : [];
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

function toggleDoctorMenu() {
  if (!window.appState.user) return;
  document.getElementById("doctorDropdown").classList.toggle("hidden");
}

function closeDoctorDropdown() {
  const menu = document.getElementById("doctorDropdown");
  if (menu) menu.classList.add("hidden");
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".account-menu-wrap")) closeDoctorDropdown();
});

function resetDoctorSession() {
  window.appState.user = null;
  window.appState.profile = null;
  window.appState.livePatients = null;
  window.appState.selectedPatientId = null;
  window.appState.selectedDoctorVisitId = null;
  window._loggedInitialView = false;
  syncDoctorUrl(null, null);
}

async function doctorSignOut() {
  closeDoctorDropdown();
  try {
    await sbSignOut();
  } catch (err) {
    console.error(err);
  }
  resetDoctorSession();
  showToast("Signed out.");
  renderApp();
}

async function handleDoctorLogin(event) {
  event.preventDefault();
  const errEl = document.getElementById("docLoginError");
  const btn = document.getElementById("docLoginBtn");
  errEl.style.display = "none";
  btn.disabled = true;

  try {
    const user = await sbSignIn(
      document.getElementById("docPhone").value.trim(),
      document.getElementById("docPassword").value
    );
    const profile = await sbGetProfile(user.id);
    if (!profile || profile.role !== "doctor") {
      await sbSignOut();
      throw userError("Access restricted: this portal is for authorized doctor accounts only.");
    }
    window.appState.loading = true;
    renderApp();
    await refreshLiveData();
  } catch (err) {
    errEl.textContent = friendlyError(err);
    errEl.style.display = "block";
  } finally {
    btn.disabled = false;
  }
}

async function refreshLiveData() {
  try {
    const { data } = await sb.auth.getSession();
    const user = data.session ? data.session.user : null;
    if (!user) {
      resetDoctorSession();
      return;
    }

    const profile = await sbGetProfile(user.id);
    if (!profile || profile.role !== "doctor") {
      await sbSignOut(); // never let a patient session into the doctor portal
      resetDoctorSession();
      return;
    }

    const previousId = window.appState.selectedPatientId;
    const live = await sbLoadPatientsLite();
    window.appState.user = user;
    window.appState.profile = profile;
    window.appState.livePatients = live;
    const selected = live.find((p) => p.id === previousId) || live[0] || null;
    window.appState.selectedPatientId = selected ? selected.id : null;
    if (selected && (!previousId || previousId !== selected.id)) {
      window.appState.selectedDoctorVisitId = null;
    }
    syncDoctorUrl(window.appState.selectedPatientId, window.appState.selectedDoctorVisitId);
    if (selected && !window._loggedInitialView) {
      window._loggedInitialView = true;
      sbLogPatientView(selected.dbId);
    }
  } catch (err) {
    showToast(friendlyError(err));
  } finally {
    window.appState.loading = false;
    renderApp();
  }
}

// Pick up new patient check-ins without a manual refresh (once a minute, only while the tab is visible).
async function pollSelectedVisit() {
  if (document.visibilityState !== "visible" || !window.appState.user || doctorBusy) return;
  const patient = getActivePatients().find((p) => p.id === window.appState.selectedPatientId);
  if (!patient) return;
  const visit =
    patient.visits.find((v) => String(v.id) === String(window.appState.selectedDoctorVisitId)) || patient.activeVisit;
  if (!visit || !visit.loaded || visit.status !== "active") return;

  const before = JSON.stringify(visit.logs.map((l) => [l.id, l.date, l.english, l.telugu, l.legPain, l.hotFlashes, l.bloating, l.headache, l.mood, l.sleep, l.energy]));
  try {
    await sbLoadVisitDetail(patient, visit);
  } catch (err) {
    return;
  }
  const after = JSON.stringify(visit.logs.map((l) => [l.id, l.date, l.english, l.telugu, l.legPain, l.hotFlashes, l.bloating, l.headache, l.mood, l.sleep, l.energy]));
  if (before !== after) renderApp();
}

function renderDoctorLoginGate(container) {
  container.innerHTML = `
    <div style="max-width:420px;margin:48px auto;">
      <div class="card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
          <div class="brand-icon"><i data-lucide="stethoscope"></i></div>
          <div>
            <h1 style="font-size:1.25rem;font-weight:700;">Doctor Portal Sign In</h1>
            <p style="font-size:0.85rem;color:var(--text-secondary);">Authorized clinicians only</p>
          </div>
        </div>
        <form onsubmit="handleDoctorLogin(event)" autocomplete="off" class="stack" style="gap:14px;">
          <div>
            <label class="form-label" for="docPhone">Registered Phone Number</label>
            <input id="docPhone" type="tel" required pattern="[0-9+\\-\\s]{10,15}" autocomplete="off" class="text-input" />
          </div>
          <div>
            <label class="form-label" for="docPassword">Password</label>
            <input id="docPassword" type="password" required autocomplete="current-password" class="text-input" />
          </div>
          <button type="submit" id="docLoginBtn" class="btn-primary" style="width:100%;">Sign In to Clinical Portal</button>
        </form>
        <p id="docLoginError" style="color:var(--rose-600);font-size:0.84rem;margin-top:12px;display:none;"></p>
      </div>
    </div>`;
}

function renderApp() {
  const { user, profile, loading } = window.appState;
  const label = document.getElementById("doctorAuthLabel");
  const btn = document.getElementById("btnDoctorAuth");
  const chevron = document.getElementById("doctorChevron");

  if (user && profile) {
    label.textContent = profile.full_name || "Doctor";
    btn.classList.add("signed-in");
    chevron.classList.remove("hidden");
  } else {
    label.textContent = "Doctor Sign In";
    btn.classList.remove("signed-in");
    chevron.classList.add("hidden");
    closeDoctorDropdown();
  }

  const main = document.getElementById("doctorMain");
  if (loading) {
    main.innerHTML = `<div class="card" style="text-align:center;padding:40px;color:var(--text-secondary);">${esc(t("loading"))}</div>`;
  } else if (!user || !profile) {
    renderDoctorLoginGate(main);
  } else {
    renderDoctorView(main);
  }

  if (typeof lucide !== "undefined") lucide.createIcons();
}

sb.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT" && window.appState.user) {
    resetDoctorSession();
    renderApp();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  renderApp();
  refreshLiveData();
  setInterval(pollSelectedVisit, 60000);
});
