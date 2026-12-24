// Supabase client + data layer for ArogyaTrack (lazy loading, no fabricated values)
const SUPABASE_URL = "https://tsuptvlmpaqhdbzemynl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Er_ZsfFJejuSB49aDgWJpg_SaHR4z_o";

// The patient and doctor pages keep SEPARATE sessions so one never logs the other out.
const isDoctorPortalPage = window.location.pathname.toLowerCase().endsWith("doctor.html");
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storageKey: isDoctorPortalPage ? "arogyatrack-doctor-auth" : "arogyatrack-patient-auth"
  }
});

// UI key -> database key (daily_logs.symptoms is JSONB)
const SYMPTOM_KEYS = {
  legPain: "leg_pain",
  hotFlashes: "hot_flashes",
  bloating: "bloating",
  headache: "headache",
  mood: "mood",
  sleep: "sleep",
  energy: "energy"
};

const PATIENT_COLS =
  "id, patient_code, aadhaar_last4, name, name_te, age, gender, phone, primary_concern, blood_group, height_cm, allergies, existing_conditions, preferred_lang";
const VISIT_COLS =
  "id, patient_id, visit_date, status, summary_locked, purpose, doctor_advice, reports_discussed, expected_next_visit_date, advised_followup_days, vitals, summary_en, summary_te";
const MED_COLS = "id, visit_id, name, purpose, purpose_te, start_date, total_days, timing, food_instruction";
const LOG_COLS = "id, visit_id, log_date, original_lang, original_text, english_text, symptoms";

function userError(message) {
  const e = new Error(message);
  e.userFacing = true;
  return e;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
function phoneToAuthEmail(phone) {
  const digits = String(phone).replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) {
    throw userError("Please enter a valid 10-digit phone number.");
  }
  return `arogyatrack.${digits}@gmail.com`;
}

async function sbSignUp(phone, password, fullName, consent) {
  if (!consent) throw userError("Please accept the Privacy Policy to continue.");
  if (String(password).length < 8) throw userError("Password must be at least 8 characters.");

  const cleanPhone = String(phone).replace(/\D/g, "").slice(-10);
  const authEmail = phoneToAuthEmail(cleanPhone);

  const { data, error } = await sb.auth.signUp({
    email: authEmail,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: cleanPhone,
        preferred_lang: window.appState.lang || "en",
        consent: "true"
      }
    }
  });
  if (error) throw error;
  if (!data.session) {
    throw userError("Account created, but email confirmation is still ON in Supabase (Auth > Providers > Email). Turn it OFF, then Sign In.");
  }
  return data.user;
}

async function sbSignIn(phone, password) {
  const authEmail = phoneToAuthEmail(phone);
  const { data, error } = await sb.auth.signInWithPassword({ email: authEmail, password });
  if (error) throw error;
  return data.user;
}

