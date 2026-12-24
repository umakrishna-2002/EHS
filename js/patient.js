// Patient Web Portal Views — Tailored for Menopause Care (One-Tap Chips + Real Telugu/English Mic)

let isRecordingVoice = false;
let speechRecognition = null;
let baseNoteBeforeSpeech = "";

// Draft symptom selections (0-3 scale)
const draftSymptoms = {
  legPain: 1,
  hotFlashes: 1,
  bloating: 0,
  headache: 0,
  mood: 0,
  sleep: 2,
  energy: 2
};

function renderPatientView(container, patient) {
  const tab = window.appState.patientTab;
  if (tab === "checkin") {
    container.innerHTML = renderCheckInTab(patient);
  } else if (tab === "medicines") {
    container.innerHTML = renderMedicinesTab(patient);
  } else if (tab === "visits") {
    container.innerHTML = renderVisitsTab(patient);
  } else if (tab === "brief") {
    container.innerHTML = renderBriefTab(patient);
  } else if (tab === "reports") {
    container.innerHTML = renderReportsTab();
  } else if (tab === "profile") {
    container.innerHTML = renderProfileTab(patient);
  }
}

function renderChipGroup(field, labelKey, isPositive = false) {
  const currentVal = draftSymptoms[field];
  const levels = [0, 1, 2, 3];
  const buttons = levels
    .map((lvl) => {
      const label = isPositive ? formatPositive(lvl) : formatSeverity(lvl);
      const activeClass = currentVal === lvl ? (isPositive ? `pos-${lvl}` : `active-${lvl}`) : "";
      return `
        <button
          type="button"
          class="level-chip ${activeClass}"
          onclick="setSymptomLevel('${field}', ${lvl})"
        >
          ${label}
        </button>
      `;
    })
    .join("");

  return `
    <div class="slider-card">
      <div class="form-label" style="margin-bottom:2px;">
        <span>${t(labelKey)}</span>
      </div>
      <div class="level-chips">${buttons}</div>
    </div>
  `;
}

function setSymptomLevel(field, value) {
  draftSymptoms[field] = value;
  const noteEl = document.getElementById("noteInput");
  if (noteEl) {
    window.appState.draftNote = noteEl.value;
  }
  renderApp();
}

