// Patient Web Portal views — Daily Check-in, Medicines, Visits, Progress Brief, Reports, Profile.
// Every piece of user-controlled text is passed through esc() before it reaches innerHTML.

let isRecordingVoice = false;
let speechRecognition = null;
let baseNoteBeforeSpeech = "";

let isAddingMedicine = false;
let isAddingVisit = false;
let isEditingProfile = false;
let isBusy = false; // prevents double-submits

const POSITIVE_FIELDS = new Set(["sleep", "energy"]);

// Draft symptom selections (0-3). null = the patient has NOT rated it (we never invent a value).
const draftSymptoms = {
  legPain: null,
  hotFlashes: null,
  bloating: null,
  headache: null,
  mood: null,
  sleep: null,
  energy: null
};

function resetDraft() {
  Object.keys(draftSymptoms).forEach((k) => (draftSymptoms[k] = null));
  if (window.appState) window.appState.draftNote = "";
}

function renderPatientView(container, patient) {
  const tab = window.appState.patientTab;
  if (tab === "checkin") container.innerHTML = renderCheckInTab(patient);
  else if (tab === "medicines") container.innerHTML = renderMedicinesTab(patient);
  else if (tab === "visits") container.innerHTML = renderVisitsTab(patient);
  else if (tab === "brief") container.innerHTML = renderBriefTab(patient);
  else if (tab === "reports") container.innerHTML = renderReportsTab();
  else if (tab === "profile") container.innerHTML = renderProfileTab(patient);
}

function noteFor(log) {
  if (window.appState.lang === "te") return log.telugu || log.english || "";
  return log.english || log.telugu || "";
}

// ---------------------------------------------------------------------------
// Daily check-in
// ---------------------------------------------------------------------------
function todaysLog(patient) {
  const today = localDate();
  return patient.logs.find((l) => l.date === today) || null;
}

function chipButtons(field, isPositive) {
  const current = draftSymptoms[field];
  return [0, 1, 2, 3]
    .map((lvl) => {
      const label = isPositive ? formatPositive(lvl) : formatSeverity(lvl);
      const activeClass = current === lvl ? (isPositive ? `pos-${lvl}` : `active-${lvl}`) : "";
      return `<button type="button" class="level-chip ${activeClass}" aria-pressed="${current === lvl}" onclick="setSymptomLevel('${field}', ${lvl})">${esc(label)}</button>`;
    })
    .join("");
}

function renderChipGroup(field) {
  const isPositive = POSITIVE_FIELDS.has(field);
  return `
    <div class="slider-card">
      <div class="form-label" style="margin-bottom:2px;"><span>${esc(t(field))}</span></div>
      <div class="level-chips" id="chips-${field}">${chipButtons(field, isPositive)}</div>
    </div>
  `;
}

// Tapping the selected chip again clears it (back to "not rated").
function setSymptomLevel(field, value) {
  draftSymptoms[field] = draftSymptoms[field] === value ? null : value;
  const group = document.getElementById(`chips-${field}`);
  if (group) group.innerHTML = chipButtons(field, POSITIVE_FIELDS.has(field));
}

function ratingBadges(log) {
  const defs = [
    ["legPain", "badge-rose"],
    ["hotFlashes", "badge-amber"],
    ["bloating", "badge-indigo"],
    ["headache", "badge-rose"],
    ["mood", "badge-amber"],
    ["energy", "badge-teal"]
  ];
  return defs
    .filter(([k]) => log[k] !== null && log[k] !== undefined)
    .map(([k, cls]) => {
      const text = POSITIVE_FIELDS.has(k) ? formatPositive(log[k]) : formatSeverity(log[k]);
      return `<span class="badge ${cls}">${esc(t(k))}: ${esc(text)}</span>`;
    })
    .join("");
}

