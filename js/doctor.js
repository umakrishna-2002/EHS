// Doctor Web Dashboard — Patient Switcher, Link Patient by Phone/OP ID, Past Visit Switcher, Chart & Daily Logs

let doctorChartInstance = null;

async function handleLinkPatient(event) {
  event.preventDefault();
  const input = document.getElementById("linkPatientInput");
  const identifier = input ? input.value.trim() : "";
  if (!identifier) return;

  try {
    await sbLinkPatientToDoctor(identifier);
    if (input) input.value = "";
    showToast("Patient linked to your dashboard!");
    await refreshLiveData();
  } catch (err) {
    showToast(err.message || "Could not link patient.");
  }
}

function selectDoctorVisit(visitId) {
  window.appState.selectedDoctorVisitId = visitId ? String(visitId) : null;
  renderApp();
}

function renderDoctorView(container) {
  const patients = getActivePatients();
  const isLiveDoctor = !!(window.appState.user && window.appState.profile && window.appState.profile.role === "doctor");

  const linkFormHtml = isLiveDoctor
    ? `
      <form onsubmit="handleLinkPatient(event)" style="margin-bottom:14px;display:flex;flex-direction:column;gap:8px;">
        <input id="linkPatientInput" class="text-input" style="padding:8px 10px;font-size:0.84rem;" placeholder="Phone or OP ID (e.g. 7989354308)" required />
        <button type="submit" class="btn-primary" style="padding:8px 12px;font-size:0.84rem;width:100%;">
          <i data-lucide="user-plus" style="width:15px;height:15px;"></i>
          Link Patient
        </button>
      </form>
    `
    : "";

  if (patients.length === 0) {
    container.innerHTML = `
      <div class="doctor-layout">
        <aside class="card" style="padding:18px;">
          <h2 class="card-title" style="margin-bottom:12px;">
            <i data-lucide="users"></i>
            ${t("doctorPatients")}
          </h2>
          ${linkFormHtml}
          <p style="font-size:0.85rem;color:var(--text-secondary);">No patients linked yet.</p>
        </aside>
        <section class="card" style="text-align:center;padding:48px 24px;">
          <h2 style="margin-bottom:8px;">Link Your First Patient</h2>
          <p style="color:var(--text-secondary);max-width:420px;margin:0 auto;">
            Enter a patient's 10-digit phone number or OP ID (e.g. <strong>OP-2026-001</strong>) on the left to view their menopause logs, medicines, and symptom charts.
          </p>
        </section>
      </div>
    `;
    return;
  }

  const selectedId = window.appState.selectedPatientId;
  const patient = patients.find((p) => p.id === selectedId) || patients[0];

  // Determine which visit is being inspected (Active visit by default, or any Past Visit via dropdown)
  const hasPerVisitData = patient.visits.length > 0 && Array.isArray(patient.visits[0].logs);
  let activeViewVisit = null;
  if (hasPerVisitData) {
    const wantedId = window.appState.selectedDoctorVisitId;
    activeViewVisit =
      patient.visits.find((v) => String(v.id) === String(wantedId)) ||
      patient.visits.find((v) => v.status === "active") ||
      patient.visits[0];
  }

  const viewLogs = activeViewVisit ? activeViewVisit.logs : patient.logs;
  const viewMedicines = activeViewVisit ? activeViewVisit.medicines : patient.medicines;
  const viewSummary = activeViewVisit ? activeViewVisit.summaryLines : patient.doctorSummary;
  const viewVisitDate = activeViewVisit ? activeViewVisit.date : patient.lastVisitDate;

  const visitSelectorHtml =
    patient.visits.length > 1 && hasPerVisitData
      ? `
        <select
          class="text-input"
          style="width:auto;padding:6px 10px;font-size:0.84rem;"
          onchange="selectDoctorVisit(this.value)"
          aria-label="Select Visit Cycle"
        >
          ${patient.visits
            .map(
              (v) => `
              <option value="${v.id}" ${activeViewVisit && v.id === activeViewVisit.id ? "selected" : ""}>
                ${v.date} (${v.status === "active" ? "Active" : "Completed"})
              </option>
            `
            )
            .join("")}
        </select>
      `
      : "";

  const patientListHtml = patients
    .map((p) => {
      const isActive = p.id === patient.id;
      const logCountBadge = `<span class="badge badge-teal">${p.logs.length} daily logs</span>`;
      return `
        <button
          type="button"
          class="patient-select-card ${isActive ? "active" : ""}"
          onclick="selectDoctorPatient('${p.id}')"
        >
          <div class="patient-select-name">${p.name}</div>
          <div class="patient-select-meta">${p.age} yrs • ${p.primaryConcern}</div>
          ${logCountBadge}
        </button>
      `;
    })
    .join("");

  const medStripHtml = viewMedicines.length
    ? viewMedicines
        .map((m) => {
          const done = m.status === "completed";
          return `
            <div class="med-card" style="padding:14px;">
              <div class="med-header">
                <div>
                  <div class="med-name" style="font-size:0.93rem;">${m.name}</div>
                  <div class="med-purpose">${m.purpose}</div>
                </div>
                <span class="badge ${done ? "badge-emerald" : "badge-teal"}">
                  ${m.currentDay}/${m.totalDays}d
                </span>
              </div>
            </div>
          `;
        })
        .join("")
    : `<p style="font-size:0.88rem;color:var(--text-secondary);">No medicines recorded for this visit.</p>`;

  const showOriginalSet = window.appState.showOriginalRows || {};
  const logRowsHtml = viewLogs.length
    ? [...viewLogs]
        .reverse()
        .map((log, idx) => {
          const rowKey = `${patient.id}-${viewVisitDate}-${idx}`;
          const isTe = !!showOriginalSet[rowKey];
          return `
            <tr>
              <td style="white-space:nowrap;font-weight:600;">${log.day}<br/><span style="font-weight:400;color:var(--text-muted);font-size:0.8rem;">${log.date}</span></td>
              <td>
                <div style="margin-bottom:6px;">${isTe ? log.telugu : log.english}</div>
                <button type="button" class="btn-secondary" style="padding:4px 9px;font-size:0.75rem;" onclick="toggleRowLanguage('${rowKey}')">
                  ${isTe ? t("showEnglish") : t("showOriginal")}
                </button>
              </td>
              <td><span class="badge badge-rose">${formatSeverity(log.legPain)}</span></td>
              <td><span class="badge badge-amber">${formatSeverity(log.hotFlashes)}</span></td>
              <td><span class="badge badge-indigo">${formatSeverity(log.bloating)}</span></td>
              <td><span class="badge badge-rose">${formatSeverity(log.headache || 0)}</span></td>
              <td><span class="badge badge-teal">${formatPositive(log.sleep)}</span></td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="7" style="text-align:center;color:var(--text-secondary);padding:20px;">No daily check-ins recorded for this visit yet.</td></tr>`;

  container.innerHTML = `
    <div class="doctor-layout">
      <!-- Left: Patient Selector -->
      <aside class="card" style="padding:18px;">
        <h2 class="card-title" style="margin-bottom:12px;">
          <i data-lucide="users"></i>
          ${t("doctorPatients")}
        </h2>
        ${linkFormHtml}
        <div class="patient-list">
          ${patientListHtml}
        </div>
      </aside>

      <!-- Right: Clinical Workspace -->
      <section class="stack">
        <!-- Executive Clinical Brief -->
        <div class="card">
          <div class="page-header" style="margin-bottom:14px;">
            <div>
              <h1 class="page-title" style="font-size:1.35rem;">${patient.name} — ${t("doctorBriefTitle")}</h1>
              <p class="page-subtitle">Visit: ${viewVisitDate} • Follow-up: ${patient.nextVisitDate}</p>
            </div>
            <div class="log-metrics" style="align-items:center;">
              ${visitSelectorHtml}
              ${activeViewVisit && activeViewVisit.summaryLocked ? `<span class="badge badge-indigo">Locked Summary</span>` : ""}
              ${patient.topConcerns.map((c) => `<span class="badge badge-${c.type}">${c.label}</span>`).join("")}
            </div>
          </div>

          <!-- Patient Personal Info & Latest OP Vitals Snapshot -->
          <div class="profile-strip">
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
              <span class="profile-item-label">${t("weightLabel")} / ${t("bpLabel")}</span>
              <span class="profile-item-value">${patient.weightKg} • ${patient.bp}</span>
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

          <ul class="summary-bullets" style="margin-bottom:20px;">
            ${viewSummary.map((line) => `<li>${line}</li>`).join("")}
          </ul>

          <details class="med-dropdown">
            <summary>
              <span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <i data-lucide="pill" style="width:17px;height:17px;color:var(--teal-600);"></i>
                <span>${t("medicinesTitle")} (${viewMedicines.length})</span>
                <span class="badge badge-teal" style="font-size:0.74rem;">
                  ${viewMedicines.filter((m) => m.status === "active").length} ${t("courseActive")} •
                  ${viewMedicines.filter((m) => m.status === "completed").length} ${t("courseCompleted")}
                </span>
              </span>
              <i data-lucide="chevron-down" class="med-dropdown-chevron" style="width:18px;height:18px;"></i>
            </summary>
            <div class="med-dropdown-body">
              <div class="grid-3">
                ${medStripHtml}
              </div>
            </div>
          </details>
        </div>

        <!-- Symptom vs Medicine Progression Chart -->
        <div class="card">
          <h2 class="card-title" style="margin-bottom:4px;">
            <i data-lucide="activity"></i>
            ${t("chartTitle")}
          </h2>
          <p class="page-subtitle" style="margin-bottom:16px;font-size:0.88rem;">${t("chartSubtitle")}</p>
          <div class="chart-wrap">
            <canvas id="symptomChart"></canvas>
          </div>
        </div>

        <!-- Daily Patient Logs Table -->
        <div class="card">
          <h2 class="card-title">
            <i data-lucide="clipboard-list"></i>
            ${t("dailyLogInspector")}
          </h2>
          <div class="log-table-wrap">
            <table class="log-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Patient Update (Translated / Original)</th>
                  <th>Joint/Leg Pain</th>
                  <th>Hot Flashes</th>
                  <th>Bloating</th>
                  <th>Headache</th>
                  <th>Sleep</th>
                </tr>
              </thead>
              <tbody>
                ${logRowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  `;

  renderSymptomChart(viewLogs);
}

function renderSymptomChart(logs) {
  const canvas = document.getElementById("symptomChart");
  if (!canvas || typeof Chart === "undefined") return;

  if (doctorChartInstance) {
    doctorChartInstance.destroy();
  }

  const labels = logs.map((l) => `${l.day} (${l.date})`);

  doctorChartInstance = new Chart(canvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Joint / Leg Pain",
          data: logs.map((l) => l.legPain),
          borderColor: "#e11d48",
          backgroundColor: "rgba(225, 29, 72, 0.1)",
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 4
        },
        {
          label: "Hot Flashes",
          data: logs.map((l) => l.hotFlashes),
          borderColor: "#d97706",
          backgroundColor: "rgba(217, 119, 6, 0.1)",
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 4
        },
        {
          label: "Gastric / Bloating",
          data: logs.map((l) => l.bloating),
          borderColor: "#4f46e5",
          backgroundColor: "rgba(79, 70, 229, 0.1)",
          tension: 0.35,
          borderWidth: 2,
          borderDash: [5, 4],
          pointRadius: 3.5
        },
        {
          label: "Headache / Dizziness",
          data: logs.map((l) => l.headache || 0),
          borderColor: "#9333ea",
          backgroundColor: "rgba(147, 51, 234, 0.1)",
          tension: 0.35,
          borderWidth: 2,
          borderDash: [3, 3],
          pointRadius: 3.5
        },
        {
          label: "Sleep Quality",
          data: logs.map((l) => l.sleep),
          borderColor: "#0d9488",
          backgroundColor: "rgba(13, 148, 136, 0.1)",
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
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
        legend: {
          position: "top"
        },
        tooltip: {
          padding: 12,
          callbacks: {
            label: (ctx) => {
              const isPositive = ctx.dataset.label === "Sleep Quality";
              const textVal = isPositive
                ? ["Poor", "Fair", "Good", "Great"][ctx.parsed.y]
                : ["None", "Mild", "Moderate", "Severe"][ctx.parsed.y];
              return ` ${ctx.dataset.label}: ${textVal}`;
            },
            afterBody: (items) => {
              if (!items || !items.length) return "";
              const idx = items[0].dataIndex;
              const log = logs[idx];
              if (!log) return "";
              const note = (log.english || log.telugu || "").trim();
              if (!note) return "";
              // Word-wrap note at ~45 chars per line for a clean tooltip
              const words = note.split(/\s+/);
              const lines = [];
              let current = "";
              words.forEach((w) => {
                if ((current + " " + w).trim().length > 45) {
                  if (current) lines.push(current);
                  current = w;
                } else {
                  current = (current + " " + w).trim();
                }
              });
              if (current) lines.push(current);
              return ["", "Patient Note:", ...lines];
            }
          }
        }
      }
    }
  });
}

function selectDoctorPatient(patientId) {
  window.appState.selectedPatientId = patientId;
  window.appState.selectedDoctorVisitId = null;
  renderApp();
}

function toggleRowLanguage(rowKey) {
  if (!window.appState.showOriginalRows) {
    window.appState.showOriginalRows = {};
  }
  window.appState.showOriginalRows[rowKey] = !window.appState.showOriginalRows[rowKey];
  renderApp();
}