function renderCheckInTab(patient) {
  const lang = window.appState.lang;
  const recentLogsHtml = [...patient.logs]
    .reverse()
    .slice(0, 5)
    .map(
      (log) => `
      <div class="log-item">
        <div class="log-item-header">
          <span>${log.day} • ${log.date}</span>
          <span class="badge badge-teal">${t("sleep")}: ${formatPositive(log.sleep)}</span>
        </div>
        <p class="log-text">${lang === "te" ? log.telugu : log.english}</p>
        <div class="log-metrics">
          <span class="badge badge-rose">${t("legPain")}: ${formatSeverity(log.legPain)}</span>
          <span class="badge badge-amber">${t("hotFlashes")}: ${formatSeverity(log.hotFlashes)}</span>
          <span class="badge badge-indigo">${t("bloating")}: ${formatSeverity(log.bloating)}</span>
          ${log.headache ? `<span class="badge badge-rose">${t("headache")}: ${formatSeverity(log.headache)}</span>` : ""}
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${t("checkInTitle")}</h1>
        <p class="page-subtitle">${t("checkInSubtitle")}</p>
      </div>
      <span class="badge badge-teal">
        <i data-lucide="user" style="width:14px;height:14px;"></i>
        ${lang === "te" ? patient.nameTe : patient.name}
      </span>
    </div>

    <div class="grid-2">
      <!-- Left: Check-in Form -->
      <div class="card">
        <div class="voice-box">
          <button
            id="micBtn"
            type="button"
            class="mic-btn ${isRecordingVoice ? "recording" : ""}"
            onclick="toggleVoiceInput()"
            aria-label="Voice Check-in"
          >
            <i data-lucide="${isRecordingVoice ? "square" : "mic"}"></i>
          </button>
          <div class="voice-info">
            <h3 id="voiceStatusHeading">${isRecordingVoice ? t("voiceRecording") : t("voiceHeading")}</h3>
            <p>${t("voiceSub")}</p>
          </div>
        </div>

        <form onsubmit="handleSaveCheckIn(event)">
          <div class="form-group">
            <label class="form-label" for="noteInput">${t("notesLabel")}</label>
            <textarea
              id="noteInput"
              class="input-area"
              placeholder="${t("notesPlaceholder")}"
            >${window.appState.draftNote || ""}</textarea>
          </div>

          <div class="symptom-sliders">
            ${renderChipGroup("legPain", "legPain", false)}
            ${renderChipGroup("hotFlashes", "hotFlashes", false)}
            ${renderChipGroup("bloating", "bloating", false)}
            ${renderChipGroup("headache", "headache", false)}
            ${renderChipGroup("mood", "mood", false)}
            ${renderChipGroup("sleep", "sleep", true)}
            ${renderChipGroup("energy", "energy", true)}
          </div>

          <button type="submit" class="btn-primary">
            <i data-lucide="check-circle" style="width:18px;height:18px;"></i>
            ${t("saveCheckIn")}
          </button>
        </form>
      </div>

      <!-- Right: Recent Check-ins -->
      <div class="card">
        <h2 class="card-title">
          <i data-lucide="clock"></i>
          ${t("recentLogs")}
        </h2>
        <div class="stack">
          ${recentLogsHtml}
        </div>
      </div>
    </div>
  `;
}

function updateMicUI() {
  const micBtn = document.getElementById("micBtn");
  const heading = document.getElementById("voiceStatusHeading");
  if (!micBtn || !heading) return;

  micBtn.classList.toggle("recording", isRecordingVoice);
  micBtn.innerHTML = `<i data-lucide="${isRecordingVoice ? "square" : "mic"}"></i>`;
  heading.textContent = isRecordingVoice ? t("voiceRecording") : t("voiceHeading");
  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}

function toggleVoiceInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showToast(t("voiceUnsupported"));
    return;
  }

  if (isRecordingVoice && speechRecognition) {
    speechRecognition.stop();
    return;
  }

  const noteEl = document.getElementById("noteInput");
  baseNoteBeforeSpeech = noteEl ? noteEl.value.trim() : (window.appState.draftNote || "").trim();

  const recognition = new SpeechRecognition();
  recognition.lang = window.appState.lang === "te" ? "te-IN" : "en-IN";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onstart = () => {
    isRecordingVoice = true;
    updateMicUI();
  };

  recognition.onresult = (event) => {
    let spoken = "";
    for (let i = 0; i < event.results.length; i++) {
      spoken += event.results[i][0].transcript;
    }
    const combined = baseNoteBeforeSpeech ? `${baseNoteBeforeSpeech} ${spoken.trim()}` : spoken.trim();
    window.appState.draftNote = combined;
    const currentNoteEl = document.getElementById("noteInput");
    if (currentNoteEl) {
      currentNoteEl.value = combined;
    }
  };

  recognition.onerror = (event) => {
    isRecordingVoice = false;
    updateMicUI();
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      showToast(t("voicePermissionDenied"));
    } else if (event.error !== "aborted") {
      showToast(t("voiceError"));
    }
  };

  recognition.onend = () => {
    isRecordingVoice = false;
    speechRecognition = null;
    updateMicUI();
  };

  speechRecognition = recognition;
  try {
    recognition.start();
  } catch (err) {
    isRecordingVoice = false;
    updateMicUI();
    showToast(t("voiceError"));
  }
}