function renderCheckInTab(patient) {
  const lang = window.appState.lang;
  const saved = todaysLog(patient);

  const recentLogsHtml = patient.logs.length
    ? [...patient.logs]
        .reverse()
        .slice(0, 5)
        .map((log) => {
          const note = noteFor(log);
          return `
          <div class="log-item">
            <div class="log-item-header">
              <span>${esc(log.day)} • ${esc(log.date)}</span>
              ${log.sleep !== null ? `<span class="badge badge-teal">${esc(t("sleep"))}: ${esc(formatPositive(log.sleep))}</span>` : ""}
            </div>
            <p class="log-text">${note ? esc(note) : `<em style="color:var(--text-muted);">${esc(t("noNote"))}</em>`}</p>
            <div class="log-metrics">${ratingBadges(log)}</div>
          </div>`;
        })
        .join("")
    : `<p style="color:var(--text-secondary);font-size:0.92rem;">${esc(t("recentEmpty"))}</p>`;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${esc(t("checkInTitle"))}</h1>
        <p class="page-subtitle">${esc(t("checkInSubtitle"))}</p>
      </div>
      <span class="badge badge-teal">
        <i data-lucide="user" style="width:14px;height:14px;"></i>
        ${esc(lang === "te" ? patient.nameTe : patient.name)}
      </span>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="voice-box">
          <button id="micBtn" type="button" class="mic-btn ${isRecordingVoice ? "recording" : ""}" onclick="toggleVoiceInput()" aria-label="Voice Check-in">
            <i data-lucide="${isRecordingVoice ? "square" : "mic"}"></i>
          </button>
          <div class="voice-info">
            <h3 id="voiceStatusHeading">${esc(isRecordingVoice ? t("voiceRecording") : t("voiceHeading"))}</h3>
            <p>${esc(t("voiceSub"))}</p>
            <p style="font-size:0.78rem;color:var(--text-muted);margin-top:4px;">${esc(t("voicePrivacy"))}</p>
          </div>
        </div>

        ${saved ? `<p class="badge badge-emerald" style="margin-bottom:14px;">${esc(t("todaySaved"))}</p>` : ""}

        <form onsubmit="handleSaveCheckIn(event)">
          <div class="form-group">
            <label class="form-label" for="noteInput">${esc(t("notesLabel"))}</label>
            <textarea id="noteInput" class="input-area" maxlength="2000"
              placeholder="${esc(t("notesPlaceholder"))}"
              oninput="window.appState.draftNote = this.value">${esc(window.appState.draftNote || "")}</textarea>
          </div>

          <div class="symptom-sliders">
            ${["legPain", "hotFlashes", "bloating", "headache", "mood", "sleep", "energy"].map(renderChipGroup).join("")}
          </div>

          <button type="submit" id="saveCheckInBtn" class="btn-primary">
            <i data-lucide="check-circle" style="width:18px;height:18px;"></i>
            ${esc(t("saveCheckIn"))}
          </button>
        </form>
      </div>

      <div class="card">
        <h2 class="card-title"><i data-lucide="clock"></i> ${esc(t("recentLogs"))}</h2>
        <div class="stack">${recentLogsHtml}</div>
      </div>
    </div>
  `;
}

async function handleSaveCheckIn(event) {
  event.preventDefault();
  if (isBusy) return;
  const patient = getActivePatients()[0];
  if (!patient) return;

  const noteText = (document.getElementById("noteInput").value || "").trim();
  const anyRated = Object.values(draftSymptoms).some((v) => v !== null);
  if (!noteText && !anyRated) {
    showToast(t("needInput"));
    return;
  }

  isBusy = true;
  const btn = document.getElementById("saveCheckInBtn");
  if (btn) btn.disabled = true;
  try {
    stopVoiceIfRunning();
    await sbSaveDailyLog(patient, noteText, draftSymptoms);
    // Clear the check-in form and selected symptom chips after saving.
    resetDraft();
    await sbLoadVisitDetail(patient, patient.activeVisit);
    showToast(t("savedToast"));
    renderApp();
  } catch (err) {
    showToast(friendlyError(err));
    if (btn) btn.disabled = false;
  } finally {
    isBusy = false;
  }
}

// ---------------------------------------------------------------------------
// Voice input (Web Speech API)
// ---------------------------------------------------------------------------
function stopVoiceIfRunning() {
  if (isRecordingVoice && speechRecognition) {
    try {
      speechRecognition.stop();
    } catch (e) {
      /* already stopped */
    }
  }
}

function updateMicUI() {
  const micBtn = document.getElementById("micBtn");
  const heading = document.getElementById("voiceStatusHeading");
  if (!micBtn || !heading) return;
  micBtn.classList.toggle("recording", isRecordingVoice);
  micBtn.innerHTML = `<i data-lucide="${isRecordingVoice ? "square" : "mic"}"></i>`;
  heading.textContent = isRecordingVoice ? t("voiceRecording") : t("voiceHeading");
  if (typeof lucide !== "undefined") lucide.createIcons();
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
    for (let i = 0; i < event.results.length; i++) spoken += event.results[i][0].transcript;
    const combined = baseNoteBeforeSpeech ? `${baseNoteBeforeSpeech} ${spoken.trim()}` : spoken.trim();
    window.appState.draftNote = combined;
    const el = document.getElementById("noteInput");
    if (el) el.value = combined;
  };

  recognition.onerror = (event) => {
    isRecordingVoice = false;
    updateMicUI();
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      showToast(t("voicePermissionDenied"));
    } else if (event.error !== "aborted" && event.error !== "no-speech") {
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

// ---------------------------------------------------------------------------
// Medicines
// ---------------------------------------------------------------------------
function toggleAddMedicine() {
  isAddingMedicine = !isAddingMedicine;
  renderApp();
}

async function handleAddMedicine(event) {
  event.preventDefault();
  if (isBusy) return;
  const patient = getActivePatients()[0];
  const name = document.getElementById("medNameInput").value.trim();
  const purpose = document.getElementById("medPurposeInput").value.trim();
  const totalDays = Math.max(1, Math.min(365, Number(document.getElementById("medDaysInput").value) || 5));
  const food = document.getElementById("medFoodInput").value.trim();
  const timing = ["Morning", "Afternoon", "Night"].filter((slot) => {
    const cb = document.getElementById("medTime" + slot);
    return cb && cb.checked;
  });
  if (!name) return;

  isBusy = true;
  try {
    await sbAddMedicine(patient, { name, purpose, totalDays, timing, food });
    isAddingMedicine = false;
    await sbLoadVisitDetail(patient, patient.activeVisit);
    showToast(t("medicineAdded"));
    renderApp();
  } catch (err) {
    showToast(friendlyError(err));
  } finally {
    isBusy = false;
  }
}

async function handleDeleteMedicine(medId) {
  if (isBusy) return;
  const patient = getActivePatients()[0];
  isBusy = true;
  try {
    await sbDeleteMedicine(medId);
    await sbLoadVisitDetail(patient, patient.activeVisit);
    showToast(t("medicineRemoved"));
    renderApp();
  } catch (err) {
    showToast(friendlyError(err));
  } finally {
    isBusy = false;
  }
}

function renderMedicinesTab(patient) {
  const lang = window.appState.lang;
  const medCards = patient.medicines.length
    ? patient.medicines
        .map((med) => {
          const pct = Math.min(100, Math.round((med.currentDay / med.totalDays) * 100));
          const isDone = med.status === "completed";
          const purpose = lang === "te" ? med.purposeTe : med.purpose;
          return `
            <div class="med-card">
              <div class="med-header">
                <div>
                  <div class="med-name">${esc(med.name)}</div>
                  <div class="med-purpose">${esc(purpose)}</div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                  <span class="badge ${isDone ? "badge-emerald" : "badge-teal"}">${esc(isDone ? t("courseCompleted") : t("courseActive"))}</span>
                  <button type="button" class="btn-secondary" style="padding:4px 7px;color:var(--rose-600);border-color:transparent;"
                    title="${esc(t("deleteMedicine"))}" aria-label="${esc(t("deleteMedicine"))}"
                    onclick="handleDeleteMedicine(${Number(med.id)})">
                    <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                  </button>
                </div>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--text-secondary);margin-bottom:6px;">
                  <span>${esc(t("dayOf", { current: med.currentDay, total: med.totalDays }))}</span>
                  <span>${pct}%</span>
                </div>
                <div class="progress-track"><div class="progress-fill ${isDone ? "completed" : ""}" style="width:${pct}%"></div></div>
              </div>
              <div class="timing-row">
                ${med.timing.map((tm) => `<span class="timing-chip">${esc(timingLabel(tm))}</span>`).join("")}
                ${med.food ? `<span class="timing-chip">${esc(foodLabel(med.food))}</span>` : ""}
              </div>
            </div>`;
        })
        .join("")
    : `<div class="card" style="grid-column:1/-1;text-align:center;color:var(--text-secondary);">${esc(t("noMedicines"))}</div>`;

  const addFormHtml = isAddingMedicine
    ? `
      <form onsubmit="handleAddMedicine(event)" class="card stack" style="margin-bottom:20px;">
        <h2 class="card-title"><i data-lucide="pill"></i> ${esc(t("addMedicineTitle"))}</h2>
        <div class="symptom-sliders" style="margin-bottom:0;">
          <div>
            <label class="form-label" for="medNameInput">${esc(t("medName"))}</label>
            <input id="medNameInput" class="text-input" required maxlength="200" />
          </div>
          <div>
            <label class="form-label" for="medPurposeInput">${esc(t("medPurpose"))}</label>
            <input id="medPurposeInput" class="text-input" maxlength="300" />
          </div>
          <div>
            <label class="form-label" for="medDaysInput">${esc(t("medDays"))}</label>
            <input id="medDaysInput" type="number" min="1" max="365" value="15" required class="text-input" />
          </div>
          <div>
            <label class="form-label" for="medFoodInput">${esc(t("medFood"))}</label>
            <select id="medFoodInput" class="text-input">
              <option value="">${esc(t("foodNone"))}</option>
              <option value="After Food">${esc(t("afterFood"))}</option>
              <option value="Before Breakfast">${esc(t("beforeBreakfast"))}</option>
              <option value="After Dinner">${esc(t("afterDinner"))}</option>
              <option value="Before Food">${esc(t("beforeFood"))}</option>
            </select>
          </div>
        </div>
        <div>
          <span class="form-label" style="margin-bottom:6px;">${esc(t("medTiming"))}</span>
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.9rem;">
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input id="medTimeMorning" type="checkbox" checked /> ${esc(t("morning"))}</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input id="medTimeAfternoon" type="checkbox" /> ${esc(t("afternoon"))}</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input id="medTimeNight" type="checkbox" checked /> ${esc(t("night"))}</label>
          </div>
        </div>
        <div style="display:flex;gap:10px;">
          <button type="submit" class="btn-primary">${esc(t("saveMedicine"))}</button>
          <button type="button" class="btn-secondary" onclick="toggleAddMedicine()">${esc(t("cancel"))}</button>
        </div>
      </form>`
    : "";

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${esc(t("medicinesTitle"))}</h1>
        <p class="page-subtitle">${esc(t("medicinesSubtitle"))}</p>
      </div>
      <button type="button" class="btn-primary" onclick="toggleAddMedicine()">
        <i data-lucide="plus" style="width:17px;height:17px;"></i> ${esc(t("addMedicine"))}
      </button>
    </div>
    ${addFormHtml}
    <div class="grid-3">${medCards}</div>
  `;
}

