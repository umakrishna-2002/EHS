// Supabase Client & Live Database Helpers for ArogyaTrack
const SUPABASE_URL = "https://tsuptvlmpaqhdbzemynl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Er_ZsfFJejuSB49aDgWJpg_SaHR4z_o";

const isDoctorPortalPage = window.location.pathname.toLowerCase().endsWith("doctor.html");
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storageKey: isDoctorPortalPage ? "arogyatrack-doctor-auth" : "arogyatrack-patient-auth"
  }
});

function phoneToAuthEmail(phone) {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length < 10) {
    throw new Error("Please enter a valid 10-digit phone number.");
  }
  return `arogyatrack.${digits}@gmail.com`;
}

async function sbSignUp(phone, password, fullName) {
  const cleanPhone = String(phone).trim();
  const authEmail = phoneToAuthEmail(cleanPhone);

  const { data, error } = await sb.auth.signUp({
    email: authEmail,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: cleanPhone,
        preferred_lang: window.appState.lang || "en"
      }
    }
  });
  if (error) throw error;
  if (!data.session) {
    throw new Error("Account created, but 'Confirm email' is still ON in Supabase Auth > Providers > Email. Turn it OFF and click Sign In.");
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
  if (error) return null;
  return data;
}

async function sbSignOut() {
  await sb.auth.signOut();
}

function mapMedicinesForUi(meds) {
  const today = new Date();
  return meds.map((m) => {
    const start = new Date(m.start_date + "T00:00:00");
    const diffDays = Math.max(1, Math.floor((today - start) / (1000 * 60 * 60 * 24)) + 1);
    const currentDay = Math.min(m.total_days, diffDays);
    return {
      id: m.id,
      visitId: m.visit_id,
      name: m.name,
      purpose: m.purpose || "",
      purposeTe: m.purpose_te || m.purpose || "",
      totalDays: m.total_days,
      currentDay,
      status: currentDay >= m.total_days ? "completed" : "active",
      timing: m.timing || [],
      food: m.food_instruction || ""
    };
  });
}

function mapLogsForUi(logs) {
  const sortedLogs = [...logs].sort((a, b) => a.log_date.localeCompare(b.log_date));
  return sortedLogs.map((l, idx) => {
    const s = l.symptoms || {};
    return {
      id: l.id,
      visitId: l.visit_id,
      day: `Day ${idx + 1}`,
      date: l.log_date,
      legPain: Number(s.leg_pain ?? 0),
      hotFlashes: Number(s.hot_flashes ?? 0),
      bloating: Number(s.bloating ?? 0),
      headache: Number(s.headache ?? 0),
      mood: Number(s.mood ?? 0),
      sleep: Number(s.sleep ?? 2),
      energy: Number(s.energy ?? 2),
      english: l.english_text || l.original_text || "",
      telugu: l.original_text || l.english_text || ""
    };
  });
}

// Convert DB rows into the UI shape used by patient.js & doctor.js (with full per-visit history)
function mapDbPatientToUi(pat, visits, medicines, logs) {
  const activeVisit = visits.find((v) => v.status === "active") || visits[0] || null;
  const uiVisits = visits.map((v) => {
    const vMeds = mapMedicinesForUi(medicines.filter((m) => m.visit_id === v.id));
    const vLogs = mapLogsForUi(
      logs.filter((l) => l.visit_id === v.id || (activeVisit && v.id === activeVisit.id && l.visit_id === null))
    );
    const summaryLines = v.summary_en
      ? v.summary_en.split("\n").filter(Boolean)
      : vLogs.length === 0
        ? ["No daily check-ins recorded yet for this visit."]
        : [`${vLogs.length} daily check-in(s) logged in the database for this visit.`];

    return {
      id: v.id,
      date: v.visit_date,
      status: v.status,
      summaryLocked: !!v.summary_locked,
      purpose: v.purpose,
      advice: v.doctor_advice || "—",
      reportsDiscussed: v.reports_discussed || "None",
      expectedNextVisit: v.expected_next_visit_date || "Flexible",
      advisedDays: v.advised_followup_days || "—",
      vitals: v.vitals || {},
      summaryLines,
      summaryEn: v.summary_en || `You have logged ${vLogs.length} daily check-in(s) for this visit.`,
      summaryTe: v.summary_te || `ఈ సందర్శనలో ఇప్పటివరకు ${vLogs.length} రోజువారీ నమోదులు సేవ్ అయ్యాయి.`,
      medicines: vMeds,
      logs: vLogs
    };
  });

  const activeUiVisit = uiVisits.find((v) => v.status === "active") || uiVisits[0] || null;
  const vitals = (activeUiVisit && activeUiVisit.vitals) || {};
  const activeLogs = activeUiVisit ? activeUiVisit.logs : mapLogsForUi(logs);
  const activeMeds = activeUiVisit ? activeUiVisit.medicines : mapMedicinesForUi(medicines);

  return {
    id: String(pat.id),
    dbId: pat.id,
    activeVisitId: activeUiVisit ? activeUiVisit.id : null,
    patientCode: pat.patient_code || `OP-${pat.id}`,
    aadhaarMasked: pat.aadhaar_last4 ? `XXXX-XXXX-${pat.aadhaar_last4}` : "Not Added",
    phone: pat.phone || "—",
    name: pat.name,
    nameTe: pat.name_te || pat.name,
    age: pat.age || "—",
    gender: pat.gender || "Female",
    primaryConcern: pat.primary_concern || "Menopause Follow-up",
    bloodGroup: pat.blood_group || "—",
    heightCm: pat.height_cm ? `${pat.height_cm} cm` : "—",
    weightKg: vitals.weight_kg ? `${vitals.weight_kg} kg` : "—",
    bp: vitals.bp || "—",
    pulse: vitals.pulse ? `${vitals.pulse} bpm` : "—",
    allergies: pat.allergies || "None",
    existingConditions: pat.existing_conditions || "None",
    lastVisitDate: activeUiVisit ? activeUiVisit.date : "—",
    nextVisitDate: (activeUiVisit && activeUiVisit.expectedNextVisit) || "Flexible",
    daysUntilNextVisit: (activeUiVisit && activeUiVisit.advisedDays) || "—",
    topConcerns: [
      { label: `${activeLogs.length} logged days`, type: "teal" },
      { label: `${activeMeds.length} medicines`, type: "indigo" }
    ],
    doctorSummary: activeUiVisit ? activeUiVisit.summaryLines : ["No visits recorded yet."],
    patientBriefEn: activeUiVisit ? activeUiVisit.summaryEn : "No check-ins yet.",
    patientBriefTe: activeUiVisit ? activeUiVisit.summaryTe : "ఇంకా నమోదులు లేవు.",
    medicines: activeMeds,
    visits: uiVisits,
    logs: activeLogs
  };
}