async function handleSaveCheckIn(event) {
  event.preventDefault();
  const patients = getActivePatients();
  const patient = patients[0];
  const noteText = document.getElementById("noteInput").value.trim();

  // If connected to Live Supabase DB, upsert directly into daily_logs
  if (window.appState.user && patient && patient.dbId) {
    try {
      await sbSaveDailyLog(patient, noteText, draftSymptoms);
      window.appState.draftNote = "";
      showToast(t("savedToast"));
      await refreshLiveData();
    } catch (err) {
      showToast("Save failed: " + err.message);
    }
    return;
  }

  // Demo mode fallback
  const nextDayNum = patient.logs.length + 1;
  const fallbackEn = "Daily menopause check-in recorded.";
  const fallbackTe = "రోజువారీ ఆరోగ్య వివరాలు నమోదు చేయబడ్డాయి.";

  patient.logs.push({
    day: `Day ${nextDayNum}`,
    date: "Today",
    legPain: draftSymptoms.legPain,
    hotFlashes: draftSymptoms.hotFlashes,
    bloating: draftSymptoms.bloating,
    headache: draftSymptoms.headache,
    mood: draftSymptoms.mood,
    sleep: draftSymptoms.sleep,
    energy: draftSymptoms.energy,
    english: noteText || fallbackEn,
    telugu: noteText || fallbackTe
  });

  window.appState.draftNote = "";
  showToast(t("savedToast"));
  renderApp();
}

let isAddingMedicine = false;

function toggleAddMedicine() {
  isAddingMedicine = !isAddingMedicine;
  renderApp();
}

async function handleAddMedicine(event) {
  event.preventDefault();
  const patient = getActivePatients()[0];
  const name = document.getElementById("medNameInput").value.trim();
  const purpose = document.getElementById("medPurposeInput").value.trim();
  const totalDays = Number(document.getElementById("medDaysInput").value) || 5;
  const food = document.getElementById("medFoodInput").value.trim();
  const timing = ["Morning", "Afternoon", "Night"].filter((slot) => {
    const cb = document.getElementById("medTime" + slot);
    return cb && cb.checked;
  });

  if (!name) return;

  if (window.appState.user && patient.dbId) {
    try {
      await sbAddMedicine(patient, { name, purpose, totalDays, timing, food });
      isAddingMedicine = false;
      showToast("Medicine added to database!");
      await refreshLiveData();
    } catch (err) {
      showToast("Could not add medicine: " + err.message);
    }
    return;
  }

  // Demo mode fallback
  patient.medicines.push({
    name,
    purpose: purpose || "Prescribed course",
    purposeTe: purpose || "సూచించిన మందు",
    totalDays,
    currentDay: 1,
    status: "active",
    timing: timing.length ? timing : ["Morning"],
    food
  });
  isAddingMedicine = false;
  showToast("Medicine added!");
  renderApp();
}

async function handleDeleteMedicine(medId, index) {
  const patient = getActivePatients()[0];
  if (window.appState.user && medId) {
    try {
      await sbDeleteMedicine(medId);
      showToast("Medicine removed.");
      await refreshLiveData();
    } catch (err) {
      showToast("Delete failed: " + err.message);
    }
    return;
  }
  patient.medicines.splice(index, 1);
  showToast("Medicine removed.");
  renderApp();
}

