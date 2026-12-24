// Doctor Web Dashboard — patient list, link patient, visit switcher, summary, chart (with real gaps), daily log table.
// All patient-controlled text is escaped with esc() before reaching innerHTML (stored-XSS protection).

let doctorChartInstance = null;
let doctorBusy = false;

async function handleLinkPatient(event) {
  event.preventDefault();
  if (doctorBusy) return;
  const input = document.getElementById("linkPatientInput");
  const identifier = input ? input.value.trim() : "";
  if (!identifier) return;

  doctorBusy = true;
  try {
    const patientId = await sbLinkPatientToDoctor(identifier);
    if (input) input.value = "";
    showToast("Patient linked to your dashboard.");
    window.appState.selectedPatientId = String(patientId);
    window.appState.selectedDoctorVisitId = null;
    await refreshLiveData();
  } catch (err) {
    showToast(friendlyError(err));
  } finally {
    doctorBusy = false;
  }
}

function selectDoctorVisit(visitId) {
  window.appState.selectedDoctorVisitId = visitId ? String(visitId) : null;
  if (typeof syncDoctorUrl === "function") {
    syncDoctorUrl(window.appState.selectedPatientId, window.appState.selectedDoctorVisitId);
  }
  renderApp();
}

function handlePatientCardClick(event, patientId) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return true; // let browser open in a new tab/window
  }
  event.preventDefault();
  selectDoctorPatient(patientId);
  return false;
}

function selectDoctorPatient(patientId) {
  window.appState.selectedPatientId = String(patientId);
  window.appState.selectedDoctorVisitId = null;
  if (typeof syncDoctorUrl === "function") {
    syncDoctorUrl(window.appState.selectedPatientId, null);
  }
  const p = getActivePatients().find((x) => x.id === String(patientId));
  if (p) sbLogPatientView(p.dbId);
  renderApp();
}

function toggleRowLanguage(rowKey) {
  const rows = window.appState.showOriginalRows;
  rows[rowKey] = !rows[rowKey];
  renderApp();
}

function doctorMessageCard(title, body) {
  return `
    <section class="card" style="text-align:center;padding:48px 24px;">
      <h2 style="margin-bottom:8px;">${esc(title)}</h2>
      <p style="color:var(--text-secondary);max-width:420px;margin:0 auto;">${esc(body)}</p>
    </section>`;
}

function patientSidebar(patients, selected, linkFormHtml) {
  const list = patients
    .map(
      (p) => `
      <a class="patient-select-card ${p.id === selected.id ? "active" : ""}" href="doctor.html?patient=${encodeURIComponent(p.id)}" onclick="return handlePatientCardClick(event, '${esc(p.id)}')">
        <div class="patient-select-name">${esc(p.name)}</div>
        <div class="patient-select-meta">${esc(p.age)} yrs • ${esc(p.primaryConcern)}</div>
        <span class="badge badge-teal">Last visit: ${esc(p.lastVisitDate)}</span>
      </a>`
    )
    .join("");

  return `
    <aside class="card" style="padding:18px;">
      <h2 class="card-title" style="margin-bottom:12px;"><i data-lucide="users"></i> ${esc(t("doctorPatients"))}</h2>
      ${linkFormHtml}
      <div class="patient-list">${list}</div>
    </aside>`;
}