async function sbGetProfile(userId) {
  const { data, error } = await sb
    .from("profiles")
    .select("full_name, role, phone, preferred_lang")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function sbSignOut() {
  await sb.auth.signOut();
}

async function sbDeleteMyAccount() {
  const { error } = await sb.rpc("delete_my_account");
  if (error) throw error;
  await sb.auth.signOut();
}

// ---------------------------------------------------------------------------
// Mapping DB rows -> UI objects
// ---------------------------------------------------------------------------
function ratingOrNull(v) {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function mapMedicines(meds) {
  const today = localDate();
  return (meds || []).map((m) => {
    const elapsed = daysBetween(m.start_date, today) + 1;
    const currentDay = Math.max(1, Math.min(m.total_days, elapsed));
    return {
      id: m.id,
      visitId: m.visit_id,
      name: m.name,
      purpose: m.purpose || "",
      purposeTe: m.purpose_te || m.purpose || "",
      totalDays: m.total_days,
      currentDay,
      status: elapsed >= m.total_days ? "completed" : "active",
      timing: m.timing || [],
      food: m.food_instruction || ""
    };
  });
}

function mapLogs(logs, visitDate) {
  const sorted = [...(logs || [])].sort((a, b) => a.log_date.localeCompare(b.log_date));
  return sorted.map((l, idx) => {
    const s = l.symptoms || {};
    const dayNumber = visitDate ? Math.max(1, daysBetween(visitDate, l.log_date) + 1) : idx + 1;
    const original = l.original_text || "";
    const english = l.english_text || (l.original_lang === "en" ? original : "");
    const row = {
      id: l.id,
      visitId: l.visit_id,
      date: l.log_date,
      dayNumber,
      day: `Day ${dayNumber}`,
      originalLang: l.original_lang,
      telugu: original, // the patient's exact words (any language)
      english,
      needsTranslation: !!original && !english
    };
    Object.keys(SYMPTOM_KEYS).forEach((uiKey) => {
      row[uiKey] = ratingOrNull(s[SYMPTOM_KEYS[uiKey]]); // null = patient did not rate it
    });
    return row;
  });
}

function buildPatient(pat, visits) {
  const uiVisits = (visits || []).map((v) => ({
    id: v.id,
    date: v.visit_date,
    status: v.status,
    summaryLocked: !!v.summary_locked,
    purpose: v.purpose,
    advice: v.doctor_advice || "—",
    reportsDiscussed: v.reports_discussed || "None",
    expectedNextVisit: v.expected_next_visit_date || null,
    advisedDays: v.advised_followup_days || null,
    vitals: v.vitals || {},
    summaryEn: v.summary_en || "",
    summaryTe: v.summary_te || "",
    loaded: false,
    loading: false,
    medicines: [],
    logs: []
  }));

  const patient = {
    id: String(pat.id),
    dbId: pat.id,
    patientCode: pat.patient_code || `OP-${pat.id}`,
    aadhaarLast4: pat.aadhaar_last4 || "",
    phone: pat.phone || "—",
    name: pat.name,
    nameTe: pat.name_te || pat.name,
    gender: pat.gender || "Female",
    primaryConcern: pat.primary_concern || "Menopause Follow-up",
    bloodGroup: pat.blood_group || "—",
    allergies: pat.allergies || "None",
    existingConditions: pat.existing_conditions || "None",
    raw: { age: pat.age, heightCm: pat.height_cm },
    visits: uiVisits
  };
  applyActiveVisit(patient);
  return patient;
}

// Copy the active visit's data onto the patient so views can read patient.logs / patient.medicines
function applyActiveVisit(patient) {
  const active = patient.visits.find((v) => v.status === "active") || patient.visits[0] || null;
  const vitals = (active && active.vitals) || {};

  patient.activeVisit = active;
  patient.activeVisitId = active ? active.id : null;
  patient.logs = active ? active.logs : [];
  patient.medicines = active ? active.medicines : [];

  patient.raw.weightKg = vitals.weight_kg ?? null;
  patient.raw.bp = vitals.bp || "";
  patient.raw.pulse = vitals.pulse ?? null;

  patient.age = patient.raw.age || "—";
  patient.aadhaarMasked = patient.aadhaarLast4 ? `XXXX-XXXX-${patient.aadhaarLast4}` : "Not Added";
  patient.heightCm = patient.raw.heightCm ? `${patient.raw.heightCm} cm` : "—";
  patient.weightKg = patient.raw.weightKg ? `${patient.raw.weightKg} kg` : "—";
  patient.bp = patient.raw.bp || "—";
  patient.pulse = patient.raw.pulse ? `${patient.raw.pulse} bpm` : "—";
  patient.lastVisitDate = active ? active.date : "—";
  patient.nextVisitDate = (active && active.expectedNextVisit) || null;
  patient.daysUntilNextVisit = (active && active.advisedDays) || null;
}

// ---------------------------------------------------------------------------
// Loading (lazy: list first, details only for the visit being looked at)
// ---------------------------------------------------------------------------
async function sbLoadPatientsLite() {
  const { data: patients, error: pErr } = await sb
    .from("patients")
    .select(PATIENT_COLS)
    .order("id", { ascending: true });
  if (pErr) throw pErr;
  if (!patients || patients.length === 0) return [];

  const ids = patients.map((p) => p.id);
  const { data: visits, error: vErr } = await sb
    .from("visits")
    .select(VISIT_COLS)
    .in("patient_id", ids)
    .order("visit_date", { ascending: false })
    .order("id", { ascending: false });
  if (vErr) throw vErr;

  const byPatient = new Map();
  (visits || []).forEach((v) => {
    if (!byPatient.has(v.patient_id)) byPatient.set(v.patient_id, []);
    byPatient.get(v.patient_id).push(v);
  });

  return patients.map((p) => buildPatient(p, byPatient.get(p.id) || []));
}

async function sbLoadVisitDetail(patient, visit) {
  if (!visit) return;
  visit.loading = true;
  try {
    const [medsRes, logsRes] = await Promise.all([
      sb.from("medicines").select(MED_COLS).eq("visit_id", visit.id).order("id", { ascending: true }),
      sb
        .from("daily_logs")
        .select(LOG_COLS)
        .eq("visit_id", visit.id)
        .order("log_date", { ascending: false })
        .limit(400)
    ]);
    if (medsRes.error) throw medsRes.error;
    if (logsRes.error) throw logsRes.error;

    visit.medicines = mapMedicines(medsRes.data);
    visit.logs = mapLogs((logsRes.data || []).reverse(), visit.date);
    visit.loaded = true;
  } finally {
    visit.loading = false;
  }
  applyActiveVisit(patient);
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------
async function sbSaveDailyLog(patient, noteText, symptoms) {
  const note = String(noteText || "").trim();
  const lang = note ? (hasTelugu(note) ? "te" : "en") : window.appState.lang || "en";

  const symptomJson = {};
  Object.keys(SYMPTOM_KEYS).forEach((uiKey) => {
    const v = symptoms[uiKey];
    symptomJson[SYMPTOM_KEYS[uiKey]] = v === null || v === undefined ? null : Number(v);
  });

  const payload = {
    patient_id: patient.dbId,
    visit_id: patient.activeVisitId,
    log_date: localDate(),
    original_lang: lang,
    original_text: note || null,
    english_text: lang === "en" && note ? note : null, // Telugu stays untranslated until AI translation is enabled
    symptoms: symptomJson,
    updated_at: new Date().toISOString()
  };

  const { error } = await sb.from("daily_logs").upsert(payload, { onConflict: "patient_id,log_date" });
  if (error) throw error;
}

async function sbUpdateProfile(patient, form) {
  const { error: patErr } = await sb
    .from("patients")
    .update({
      name: form.name,
      age: form.age ? Number(form.age) : null,
      aadhaar_last4: form.aadhaarLast4 || null,
      primary_concern: form.primaryConcern || "Menopause Follow-up",
      blood_group: form.bloodGroup || null,
      height_cm: form.heightCm ? Number(form.heightCm) : null,
      allergies: form.allergies || "None",
      existing_conditions: form.existingConditions || "None",
      updated_at: new Date().toISOString()
    })
    .eq("id", patient.dbId);
  if (patErr) throw patErr;

  if (patient.activeVisitId) {
    const vitals = { ...((patient.activeVisit && patient.activeVisit.vitals) || {}) };
    form.weightKg ? (vitals.weight_kg = Number(form.weightKg)) : delete vitals.weight_kg;
    form.bp ? (vitals.bp = form.bp) : delete vitals.bp;
    form.pulse ? (vitals.pulse = Number(form.pulse)) : delete vitals.pulse;
    const { error: visErr } = await sb.from("visits").update({ vitals }).eq("id", patient.activeVisitId);
    if (visErr) throw visErr;
  }
}

async function sbAddVisit(patient, f) {
  const vitals = {};
  if (f.weightKg) vitals.weight_kg = Number(f.weightKg);
  if (f.bp) vitals.bp = f.bp;
  if (f.pulse) vitals.pulse = Number(f.pulse);

  const { error } = await sb.from("visits").insert({
    patient_id: patient.dbId,
    visit_date: f.visitDate || localDate(),
    purpose: f.purpose,
    doctor_advice: f.advice || null,
    reports_discussed: f.reportsDiscussed || null,
    advised_followup_days: f.advisedDays ? Number(f.advisedDays) : null,
    vitals,
    created_by: window.appState.user ? window.appState.user.id : null
  });
  if (error) throw error;
}

async function sbAddMedicine(patient, med) {
  if (!patient.activeVisitId) throw userError("Please add a doctor visit first, then add medicines.");
  const { error } = await sb.from("medicines").insert({
    patient_id: patient.dbId,
    visit_id: patient.activeVisitId,
    name: med.name,
    purpose: med.purpose || null,
    total_days: Number(med.totalDays),
    timing: med.timing,
    food_instruction: med.food || null
  });
  if (error) throw error;
}

async function sbDeleteMedicine(medId) {
  const { error } = await sb.from("medicines").delete().eq("id", medId);
  if (error) throw error;
}

async function sbLinkPatientToDoctor(identifier) {
  const { data, error } = await sb.rpc("link_patient_by_phone_or_code", { p_identifier: identifier });
  if (error) throw error;
  return data;
}

async function sbLogPatientView(patientDbId) {
  try {
    await sb.rpc("log_patient_view", { p_patient_id: patientDbId });
  } catch (e) {
    /* access logging is best-effort */
  }
}