function renderMedicinesTab(patient) {
  const lang = window.appState.lang;
  const medCards = patient.medicines.length
    ? patient.medicines
        .map((med, idx) => {
          const pct = Math.min(100, Math.round((med.currentDay / med.totalDays) * 100));
          const isDone = med.status === "completed";
          return `
            <div class="med-card">
              <div class="med-header">
                <div>
                  <div class="med-name">${med.name}</div>
                  <div class="med-purpose">${lang === "te" ? med.purposeTe : med.purpose}</div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                  <span class="badge ${isDone ? "badge-emerald" : "badge-teal"}">
                    ${isDone ? t("courseCompleted") : t("courseActive")}
                  </span>
                  <button
                    type="button"
                    class="btn-secondary"
                    style="padding:4px 7px;color:var(--rose-600);border-color:transparent;"
                    title="Delete medicine"
                    onclick="handleDeleteMedicine(${med.id || "null"}, ${idx})"
                  >
                    <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                  </button>
                </div>
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--text-secondary);margin-bottom:6px;">
                  <span>${t("dayOf", { current: med.currentDay, total: med.totalDays })}</span>
                  <span>${pct}%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill ${isDone ? "completed" : ""}" style="width:${pct}%"></div>
                </div>
              </div>

              <div class="timing-row">
                ${med.timing.map((tm) => `<span class="timing-chip">${tm}</span>`).join("")}
                ${med.food ? `<span class="timing-chip">${med.food}</span>` : ""}
              </div>
            </div>
          `;
        })
        .join("")
    : `<div class="card" style="grid-column:1/-1;text-align:center;color:var(--text-secondary);">No medicines added yet. Click <strong>+ Add Medicine</strong> to add a prescribed course.</div>`;

  const addFormHtml = isAddingMedicine
    ? `
      <form onsubmit="handleAddMedicine(event)" class="card stack" style="margin-bottom:20px;">
        <h2 class="card-title"><i data-lucide="pill"></i> Add Prescribed Medicine</h2>
        <div class="symptom-sliders" style="margin-bottom:0;">
          <div>
            <label class="form-label" for="medNameInput">Medicine Name</label>
            <input id="medNameInput" class="text-input" required placeholder="e.g. Calcium + Vitamin D3" />
          </div>
          <div>
            <label class="form-label" for="medPurposeInput">Purpose (Optional)</label>
            <input id="medPurposeInput" class="text-input" placeholder="e.g. Bone strength / Leg pain" />
          </div>
          <div>
            <label class="form-label" for="medDaysInput">Course Duration (Days)</label>
            <input id="medDaysInput" type="number" min="1" max="90" value="15" required class="text-input" />
          </div>
          <div>
            <label class="form-label" for="medFoodInput">Food Instruction (Optional)</label>
            <select id="medFoodInput" class="text-input">
              <option value="">None</option>
              <option value="After Food">After Food</option>
              <option value="Before Breakfast">Before Breakfast</option>
              <option value="After Dinner">After Dinner</option>
              <option value="Before Food">Before Food</option>
            </select>
          </div>
        </div>
        <div>
          <span class="form-label" style="margin-bottom:6px;">Timing</span>
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.9rem;">
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              <input id="medTimeMorning" type="checkbox" checked /> Morning
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              <input id="medTimeAfternoon" type="checkbox" /> Afternoon
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              <input id="medTimeNight" type="checkbox" checked /> Night
            </label>
          </div>
        </div>
        <div style="display:flex;gap:10px;">
          <button type="submit" class="btn-primary">Save Medicine</button>
          <button type="button" class="btn-secondary" onclick="toggleAddMedicine()">Cancel</button>
        </div>
      </form>
    `
    : "";

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${t("medicinesTitle")}</h1>
        <p class="page-subtitle">${t("medicinesSubtitle")}</p>
      </div>
      <button type="button" class="btn-primary" onclick="toggleAddMedicine()">
        <i data-lucide="plus" style="width:17px;height:17px;"></i>
        Add Medicine
      </button>
    </div>
    ${addFormHtml}
    <div class="grid-3">${medCards}</div>
  `;
}

let isAddingVisit = false;

function toggleAddVisit() {
  isAddingVisit = !isAddingVisit;
  renderApp();
}

async function handleAddVisit(event) {
  event.preventDefault();
  const patient = getActivePatients()[0];
  const visitForm = {
    visitDate: document.getElementById("visitDateInput").value,
    purpose: document.getElementById("visitPurposeInput").value.trim(),
    advice: document.getElementById("visitAdviceInput").value.trim(),
    reportsDiscussed: document.getElementById("visitReportsInput").value.trim(),
    advisedDays: document.getElementById("visitFollowupDaysInput").value.trim(),
    weightKg: document.getElementById("visitWeightInput").value.trim(),
    bp: document.getElementById("visitBpInput").value.trim(),
    pulse: document.getElementById("visitPulseInput").value.trim()
  };

  if (!visitForm.purpose) return;

  if (window.appState.user && patient.dbId) {
    try {
      await sbAddVisit(patient, visitForm);
      isAddingVisit = false;
      showToast("New visit recorded (previous visit locked).");
      await refreshLiveData();
    } catch (err) {
      showToast("Could not save visit: " + err.message);
    }
    return;
  }

  // Demo mode fallback
  patient.visits.unshift({
    date: visitForm.visitDate || "Today",
    status: "active",
    purpose: visitForm.purpose,
    advice: visitForm.advice || "—",
    reportsDiscussed: visitForm.reportsDiscussed || "None"
  });
  isAddingVisit = false;
  showToast("New visit added!");
  renderApp();
}

function renderVisitsTab(patient) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const addVisitFormHtml = isAddingVisit
    ? `
      <form onsubmit="handleAddVisit(event)" class="card stack" style="margin-bottom:18px;">
        <h2 class="card-title"><i data-lucide="calendar-plus"></i> Record New Doctor Visit</h2>
        <p class="page-subtitle" style="font-size:0.85rem;">Saving a new visit starts a fresh cycle and locks the previous visit's summary.</p>
        <div class="symptom-sliders" style="margin-bottom:0;">
          <div>
            <label class="form-label" for="visitDateInput">Visit Date</label>
            <input id="visitDateInput" type="date" class="text-input" value="${todayStr}" required />
          </div>
          <div>
            <label class="form-label" for="visitFollowupDaysInput">Advised Follow-up (Days, Optional)</label>
            <input id="visitFollowupDaysInput" type="number" min="1" max="180" value="15" class="text-input" placeholder="e.g. 15" />
          </div>
          <div style="grid-column:1/-1;">
            <label class="form-label" for="visitPurposeInput">${t("purposeLabel")}</label>
            <input id="visitPurposeInput" class="text-input" required placeholder="e.g. Menopause follow-up for leg pain & hot flashes" />
          </div>
          <div style="grid-column:1/-1;">
            <label class="form-label" for="visitAdviceInput">${t("adviceLabel")}</label>
            <textarea id="visitAdviceInput" class="input-area" style="min-height:70px;" placeholder="Doctor's advice and instructions..."></textarea>
          </div>
          <div style="grid-column:1/-1;">
            <label class="form-label" for="visitReportsInput">${t("reportsDiscussedLabel")} (Optional)</label>
            <input id="visitReportsInput" class="text-input" placeholder="e.g. Vitamin D3, Thyroid TSH" />
          </div>
          <div>
            <label class="form-label" for="visitWeightInput">OP Weight (kg, Optional)</label>
            <input id="visitWeightInput" type="number" step="0.1" class="text-input" placeholder="e.g. 64" />
          </div>
          <div>
            <label class="form-label" for="visitBpInput">OP Blood Pressure (Optional)</label>
            <input id="visitBpInput" class="text-input" placeholder="e.g. 124/80 mmHg" />
          </div>
          <div>
            <label class="form-label" for="visitPulseInput">OP Pulse (bpm, Optional)</label>
            <input id="visitPulseInput" type="number" class="text-input" placeholder="e.g. 76" />
          </div>
        </div>
        <div style="display:flex;gap:10px;">
          <button type="submit" class="btn-primary">Save Visit</button>
          <button type="button" class="btn-secondary" onclick="toggleAddVisit()">Cancel</button>
        </div>
      </form>
    `
    : "";

  const visitCards = patient.visits
    .map(
      (v) => `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="badge badge-teal">${v.date}</span>
          ${v.status ? `<span class="badge ${v.status === "active" ? "badge-emerald" : "badge-indigo"}">${v.status === "active" ? "Active Cycle" : "Completed"}</span>` : ""}
        </div>
        <div class="stack" style="gap:10px;">
          <div>
            <strong style="font-size:0.85rem;color:var(--text-muted);display:block;">${t("purposeLabel")}</strong>
            <span>${v.purpose}</span>
          </div>
          <div>
            <strong style="font-size:0.85rem;color:var(--text-muted);display:block;">${t("adviceLabel")}</strong>
            <span>${v.advice}</span>
          </div>
          <div>
            <strong style="font-size:0.85rem;color:var(--text-muted);display:block;">${t("reportsDiscussedLabel")}</strong>
            <span>${v.reportsDiscussed}</span>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${t("visitsTitle")}</h1>
        <p class="page-subtitle">${t("visitsSubtitle")}</p>
      </div>
      <button type="button" class="btn-primary" onclick="toggleAddVisit()">
        <i data-lucide="plus" style="width:17px;height:17px;"></i>
        Add Visit
      </button>
    </div>

    ${addVisitFormHtml}

    <div class="stack">
      <div class="next-visit-banner">
        <div>
          <h3>${t("nextVisitLabel")}: ${patient.nextVisitDate}</h3>
          <p>Advised follow-up window: ~${patient.daysUntilNextVisit} days (flexible)</p>
        </div>
        <i data-lucide="calendar-clock" style="width:32px;height:32px;opacity:0.9;"></i>
      </div>
      ${visitCards}
    </div>
  `;
}

function renderBriefTab(patient) {
  const lang = window.appState.lang;
  const briefText = lang === "te" ? patient.patientBriefTe : patient.patientBriefEn;
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${t("briefTitle")}</h1>
        <p class="page-subtitle">${t("briefSubtitle")}</p>
      </div>
    </div>

    <div class="card">
      <h2 class="card-title">
        <i data-lucide="sparkles"></i>
        ${t("betweenVisits")} (${patient.lastVisitDate} → Today)
      </h2>
      <p style="font-size:1.05rem;line-height:1.7;color:var(--text-primary);margin-bottom:18px;">
        ${briefText}
      </p>
      <div class="log-metrics">
        ${patient.topConcerns
          .map((c) => `<span class="badge badge-${c.type}">${c.label}</span>`)
          .join("")}
      </div>
    </div>
  `;
}