function renderDoctorView(container) {
  const patients = getActivePatients();

  const linkFormHtml = `
    <form onsubmit="handleLinkPatient(event)" style="margin-bottom:14px;display:flex;flex-direction:column;gap:8px;">
      <input id="linkPatientInput" class="text-input" style="padding:8px 10px;font-size:0.84rem;" maxlength="40"
        placeholder="Phone or OP ID (e.g. OP-2026-01001)" required />
      <button type="submit" class="btn-primary" style="padding:8px 12px;font-size:0.84rem;width:100%;">
        <i data-lucide="user-plus" style="width:15px;height:15px;"></i> Link Patient
      </button>
    </form>`;

  if (patients.length === 0) {
    container.innerHTML = `
      <div class="doctor-layout">
        <aside class="card" style="padding:18px;">
          <h2 class="card-title" style="margin-bottom:12px;"><i data-lucide="users"></i> ${esc(t("doctorPatients"))}</h2>
          ${linkFormHtml}
          <p style="font-size:0.85rem;color:var(--text-secondary);">No patients linked yet.</p>
        </aside>
        ${doctorMessageCard("Link your first patient", "Enter a patient's phone number or OP ID on the left to view their symptom ratings, medicines and visits.")}
      </div>`;
    return;
  }

  const patient = patients.find((p) => p.id === window.appState.selectedPatientId) || patients[0];
  window.appState.selectedPatientId = patient.id;

  const visit =
    patient.visits.find((v) => String(v.id) === String(window.appState.selectedDoctorVisitId)) ||
    patient.activeVisit ||
    patient.visits[0] ||
    null;

  const sidebar = patientSidebar(patients, patient, linkFormHtml);

  if (!visit) {
    container.innerHTML = `<div class="doctor-layout">${sidebar}${doctorMessageCard(patient.name, "No visits recorded for this patient yet.")}</div>`;
    return;
  }

  // Load this visit's medicines + logs on demand (never everything at once).
  if (!visit.loaded) {
    if (!visit.loading) {
      sbLoadVisitDetail(patient, visit)
        .then(() => renderApp())
        .catch((err) => showToast(friendlyError(err)));
    }
    container.innerHTML = `<div class="doctor-layout">${sidebar}${doctorMessageCard(patient.name, t("loading"))}</div>`;
    return;
  }

  const logs = visit.logs;
  const meds = visit.medicines;
  const summaryLines = visit.summaryEn ? visit.summaryEn.split("\n").filter(Boolean) : buildFactualSummary(logs);

  const visitSelector =
    patient.visits.length > 1
      ? `<select class="text-input" style="width:auto;padding:6px 10px;font-size:0.84rem;" onchange="selectDoctorVisit(this.value)" aria-label="Select visit">
          ${patient.visits
            .map(
              (v) =>
                `<option value="${esc(v.id)}" ${v.id === visit.id ? "selected" : ""}>${esc(v.date)} (${v.status === "active" ? "Active" : "Completed"})</option>`
            )
            .join("")}
        </select>`
      : "";

  const vitals = visit.vitals || {};
  const weight = vitals.weight_kg ? `${vitals.weight_kg} kg` : "—";
  const bp = vitals.bp || "—";

  const medStripHtml = meds.length
    ? meds
        .map(
          (m) => `
          <div class="med-card" style="padding:14px;">
            <div class="med-header">
              <div>
                <div class="med-name" style="font-size:0.93rem;">${esc(m.name)}</div>
                <div class="med-purpose">${esc(m.purpose)}</div>
              </div>
              <span class="badge ${m.status === "completed" ? "badge-emerald" : "badge-teal"}">${esc(m.currentDay)}/${esc(m.totalDays)}d</span>
            </div>
          </div>`
        )
        .join("")
    : `<p style="font-size:0.88rem;color:var(--text-secondary);">No medicines recorded for this visit.</p>`;

  const rowsOriginal = window.appState.showOriginalRows;
  const ratingCell = (log, key, cls, positive) =>
    `<td><span class="badge ${cls}">${esc(positive ? formatPositive(log[key]) : formatSeverity(log[key]))}</span></td>`;

  const logRowsHtml = logs.length
    ? [...logs]
        .reverse()
        .map((log) => {
          const rowKey = `${visit.id}-${log.id}`;
          const showOriginal = !!rowsOriginal[rowKey];
          const canToggle = !!(log.english && log.telugu && log.english !== log.telugu);
          const text = showOriginal ? log.telugu : log.english || log.telugu;
          return `
          <tr>
            <td style="white-space:nowrap;font-weight:600;">${esc(log.day)}<br/><span style="font-weight:400;color:var(--text-muted);font-size:0.8rem;">${esc(log.date)}</span></td>
            <td>
              <div style="margin-bottom:6px;">${text ? esc(text) : `<em style="color:var(--text-muted);">No note</em>`}</div>
              ${log.needsTranslation ? `<span class="badge badge-amber" style="font-size:0.72rem;">${esc(t("notTranslated"))}</span>` : ""}
              ${canToggle ? `<button type="button" class="btn-secondary" style="padding:4px 9px;font-size:0.75rem;" onclick="toggleRowLanguage('${esc(rowKey)}')">${esc(showOriginal ? t("showEnglish") : t("showOriginal"))}</button>` : ""}
            </td>
            ${ratingCell(log, "legPain", "badge-rose", false)}
            ${ratingCell(log, "hotFlashes", "badge-amber", false)}
            ${ratingCell(log, "bloating", "badge-indigo", false)}
            ${ratingCell(log, "headache", "badge-rose", false)}
            ${ratingCell(log, "mood", "badge-amber", false)}
            ${ratingCell(log, "sleep", "badge-teal", true)}
            ${ratingCell(log, "energy", "badge-teal", true)}
          </tr>`;
        })
        .join("")
    : `<tr><td colspan="9" style="text-align:center;color:var(--text-secondary);padding:20px;">No daily check-ins recorded for this visit yet.</td></tr>`;

  container.innerHTML = `
    <div class="doctor-layout">
      ${sidebar}
      <section class="stack">
        <div class="card">
          <div class="page-header" style="margin-bottom:14px;">
            <div>
              <h1 class="page-title" style="font-size:1.35rem;">${esc(patient.name)} — ${esc(t("doctorBriefTitle"))}</h1>
              <p class="page-subtitle">Visit: ${esc(visit.date)} • Purpose: ${esc(visit.purpose)}</p>
            </div>
            <div class="log-metrics" style="align-items:center;">
              ${visitSelector}
              ${visit.summaryLocked ? `<span class="badge badge-indigo">Locked summary</span>` : ""}
              <span class="badge badge-teal">${logs.length} logged days</span>
              <span class="badge badge-indigo">${meds.length} medicines</span>
            </div>
          </div>

          <div class="profile-strip">
            ${profileStripItem("patientIdLabel", patient.patientCode)}
            ${profileStripItem("aadhaarLabel", patient.aadhaarMasked)}
            ${profileStripItem("primaryConcernLabel", patient.primaryConcern)}
            ${profileStripItem("weightLabel", `${weight} • BP ${bp}`)}
            ${profileStripItem("bloodGroupLabel", patient.bloodGroup)}
            ${profileStripItem("allergiesLabel", patient.allergies)}
            <div style="grid-column: span 2;">
              <span class="profile-item-label">${esc(t("conditionsLabel"))}</span>
              <span class="profile-item-value">${esc(patient.existingConditions)}</span>
            </div>
          </div>

          <ul class="summary-bullets" style="margin-bottom:20px;">
            ${summaryLines.map((line) => `<li>${esc(line)}</li>`).join("")}
          </ul>

          <details class="med-dropdown">
            <summary>
              <span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <i data-lucide="pill" style="width:17px;height:17px;color:var(--teal-600);"></i>
                <span>${esc(t("medicinesTitle"))} (${meds.length})</span>
                <span class="badge badge-teal" style="font-size:0.74rem;">
                  ${meds.filter((m) => m.status === "active").length} ${esc(t("courseActive"))} •
                  ${meds.filter((m) => m.status === "completed").length} ${esc(t("courseCompleted"))}
                </span>
              </span>
              <i data-lucide="chevron-down" class="med-dropdown-chevron" style="width:18px;height:18px;"></i>
            </summary>
            <div class="med-dropdown-body"><div class="grid-3">${medStripHtml}</div></div>
          </details>
        </div>

        <div class="card">
          <h2 class="card-title" style="margin-bottom:4px;"><i data-lucide="activity"></i> ${esc(t("chartTitle"))}</h2>
          <p class="page-subtitle" style="margin-bottom:16px;font-size:0.88rem;">${esc(t("chartSubtitle"))}</p>
          ${logs.length ? `<div class="chart-wrap"><canvas id="symptomChart"></canvas></div>` : `<p style="color:var(--text-secondary);">No check-ins to plot yet.</p>`}
        </div>

        <div class="card">
          <h2 class="card-title"><i data-lucide="clipboard-list"></i> ${esc(t("dailyLogInspector"))}</h2>
          <div class="log-table-wrap">
            <table class="log-table">
              <thead>
                <tr>
                  <th>Day</th><th>Patient update</th>
                  <th>Joint/Leg</th><th>Hot flashes</th><th>Bloating</th><th>Headache</th><th>Mood</th><th>Sleep</th><th>Energy</th>
                </tr>
              </thead>
              <tbody>${logRowsHtml}</tbody>
            </table>
          </div>
        </div>
      </section>
    </div>`;

  if (logs.length) renderSymptomChart(logs);
}

