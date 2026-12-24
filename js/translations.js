// Bilingual UI dictionary: English (en) & Telugu (te) — Tailored for Menopause Follow-Up
const TRANSLATIONS = {
  en: {
    appName: "ArogyaTrack",
    appTagline: "Menopause Care & Daily Progress",
    rolePatient: "Patient View",
    roleDoctor: "Doctor View",

    // Patient Tabs
    tabCheckIn: "Daily Check-in",
    tabMedicines: "Medicines",
    tabVisits: "Visits",
    tabBrief: "Progress Brief",
    tabReports: "Lab Reports",
    tabProfile: "My Profile",

    // Daily Check-in
    checkInTitle: "How are you feeling today?",
    checkInSubtitle: "Tap the mic to speak in Telugu or English, or select how each symptom feels today.",
    voiceHeading: "Tap to speak in Telugu or English",
    voiceSub: "Example: \"Less leg pain today, had mild hot flashes at night, slept better.\"",
    voiceRecording: "Listening... Speak now (Tap again to stop)",
    voiceUnsupported: "Voice input requires Chrome or Edge browser.",
    voicePermissionDenied: "Microphone permission was denied. Please allow mic access in your browser.",
    voiceError: "Could not capture speech. Please try again.",
    notesLabel: "Your Daily Note (Telugu or English)",
    notesPlaceholder: "Speak or type how you feel today — hot flashes, leg/joint pain, sleep, bloating, mood...",

    // Menopause Criteria
    legPain: "Joint / Leg Pain",
    hotFlashes: "Hot Flashes / Sweating",
    bloating: "Gastric / Bloating",
    headache: "Headache / Dizziness",
    mood: "Mood / Irritability",
    sleep: "Sleep Quality",
    energy: "Energy Level",

    // 4-Level Elder-Friendly Chips
    sev0: "None",
    sev1: "Mild",
    sev2: "Moderate",
    sev3: "Severe",
    pos0: "Poor",
    pos1: "Fair",
    pos2: "Good",
    pos3: "Great",

    saveCheckIn: "Save Today's Check-in",
    recentLogs: "Recent Daily Check-ins",
    savedToast: "Today's health check-in saved!",

    // Medicines
    medicinesTitle: "Prescribed Medicines",
    medicinesSubtitle: "Medicines given at your last visit, tracked by course duration.",
    courseCompleted: "Completed",
    courseActive: "Active",
    dayOf: "Day {current} of {total}",

    // Visits
    visitsTitle: "Doctor Visits & Advice",
    visitsSubtitle: "Keep track of visit purpose, doctor's advice, and your next appointment.",
    nextVisitLabel: "Next Scheduled Visit",
    purposeLabel: "Purpose of Visit",
    adviceLabel: "Doctor's Advice",
    reportsDiscussedLabel: "Reports Discussed",

    // Brief
    briefTitle: "Your Progress Brief",
    briefSubtitle: "A simple summary of how your menopause symptoms have changed since your last visit.",
    betweenVisits: "Summary Since Last Visit",

    // Reports
    reportsTitle: "Lab & X-Ray Reports",
    reportsSubtitle: "Store and review your blood tests, bone density, and thyroid/hormone reports.",
    comingSoonBadge: "Coming Soon",
    reportsComingSoonTitle: "Lab & Scan Report Uploads",
    reportsComingSoonDesc: "Soon you will be able to upload blood tests (Vitamin D, Calcium, Thyroid, FSH) and scans here so your doctor can review them alongside your daily progress.",

    // Profile & OP Vitals
    profileTitle: "Patient Profile & OP Details",
    profileSubtitle: "Personal details and latest OP vitals shared with your doctor.",
    patientIdLabel: "Patient OP ID",
    aadhaarLabel: "Aadhaar (Masked)",
    primaryConcernLabel: "Primary Concern",
    weightLabel: "Weight",
    heightLabel: "Height",
    bpLabel: "Blood Pressure (BP)",
    pulseLabel: "Pulse",
    bloodGroupLabel: "Blood Group",
    allergiesLabel: "Allergies",
    conditionsLabel: "Existing Conditions",
    phoneLabel: "Phone",

    // Doctor Dashboard
    doctorPatients: "Patients",
    doctorBriefTitle: "Menopause Clinical Brief",
    topConcerns: "Top Concerns",
    activeMedicines: "Medicine Courses (Impact Window)",
    chartTitle: "Menopause Symptoms vs. Medicine Schedule",
    chartSubtitle: "0 = None/Poor, 1 = Mild/Fair, 2 = Moderate/Good, 3 = Severe/Great across the 15-day cycle.",
    dailyLogInspector: "Daily Patient Logs",
    showOriginal: "Show Telugu",
    showEnglish: "Show English",
    statusImproving: "Improving",
    statusNeedsAttention: "Needs Attention"
  },

  te: {
    appName: "ఆరోగ్యట్రాక్",
    appTagline: "మెనోపాజ్ సంరక్షణ & రోజువారీ పురోగతి",
    rolePatient: "రోగి విభాగం",
    roleDoctor: "డాక్టర్ విభాగం",

    // Patient Tabs
    tabCheckIn: "రోజువారీ నమోదు",
    tabMedicines: "మందులు",
    tabVisits: "డాక్టర్ సందర్శనలు",
    tabBrief: "పురోగతి సారాంశం",
    tabReports: "ల్యాబ్ రిపోర్టులు",
    tabProfile: "నా ప్రొఫైల్",

    // Daily Check-in
    checkInTitle: "ఈరోజు మీకు ఎలా అనిపిస్తోంది?",
    checkInSubtitle: "తెలుగు లేదా ఇంగ్లీషులో మాట్లాడండి, లేదా క్రింది లక్షణాలను సులభంగా ఎంచుకోండి.",
    voiceHeading: "తెలుగు లేదా ఇంగ్లీషులో మాట్లాడటానికి నొక్కండి",
    voiceSub: "ఉదాహరణ: \"ఈరోజు కాలు నొప్పి తగ్గింది, రాత్రి కొంచెం వేడి ఆవిర్లు వచ్చాయి, నిద్ర బాగానే పట్టింది.\"",
    voiceRecording: "వింటున్నాము... ఇప్పుడు మాట్లాడండి (ఆపడానికి మళ్ళీ నొక్కండి)",
    voiceUnsupported: "వాయిస్ ఇన్‌పుట్ కోసం Chrome లేదా Edge బ్రౌజర్ వాడండి.",
    voicePermissionDenied: "మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్‌లో మైక్ అనుమతి ఇవ్వండి.",
    voiceError: "మాటలు సరిగ్గా వినిపించలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.",
    notesLabel: "మీ రోజువారీ వివరాలు (తెలుగు లేదా ఇంగ్లీష్)",
    notesPlaceholder: "ఈరోజు మీకు ఎలా ఉందో రాయండి — వేడి ఆవిర్లు, కీళ్ళు/కాలు నొప్పి, నిద్ర, గ్యాస్ట్రిక్, శక్తి...",

    // Menopause Criteria
    legPain: "కీళ్ళు / కాలు నొప్పి",
    hotFlashes: "వేడి ఆవిర్లు / చెమటలు",
    bloating: "గ్యాస్ట్రిక్ / ఉబ్బరం",
    headache: "తలనొప్పి / తల తిరగడం",
    mood: "మనసు స్థితి / చిరాకు",
    sleep: "నిద్ర",
    energy: "శక్తి స్థాయి",

    // 4-Level Elder-Friendly Chips
    sev0: "లేదు",
    sev1: "కొంచెం",
    sev2: "మధ్యస్థం",
    sev3: "ఎక్కువ",
    pos0: "బాగాలేదు",
    pos1: "పర్వాలేదు",
    pos2: "బాగుంది",
    pos3: "చాలా బాగుంది",

    saveCheckIn: "ఈరోజు వివరాలు సేవ్ చేయండి",
    recentLogs: "ఇటీవలి రోజువారీ నమోదులు",
    savedToast: "ఈరోజు ఆరోగ్య వివరాలు సేవ్ అయ్యాయి!",

    // Medicines
    medicinesTitle: "సూచించిన మందులు",
    medicinesSubtitle: "చివరి సందర్శనలో ఇచ్చిన మందులు మరియు వాటి రోజుల వివరాలు.",
    courseCompleted: "పూర్తయింది",
    courseActive: "కొనసాగుతోంది",
    dayOf: "{total} రోజులలో {current}వ రోజు",

    // Visits
    visitsTitle: "డాక్టర్ సందర్శనలు & సలహాలు",
    visitsSubtitle: "సందర్శన ఉద్దేశ్యం, డాక్టర్ సలహా మరియు తదుపరి సందర్శన తేదీ.",
    nextVisitLabel: "తదుపరి సందర్శన",
    purposeLabel: "సందర్శన ఉద్దేశ్యం",
    adviceLabel: "డాక్టర్ సలహా",
    reportsDiscussedLabel: "చర్చించిన రిపోర్టులు",

    // Brief
    briefTitle: "మీ ఆరోగ్య పురోగతి సారాంశం",
    briefSubtitle: "చివరి సందర్శన నుండి ఇప్పటి వరకు మీ ఆరోగ్య మార్పుల సంక్షిప్త వివరణ.",
    betweenVisits: "చివరి సందర్శన నుండి సారాంశం",

    // Reports
    reportsTitle: "ల్యాబ్ & ఎక్స్-రే రిపోర్టులు",
    reportsSubtitle: "మీ రక్త పరీక్షలు, విటమిన్ D, థైరాయిడ్ రిపోర్టులను ఒకే చోట భద్రపరచుకోండి.",
    comingSoonBadge: "త్వరలో వస్తుంది",
    reportsComingSoonTitle: "ల్యాబ్ & స్కాన్ రిపోర్టుల అప్‌లోడ్",
    reportsComingSoonDesc: "త్వరలో మీరు రక్త పరీక్షలు (Vitamin D, Calcium, Thyroid) మరియు స్కాన్ రిపోర్టులను ఇక్కడ అప్‌లోడ్ చేయవచ్చు.",

    // Profile & OP Vitals
    profileTitle: "రోగి ప్రొఫైల్ & OP వివరాలు",
    profileSubtitle: "డాక్టర్‌తో పంచుకునే మీ వ్యక్తిగత వివరాలు మరియు తాజా OP వైటల్స్.",
    patientIdLabel: "రోగి OP ID",
    aadhaarLabel: "ఆధార్ (చివరి 4 అంకెలు)",
    primaryConcernLabel: "ప్రధాన సమస్య",
    weightLabel: "బరువు",
    heightLabel: "ఎత్తు",
    bpLabel: "రక్తపోటు (BP)",
    pulseLabel: "నాడి (Pulse)",
    bloodGroupLabel: "బ్లడ్ గ్రూప్",
    allergiesLabel: "అలర్జీలు",
    conditionsLabel: "ఇతర ఆరోగ్య సమస్యలు",
    phoneLabel: "ఫోన్ నంబర్",

    // Doctor Dashboard
    doctorPatients: "రోగులు",
    doctorBriefTitle: "మెనోపాజ్ క్లినికల్ సారాంశం",
    topConcerns: "ప్రధాన సమస్యలు",
    activeMedicines: "మందుల కోర్సులు",
    chartTitle: "మెనోపాజ్ లక్షణాలు & మందుల ప్రభావం",
    chartSubtitle: "15 రోజుల చికిత్సలో కీళ్ళ నొప్పి, వేడి ఆవిర్లు, నిద్ర మరియు గ్యాస్ట్రిక్ మార్పులు.",
    dailyLogInspector: "రోజువారీ రోగి వివరాలు",
    showOriginal: "తెలుగు చూడండి",
    showEnglish: "ఇంగ్లీష్ చూడండి",
    statusImproving: "మెరుగుపడుతోంది",
    statusNeedsAttention: "గమనించాలి"
  }
};

function t(key, vars = {}) {
  const dict = TRANSLATIONS[window.appState?.lang || "en"] || TRANSLATIONS.en;
  let str = dict[key] || TRANSLATIONS.en[key] || key;
  Object.keys(vars).forEach((k) => {
    str = str.replace(`{${k}}`, vars[k]);
  });
  return str;
}

function formatSeverity(val) {
  return t(`sev${val}`);
}

function formatPositive(val) {
  return t(`pos${val}`);
}