// ---------------------------------------------------------------------------
// Visits
// ---------------------------------------------------------------------------
function toggleAddVisit() {
  isAddingVisit = !isAddingVisit;
  renderApp();
}

async function handleAddVisit(event) {
  event.preventDefault();
  if (isBusy) return;
  const patient = getActivePatients()[0];
  const f = {
    visitDate: document.getElementById("visitDateInput").value,
    purpose: document.getElementById("visitPurposeInput").value.trim(),
    advice: document.getElementById("visitAdviceInput").value.trim(),
    reportsDiscussed: document.getElementById("visitReportsInput").value.trim(),
    advisedDays: document.getElementById("visitFollowupDaysInput").value.trim(),
    weightKg: document.getElementById("visitWeightInput").value.trim(),
    bp: document.getElementById("visitBpInput").value.trim(),
    pulse: document.getElementById("visitPulseInput").value.trim()
  };
  if (!f.purpose) return;

  isBusy = true;
  try {
    await sbAddVisit(patient, f);
    isAddingVisit = false;
    draftPrefilledKey = null; // new cycle: start the check-in form fresh
    showToast(t("visitSaved"));
    await refreshLiveData();
  } catch (err) {
    showToast(friendlyError(err));
  } finally {
    isBusy = false;
  }
}

function renderVisitsTab(patient) {
  const addVisitFormHtml = isAddingVisit
    ? `
      <form onsubmit="handleAddVisit(event)" class="card stack" style="margin-bottom:18px;">
        <h2 class="card-title"><i data-lucide="calendar-plus"></i> ${esc(t("recordVisit"))}</h2>
        <p class="page-subtitle" style="font-size:0.85rem;">${esc(t("visitHint"))}</p>
        <div class="symptom-sliders" style="margin-bottom:0;">
          <div>
            <label class="form-label" for="visitDateInput">${esc(t("visitDate"))}</label>
            <input id="visitDateInput" type="date" class="text-input" value="${esc(localDate())}" required />
          </div>
          <div>
            <label class="form-label" for="visitFollowupDaysInput">${esc(t("followupDays"))}</label>
            <input id="visitFollowupDaysInput" type="number" min="1" max="180" value="15" class="text-input" />
          </div>
          <div style="grid-column:1/-1;">
            <label class="form-label" for="visitPurposeInput">${esc(t("purposeLabel"))}</label>
            <input id="visitPurposeInput" class="text-input" required maxlength="500" />
          </div>
          <div style="grid-column:1/-1;">
            <label class="form-label" for="visitAdviceInput">${esc(t("adviceLabel"))}</label>
            <textarea id="visitAdviceInput" class="input-area" style="min-height:70px;" maxlength="4000"></textarea>
          </div>
          <div style="grid-column:1/-1;">
            <label class="form-label" for="visitReportsInput">${esc(t("reportsDiscussedLabel"))}</label>
            <input id="visitReportsInput" class="text-input" maxlength="1000" />
          </div>
          <div>
            <label class="form-label" for="visitWeightInput">${esc(t("opWeight"))}</label>
            <input id="visitWeightInput" type="number" step="0.1" min="1" max="400" class="text-input" />
          </div>
          <div>
            <label class="form-label" for="visitBpInput">${esc(t("opBp"))}</label>
            <input id="visitBpInput" class="text-input" maxlength="20" placeholder="120/80" />
          </div>
          <div>
            <label class="form-label" for="visitPulseInput">${esc(t("opPulse"))}</label>
            <input id="visitPulseInput" type="number" min="20" max="250" class="text-input" />
          </div>
        </div>
        <div style="display:flex;gap:10px;">
          <button type="submit" class="btn-primary">${esc(t("saveVisit"))}</button>
          <button type="button" class="btn-secondary" onclick="toggleAddVisit()">${esc(t("cancel"))}</button>
        </div>
      </form>`
    : "";

  const visitCards = patient.visits
    .map(
      (v) => `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="badge badge-teal">${esc(v.date)}</span>
          <span class="badge ${v.status === "active" ? "badge-emerald" : "badge-indigo"}">${esc(v.status === "active" ? t("activeCycle") : t("completedCycle"))}</span>
        </div>
        <div class="stack" style="gap:10px;">
          <div><strong style="font-size:0.85rem;color:var(--text-muted);display:block;">${esc(t("purposeLabel"))}</strong><span>${esc(v.purpose)}</span></div>
          <div><strong style="font-size:0.85rem;color:var(--text-muted);display:block;">${esc(t("adviceLabel"))}</strong><span>${esc(v.advice)}</span></div>
          <div><strong style="font-size:0.85rem;color:var(--text-muted);display:block;">${esc(t("reportsDiscussedLabel"))}</strong><span>${esc(v.reportsDiscussed)}</span></div>
        </div>
      </div>`
    )
    .join("");

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${esc(t("visitsTitle"))}</h1>
        <p class="page-subtitle">${esc(t("visitsSubtitle"))}</p>
      </div>
      <button type="button" class="btn-primary" onclick="toggleAddVisit()">
        <i data-lucide="plus" style="width:17px;height:17px;"></i> ${esc(t("addVisit"))}
      </button>
    </div>
    ${addVisitFormHtml}
    <div class="stack">
      <div class="next-visit-banner">
        <div>
          <h3>${esc(t("nextVisitLabel"))}: ${esc(patient.nextVisitDate || t("flexible"))}</h3>
          ${patient.daysUntilNextVisit ? `<p>${esc(t("followupWindow", { days: patient.daysUntilNextVisit }))}</p>` : ""}
        </div>
        <i data-lucide="calendar-clock" style="width:32px;height:32px;opacity:0.9;"></i>
      </div>
      ${visitCards}
    </div>
  `;
}

// ---------------------------------------------------------------------------
// Progress brief & reports
// ---------------------------------------------------------------------------
function renderBriefTab(patient) {
  const lang = window.appState.lang;
  const stored = lang === "te" ? patient.activeVisit && patient.activeVisit.summaryTe : patient.activeVisit && patient.activeVisit.summaryEn;
  const lines = stored ? stored.split("\n").filter(Boolean) : buildFactualSummary(patient.logs);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${esc(t("briefTitle"))}</h1>
        <p class="page-subtitle">${esc(t("briefSubtitle"))}</p>
      </div>
    </div>
    <div class="card">
      <h2 class="card-title"><i data-lucide="sparkles"></i> ${esc(t("betweenVisits"))} (${esc(patient.lastVisitDate)} → ${esc(localDate())})</h2>
      <ul class="summary-bullets">${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
    </div>
  `;
}

