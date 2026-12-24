// Dedicated Doctor Portal Controller (doctor.html — completely separate from Patient Portal)

window.appState = {
  lang: "en",
  selectedPatientId: "p1",
  selectedDoctorVisitId: null,
  showOriginalRows: {},
  user: null,
  profile: null,
  livePatients: null
};

function getActivePatients() {
  if (window.appState.user && Array.isArray(window.appState.livePatients)) {
    return window.appState.livePatients;
  }
  return [];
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

function toggleDoctorMenu() {
  if (!window.appState.user) return;
  const menu = document.getElementById("doctorDropdown");
  if (menu) menu.classList.toggle("hidden");
}

function closeDoctorDropdown() {
  const menu = document.getElementById("doctorDropdown");
  if (menu) menu.classList.add("hidden");
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".account-menu-wrap")) {
    closeDoctorDropdown();
  }
});

async function doctorSignOut() {
  closeDoctorDropdown();
  await sbSignOut();
  window.appState.user = null;
  window.appState.profile = null;
  window.appState.livePatients = null;
  showToast("Signed out.");
  renderApp();
}

async function handleDoctorLogin(event) {
  event.preventDefault();
  const errEl = document.getElementById("docLoginError");
  const btn = document.getElementById("docLoginBtn");
  errEl.style.display = "none";
  btn.disabled = true;

  const phone = document.getElementById("docPhone").value.trim();
  const password = document.getElementById("docPassword").value;

  try {
    const user = await sbSignIn(phone, password);
    const profile = await sbGetProfile(user.id);
    if (!profile || profile.role !== "doctor") {
      await sbSignOut();
      throw new Error("Access restricted: this portal is for authorized doctor accounts only.");
    }
    showToast(`Welcome, ${profile.full_name}!`);
    await refreshLiveData();
  } catch (err) {
    errEl.textContent = err.message || "Sign in failed.";
    errEl.style.display = "block";
  } finally {
    btn.disabled = false;
  }
}

async function refreshLiveData() {
  const { data } = await sb.auth.getSession();
  const sessionUser = data.session ? data.session.user : null;

  if (sessionUser) {
    const profile = await sbGetProfile(sessionUser.id);
    if (!profile || profile.role !== "doctor") {
      // Do not allow patient sessions into doctor.html
      window.appState.user = null;
      window.appState.profile = null;
      window.appState.livePatients = null;
    } else {
      window.appState.user = sessionUser;
      window.appState.profile = profile;
      try {
        const live = await sbLoadLivePatients();
        window.appState.livePatients = live;
        if (live.length > 0 && !live.some((p) => p.id === window.appState.selectedPatientId)) {
          window.appState.selectedPatientId = live[0].id;
        }
      } catch (err) {
        showToast("DB Load Error: " + err.message);
      }
    }
  } else {
    window.appState.user = null;
    window.appState.profile = null;
    window.appState.livePatients = null;
  }

  renderApp();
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
            <input id="docPhone" type="tel" required pattern="[0-9+\-\s]{10,15}" autocomplete="off" class="text-input" placeholder="e.g. 9999999999" />
          </div>
          <div>
            <label class="form-label" for="docPassword">Password</label>
            <input id="docPassword" type="password" required minlength="6" autocomplete="new-password" class="text-input" placeholder="Enter your password" />
          </div>
          <button type="submit" id="docLoginBtn" class="btn-primary" style="width:100%;">Sign In to Clinical Portal</button>
        </form>
        <p id="docLoginError" style="color:var(--rose-600);font-size:0.84rem;margin-top:12px;display:none;"></p>
      </div>
    </div>
  `;
}

function renderApp() {
  const { user, profile } = window.appState;
  const label = document.getElementById("doctorAuthLabel");
  const btn = document.getElementById("btnDoctorAuth");
  const chevron = document.getElementById("doctorChevron");

  if (user && profile) {
    label.textContent = profile.full_name || "Doctor";
    btn.style.borderColor = "var(--teal-600)";
    btn.style.color = "var(--teal-700)";
    btn.style.background = "var(--teal-50)";
    if (chevron) chevron.classList.remove("hidden");
  } else {
    label.textContent = "Doctor Sign In";
    btn.style.borderColor = "";
    btn.style.color = "";
    btn.style.background = "";
    if (chevron) chevron.classList.add("hidden");
    closeDoctorDropdown();
  }

  const main = document.getElementById("doctorMain");
  if (!user || !profile) {
    renderDoctorLoginGate(main);
  } else {
    renderDoctorView(main);
  }

  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  refreshLiveData();
});