let isEditingProfile = false;

function toggleEditProfile() {
  isEditingProfile = !isEditingProfile;
  renderApp();
}

async function handleSaveProfile(event) {
  event.preventDefault();
  const patient = getActivePatients()[0];
  const form = {
    name: document.getElementById("profName").value.trim() || patient.name,
    age: document.getElementById("profAge").value.trim(),
    aadhaarLast4: document.getElementById("profAadhaar").value.replace(/\D/g, "").slice(-4),
    phone: document.getElementById("profPhone").value.trim(),
    primaryConcern: document.getElementById("profConcern").value.trim(),
    bloodGroup: document.getElementById("profBlood").value.trim(),
    heightCm: document.getElementById("profHeight").value.trim(),
    weightKg: document.getElementById("profWeight").value.trim(),
    bp: document.getElementById("profBp").value.trim(),
    pulse: document.getElementById("profPulse").value.trim(),
    allergies: document.getElementById("profAllergies").value.trim(),
    existingConditions: document.getElementById("profConditions").value.trim()
  };

  if (window.appState.user && patient.dbId) {
    try {
      await sbUpdateProfile(patient, form);
      isEditingProfile = false;
      showToast("Profile updated in database!");
      await refreshLiveData();
    } catch (err) {
      showToast("Profile save failed: " + err.message);
    }
    return;
  }

  // Demo mode update
  patient.name = form.name;
  patient.age = form.age || patient.age;
  patient.aadhaarMasked = form.aadhaarLast4 ? `XXXX-XXXX-${form.aadhaarLast4}` : patient.aadhaarMasked;
  patient.phone = form.phone || patient.phone;
  patient.primaryConcern = form.primaryConcern || patient.primaryConcern;
  patient.bloodGroup = form.bloodGroup || patient.bloodGroup;
  patient.heightCm = form.heightCm ? `${form.heightCm} cm` : patient.heightCm;
  patient.weightKg = form.weightKg ? `${form.weightKg} kg` : patient.weightKg;
  patient.bp = form.bp || patient.bp;
  patient.pulse = form.pulse ? `${form.pulse} bpm` : patient.pulse;
  patient.allergies = form.allergies || "None";
  patient.existingConditions = form.existingConditions || "None";
  isEditingProfile = false;
  showToast("Profile updated!");
  renderApp();
}