function profileStripItem(labelKey, value) {
  return `<div><span class="profile-item-label">${esc(t(labelKey))}</span><span class="profile-item-value">${esc(value)}</span></div>`;
}

// One point per CALENDAR day between the first and last check-in; days with no check-in are real gaps.
function buildDailySeries(logs) {
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const first = logs[0].date;
  const span = daysBetween(first, logs[logs.length - 1].date);
  const dates = [];
  for (let i = 0; i <= span; i++) dates.push(addDays(first, i));

  const series = { labels: dates.map(shortDate), dates, logs: dates.map((d) => byDate.get(d) || null) };
  ["legPain", "hotFlashes", "bloating", "headache", "mood", "sleep", "energy"].forEach((k) => {
    series[k] = series.logs.map((l) => (l ? l[k] : null));
  });
  return series;
}

function wrapText(text, width) {
  const lines = [];
  let current = "";
  String(text)
    .split(/\s+/)
    .forEach((w) => {
      if ((current + " " + w).trim().length > width) {
        if (current) lines.push(current);
        current = w;
      } else {
        current = (current + " " + w).trim();
      }
    });
  if (current) lines.push(current);
  return lines;
}

function renderSymptomChart(logs) {
  const canvas = document.getElementById("symptomChart");
  if (!canvas || typeof Chart === "undefined") return;
  if (doctorChartInstance) doctorChartInstance.destroy();

  const s = buildDailySeries(logs);
  const line = (label, key, color, extra = {}) => ({
    label,
    data: s[key],
    borderColor: color,
    backgroundColor: color,
    tension: 0.3,
    borderWidth: 2.5,
    pointRadius: 4,
    spanGaps: false, // a missed day stays a visible gap
    ...extra
  });

  const POSITIVE = new Set(["Sleep Quality", "Energy Level"]);

  doctorChartInstance = new Chart(canvas, {
    type: "line",
    data: {
      labels: s.labels,
      datasets: [
        line("Joint / Leg Pain", "legPain", "#e11d48"),
        line("Hot Flashes", "hotFlashes", "#d97706"),
        line("Gastric / Bloating", "bloating", "#4f46e5", { borderDash: [5, 4], borderWidth: 2, pointRadius: 3.5 }),
        line("Headache / Dizziness", "headache", "#9333ea", { borderDash: [3, 3], borderWidth: 2, pointRadius: 3.5 }),
        line("Mood / Irritability", "mood", "#ea580c", { hidden: true }),
        line("Sleep Quality", "sleep", "#0d9488"),
        line("Energy Level", "energy", "#0891b2", { hidden: true })
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      scales: {
        y: {
          min: 0,
          max: 3,
          ticks: {
            stepSize: 1,
            callback: (v) => ["None / Poor", "Mild / Fair", "Moderate / Good", "Severe / Great"][v] || v
          }
        }
      },
      plugins: {
        legend: { position: "top" },
        tooltip: {
          padding: 12,
          filter: (item) => item.parsed.y !== null,
          callbacks: {
            title: (items) => (items.length ? `${s.dates[items[0].dataIndex]}` : ""),
            label: (ctx) => {
              const word = POSITIVE.has(ctx.dataset.label)
                ? ["Poor", "Fair", "Good", "Great"][ctx.parsed.y]
                : ["None", "Mild", "Moderate", "Severe"][ctx.parsed.y];
              return ` ${ctx.dataset.label}: ${word}`;
            },
            afterBody: (items) => {
              const log = items && items.length ? s.logs[items[0].dataIndex] : null;
              if (!log) return ["", "No check-in this day"];
              const note = (log.english || log.telugu || "").trim();
              return note ? ["", "Patient note:", ...wrapText(note, 45)] : [];
            }
          }
        }
      }
    }
  });
}