function renderReportsTab() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${esc(t("reportsTitle"))}</h1>
        <p class="page-subtitle">${esc(t("reportsSubtitle"))}</p>
      </div>
    </div>
    <div class="placeholder-box">
      <div class="placeholder-icon"><i data-lucide="file-plus-2" style="width:28px;height:28px;"></i></div>
      <div style="margin-bottom:10px;"><span class="badge badge-indigo">${esc(t("comingSoonBadge"))}</span></div>
      <h2 style="font-size:1.2rem;margin-bottom:8px;">${esc(t("reportsComingSoonTitle"))}</h2>
      <p style="max-width:480px;margin:0 auto;color:var(--text-secondary);font-size:0.95rem;">${esc(t("reportsComingSoonDesc"))}</p>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------
function toggleEditProfile() {
  isEditingProfile = !isEditingProfile;
  renderApp();
}

async function handleSaveProfile(event) {
  event.preventDefault();
  if (isBusy) return;
  const patient = getActivePatients()[0];
  const form = {
    name: document.getElementById("profName").value.trim() || patient.name,
    age: document.getElementById("profAge").value.trim(),
    aadhaarLast4: document.getElementById("profAadhaar").value.replace(/\D/g, ""),
    primaryConcern: document.getElementById("profConcern").value.trim(),
    bloodGroup: document.getElementById("profBlood").value.trim(),
    heightCm: document.getElementById("profHeight").value.trim(),
    weightKg: document.getElementById("profWeight").value.trim(),
    bp: document.getElementById("profBp").value.trim(),
    pulse: document.getElementById("profPulse").value.trim(),
    allergies: document.getElementById("profAllergies").value.trim(),
    existingConditions: document.getElementById("profConditions").value.trim()
  };

  if (form.aadhaarLast4 && form.aadhaarLast4.length !== 4) {
    showToast(t("aadhaarHint"));
    return;
  }

  isBusy = true;
  try {
    await sbUpdateProfile(patient, form);
    isEditingProfile = false;
    showToast(t("profileSaved"));
    await refreshLiveData();
  } catch (err) {
    showToast(friendlyError(err));
  } finally {
    isBusy = false;
  }
}