function renderProfileTab(patient) {
  const lang = window.appState.lang;
  const numOnly = (val) => String(val || "").replace(/[^0-9.]/g, "");
  const last4Only = (val) => String(val || "").replace(/\D/g, "").slice(-4);

  if (isEditingProfile) {
    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">${t("profileTitle")}</h1>
          <p class="page-subtitle">${t("profileSubtitle")}</p>
        </div>
        <button type="button" class="btn-secondary" onclick="toggleEditProfile()">Cancel</button>
      </div>

      <form onsubmit="handleSaveProfile(event)" class="card stack">
        <div class="symptom-sliders" style="margin-bottom:0;">
          <div>
            <label class="form-label" for="profName">Full Name</label>
            <input id="profName" class="text-input" value="${patient.name}" required />
          </div>
          <div>
            <label class="form-label" for="profAge">Age</label>
            <input id="profAge" type="number" min="1" max="120" class="text-input" value="${numOnly(patient.age)}" placeholder="e.g. 52" />
          </div>
          <div>
            <label class="form-label" for="profPhone">${t("phoneLabel")}</label>
            <input id="profPhone" class="text-input" value="${patient.phone === "—" ? "" : patient.phone}" placeholder="10-digit phone" />
          </div>
          <div>
            <label class="form-label" for="profAadhaar">${t("aadhaarLabel")}</label>
            <input id="profAadhaar" maxlength="4" class="text-input" value="${last4Only(patient.aadhaarMasked)}" placeholder="Last 4 digits (e.g. 4821)" />
          </div>
          <div>
            <label class="form-label" for="profConcern">${t("primaryConcernLabel")}</label>
            <input id="profConcern" class="text-input" value="${patient.primaryConcern}" />
          </div>
          <div>
            <label class="form-label" for="profBlood">${t("bloodGroupLabel")}</label>
            <input id="profBlood" class="text-input" value="${patient.bloodGroup === "—" ? "" : patient.bloodGroup}" placeholder="e.g. O+" />
          </div>
          <div>
            <label class="form-label" for="profWeight">${t("weightLabel")} (kg)</label>
            <input id="profWeight" type="number" step="0.1" class="text-input" value="${numOnly(patient.weightKg)}" placeholder="e.g. 64" />
          </div>
          <div>
            <label class="form-label" for="profHeight">${t("heightLabel")} (cm)</label>
            <input id="profHeight" type="number" step="0.1" class="text-input" value="${numOnly(patient.heightCm)}" placeholder="e.g. 156" />
          </div>
          <div>
            <label class="form-label" for="profBp">${t("bpLabel")}</label>
            <input id="profBp" class="text-input" value="${patient.bp === "—" ? "" : patient.bp}" placeholder="e.g. 120/80 mmHg" />
          </div>
          <div>
            <label class="form-label" for="profPulse">${t("pulseLabel")} (bpm)</label>
            <input id="profPulse" type="number" class="text-input" value="${numOnly(patient.pulse)}" placeholder="e.g. 76" />
          </div>
          <div>
            <label class="form-label" for="profAllergies">${t("allergiesLabel")}</label>
            <input id="profAllergies" class="text-input" value="${patient.allergies}" placeholder="None" />
          </div>
          <div>
            <label class="form-label" for="profConditions">${t("conditionsLabel")}</label>
            <input id="profConditions" class="text-input" value="${patient.existingConditions}" placeholder="e.g. Thyroid, Low Vitamin D3" />
          </div>
        </div>
        <div>
          <button type="submit" class="btn-primary">
            <i data-lucide="check-circle" style="width:18px;height:18px;"></i>
            Save Profile
          </button>
        </div>
      </form>
    `;
  }

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${t("profileTitle")}</h1>
        <p class="page-subtitle">${t("profileSubtitle")}</p>
      </div>
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="badge badge-teal">${patient.patientCode}</span>
        <button type="button" class="btn-secondary" onclick="toggleEditProfile()">
          <i data-lucide="pencil" style="width:14px;height:14px;"></i>
          Edit Profile
        </button>
      </div>
    </div>

    <div class="stack">
      <div class="card">
        <h2 class="card-title">
          <i data-lucide="id-card"></i>
          ${lang === "te" ? patient.nameTe : patient.name} (${patient.age} yrs • ${patient.gender})
        </h2>
        <div class="profile-strip" style="margin-bottom:0;">
          <div>
            <span class="profile-item-label">${t("patientIdLabel")}</span>
            <span class="profile-item-value">${patient.patientCode}</span>
          </div>
          <div>
            <span class="profile-item-label">${t("aadhaarLabel")}</span>
            <span class="profile-item-value">${patient.aadhaarMasked}</span>
          </div>
          <div>
            <span class="profile-item-label">${t("primaryConcernLabel")}</span>
            <span class="profile-item-value">${patient.primaryConcern}</span>
          </div>
          <div>
            <span class="profile-item-label">${t("phoneLabel")}</span>
            <span class="profile-item-value">${patient.phone}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">
          <i data-lucide="heart-pulse"></i>
          Latest OP Vitals &amp; Background
        </h2>
        <div class="profile-strip" style="margin-bottom:0;">
          <div>
            <span class="profile-item-label">${t("weightLabel")}</span>
            <span class="profile-item-value">${patient.weightKg}</span>
          </div>
          <div>
            <span class="profile-item-label">${t("heightLabel")}</span>
            <span class="profile-item-value">${patient.heightCm}</span>
          </div>
          <div>
            <span class="profile-item-label">${t("bpLabel")}</span>
            <span class="profile-item-value">${patient.bp}</span>
          </div>
          <div>
            <span class="profile-item-label">${t("pulseLabel")}</span>
            <span class="profile-item-value">${patient.pulse}</span>
          </div>
          <div>
            <span class="profile-item-label">${t("bloodGroupLabel")}</span>
            <span class="profile-item-value">${patient.bloodGroup}</span>
          </div>
          <div>
            <span class="profile-item-label">${t("allergiesLabel")}</span>
            <span class="profile-item-value">${patient.allergies}</span>
          </div>
          <div style="grid-column: span 2;">
            <span class="profile-item-label">${t("conditionsLabel")}</span>
            <span class="profile-item-value">${patient.existingConditions}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderReportsTab() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${t("reportsTitle")}</h1>
        <p class="page-subtitle">${t("reportsSubtitle")}</p>
      </div>
    </div>

    <div class="placeholder-box">
      <div class="placeholder-icon">
        <i data-lucide="file-plus-2" style="width:28px;height:28px;"></i>
      </div>
      <div style="margin-bottom:10px;">
        <span class="badge badge-indigo">${t("comingSoonBadge")}</span>
      </div>
      <h2 style="font-size:1.2rem;margin-bottom:8px;">${t("reportsComingSoonTitle")}</h2>
      <p style="max-width:480px;margin:0 auto;color:var(--text-secondary);font-size:0.95rem;">
        ${t("reportsComingSoonDesc")}
      </p>
    </div>
  `;
}