async function sbLoadLivePatients() {
  const { data: patients, error: pErr } = await sb
    .from("patients")
    .select("*")
    .order("id", { ascending: true });
  if (pErr) throw pErr;
  if (!patients || patients.length === 0) return [];

  const patientIds = patients.map((p) => p.id);

  const [visitsRes, medsRes, logsRes] = await Promise.all([
    sb.from("visits").select("*").in("patient_id", patientIds).order("visit_date", { ascending: false }).order("id", { ascending: false }),
    sb.from("medicines").select("*").in("patient_id", patientIds).order("id", { ascending: true }),
    sb.from("daily_logs").select("*").in("patient_id", patientIds).order("log_date", { ascending: true })
  ]);

  if (visitsRes.error) throw visitsRes.error;
  if (medsRes.error) throw medsRes.error;
  if (logsRes.error) throw logsRes.error;

  return patients.map((pat) => {
    const pVisits = (visitsRes.data || []).filter((v) => v.patient_id === pat.id);
    const pMeds = (medsRes.data || []).filter((m) => m.patient_id === pat.id);
    const pLogs = (logsRes.data || []).filter((l) => l.patient_id === pat.id);
    return mapDbPatientToUi(pat, pVisits, pMeds, pLogs);
  });
}

async function sbSaveDailyLog(patient, noteText, symptoms) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const lang = window.appState.lang || "en";
  const payload = {
    patient_id: patient.dbId,
    visit_id: patient.activeVisitId,
    log_date: todayStr,
    original_lang: lang,
    original_text: noteText || "Daily check-in recorded.",
    english_text: noteText || "Daily check-in recorded.",
    symptoms: {
      leg_pain: symptoms.legPain,
      hot_flashes: symptoms.hotFlashes,
      bloating: symptoms.bloating,
      headache: symptoms.headache,
      mood: symptoms.mood,
      sleep: symptoms.sleep,
      energy: symptoms.energy
    },
    updated_at: new Date().toISOString()
  };

  const { error } = await sb
    .from("daily_logs")
    .upsert(payload, { onConflict: "patient_id,log_date" });
  if (error) throw error;
}

async function sbUpdateProfile(patient, form) {
  const { error: patErr } = await sb
    .from("patients")
    .update({
      name: form.name,
      age: form.age ? Number(form.age) : null,
      aadhaar_last4: form.aadhaarLast4 || null,
      phone: form.phone || null,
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
    const vitals = {};
    if (form.weightKg) vitals.weight_kg = Number(form.weightKg);
    if (form.bp) vitals.bp = form.bp;
    if (form.pulse) vitals.pulse = Number(form.pulse);
    const { error: visErr } = await sb
      .from("visits")
      .update({ vitals })
      .eq("id", patient.activeVisitId);
    if (visErr) throw visErr;
  }
}

async function sbAddVisit(patient, visitForm) {
  const vitals = {};
  if (visitForm.weightKg) vitals.weight_kg = Number(visitForm.weightKg);
  if (visitForm.bp) vitals.bp = visitForm.bp;
  if (visitForm.pulse) vitals.pulse = Number(visitForm.pulse);

  const { error } = await sb.from("visits").insert({
    patient_id: patient.dbId,
    visit_date: visitForm.visitDate || new Date().toISOString().slice(0, 10),
    status: "active",
    purpose: visitForm.purpose,
    doctor_advice: visitForm.advice || null,
    reports_discussed: visitForm.reportsDiscussed || null,
    advised_followup_days: visitForm.advisedDays ? Number(visitForm.advisedDays) : null,
    vitals,
    created_by: window.appState.user ? window.appState.user.id : null
  });
  if (error) throw error;
}

async function sbAddMedicine(patient, med) {
  if (!patient.activeVisitId) {
    throw new Error("Create a visit first before adding medicines.");
  }
  const { error } = await sb.from("medicines").insert({
    patient_id: patient.dbId,
    visit_id: patient.activeVisitId,
    name: med.name,
    purpose: med.purpose,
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
  const { data, error } = await sb.rpc("link_patient_by_phone_or_code", {
    p_identifier: identifier
  });
  if (error) throw error;
  return data;
}