async function handleDeleteAccount() {
  const answer = window.prompt(t("deleteAccountPrompt"));
  if (answer === null || answer.trim().toUpperCase() !== "DELETE") return;
  try {
    await sbDeleteMyAccount();
    resetDraft();
    window.appState.user = null;
    window.appState.profile = null;
    window.appState.livePatients = null;
    showToast(t("accountDeleted"));
    renderApp();
  } catch (err) {
    showToast(friendlyError(err));
  }
}

function profileField(labelKey, value, span2 = false) {
  return `
    <div${span2 ? ' style="grid-column: span 2;"' : ""}>
      <span class="profile-item-label">${esc(t(labelKey))}</span>
      <span class="profile-item-value">${esc(value)}</span>
    </div>`;
}

function formInput(id, labelKey, value, attrs = "") {
  return `
    <div>
      <label class="form-label" for="${id}">${esc(t(labelKey))}</label>
      <input id="${id}" class="text-input" value="${esc(value)}" ${attrs} />
    </div>`;
}

function renderProfileTab(patient) {
  const lang = window.appState.lang;
  const blank = (v) => (v === "—" ? "" : v);

  if (isEditingProfile) {
    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">${esc(t("profileTitle"))}</h1>
          <p class="page-subtitle">${esc(t("profileSubtitle"))}</p>
        </div>
        <button type="button" class="btn-secondary" onclick="toggleEditProfile()">${esc(t("cancel"))}</button>
      </div>
      <form onsubmit="handleSaveProfile(event)" class="card stack">
        <div class="symptom-sliders" style="margin-bottom:0;">
          ${formInput("profName", "fullName", patient.name, 'required maxlength="200"')}
          ${formInput("profAge", "ageLabel", patient.raw.age ?? "", 'type="number" min="1" max="120"')}
          ${formInput("profAadhaar", "aadhaarLabel", patient.aadhaarLast4, 'maxlength="4" inputmode="numeric" placeholder="1234"')}
          ${formInput("profConcern", "primaryConcernLabel", patient.primaryConcern, 'maxlength="200"')}
          ${formInput("profBlood", "bloodGroupLabel", blank(patient.bloodGroup), 'maxlength="5" placeholder="O+"')}
          ${formInput("profWeight", "weightLabel", patient.raw.weightKg ?? "", 'type="number" step="0.1" min="1" max="400"')}
          ${formInput("profHeight", "heightLabel", patient.raw.heightCm ?? "", 'type="number" step="0.1" min="50" max="250"')}
          ${formInput("profBp", "bpLabel", patient.raw.bp, 'maxlength="20" placeholder="120/80"')}
          ${formInput("profPulse", "pulseLabel", patient.raw.pulse ?? "", 'type="number" min="20" max="250"')}
          ${formInput("profAllergies", "allergiesLabel", patient.allergies, 'maxlength="500"')}
          ${formInput("profConditions", "conditionsLabel", patient.existingConditions, 'maxlength="500"')}
        </div>
        <div>
          <button type="submit" class="btn-primary">
            <i data-lucide="check-circle" style="width:18px;height:18px;"></i> ${esc(t("saveProfile"))}
          </button>
        </div>
      </form>`;
  }

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${esc(t("profileTitle"))}</h1>
        <p class="page-subtitle">${esc(t("profileSubtitle"))}</p>
      </div>
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="badge badge-teal">${esc(patient.patientCode)}</span>
        <button type="button" class="btn-secondary" onclick="toggleEditProfile()">
          <i data-lucide="pencil" style="width:14px;height:14px;"></i> ${esc(t("editProfile"))}
        </button>
      </div>
    </div>

    <div class="stack">
      <div class="card">
        <h2 class="card-title"><i data-lucide="id-card"></i> ${esc(lang === "te" ? patient.nameTe : patient.name)} (${esc(patient.age)} yrs • ${esc(patient.gender)})</h2>
        <div class="profile-strip" style="margin-bottom:0;">
          ${profileField("patientIdLabel", patient.patientCode)}
          ${profileField("aadhaarLabel", patient.aadhaarMasked)}
          ${profileField("primaryConcernLabel", patient.primaryConcern)}
          ${profileField("phoneLabel", patient.phone)}
        </div>
      </div>

      <div class="card">
        <h2 class="card-title"><i data-lucide="heart-pulse"></i> ${esc(t("opVitalsTitle"))}</h2>
        <div class="profile-strip" style="margin-bottom:0;">
          ${profileField("weightLabel", patient.weightKg)}
          ${profileField("heightLabel", patient.heightCm)}
          ${profileField("bpLabel", patient.bp)}
          ${profileField("pulseLabel", patient.pulse)}
          ${profileField("bloodGroupLabel", patient.bloodGroup)}
          ${profileField("allergiesLabel", patient.allergies)}
          ${profileField("conditionsLabel", patient.existingConditions, true)}
        </div>
      </div>

      <div>
        <button type="button" class="btn-secondary" style="color:var(--rose-600);" onclick="handleDeleteAccount()">
          <i data-lucide="trash-2" style="width:14px;height:14px;"></i> ${esc(t("deleteAccount"))}
        </button>
      </div>
    </div>
  `;
}
