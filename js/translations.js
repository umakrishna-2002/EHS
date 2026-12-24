// Bilingual UI dictionary: English (en) & Telugu (te) — Menopause Follow-Up
// NOTE: Telugu text should be reviewed by a native speaker before wider rollout.
const TRANSLATIONS = {
  en: {
    appName: "ArogyaTrack",
    appTagline: "Menopause Care & Daily Progress",
    loading: "Loading…",
    cancel: "Cancel",

    // Auth
    signIn: "Sign In",
    signOut: "Sign Out",
    createAccount: "Create Account",
    fullName: "Full Name",
    phoneNumber: "Phone Number",
    password: "Password",
    passwordHint: "At least 8 characters",
    consentText: "I agree to the Privacy Policy and allow my health information to be stored and shared with my doctor.",
    privacyLink: "Privacy Policy",
    welcomeTitle: "Welcome to ArogyaTrack",
    welcomeDesc: "Sign in to note how you feel each day and share your progress with your doctor.",
    accountCreated: "Account created! Welcome to ArogyaTrack.",
    signedIn: "Signed in successfully!",
    signedOut: "Signed out.",
    noPatientRecord: "No patient record found for this account yet.",
    useDoctorPortal: "Doctor accounts must use the Doctor Portal.",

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
    voiceUnsupported: "Voice input needs Google Chrome. You can also type your note.",
    voicePermissionDenied: "Microphone permission was denied. Please allow mic access in your browser.",
    voiceError: "Could not capture speech. Please try again.",
    voicePrivacy: "Your browser's speech service converts your voice to text.",
    notesLabel: "Your Daily Note (Telugu or English)",
    notesPlaceholder: "Speak or type how you feel today — hot flashes, leg/joint pain, sleep, bloating, mood...",
    needInput: "Please select at least one symptom or write a note.",
    todaySaved: "Today's check-in is saved. You can update it any time today.",
    notRated: "Not rated",
    noNote: "No note",
    recentEmpty: "No check-ins yet. Your first one will appear here.",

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
    medicinesSubtitle: "Medicines given at your last visit, counted from their start date.",
    courseCompleted: "Completed",
    courseActive: "Active",
    dayOf: "Day {current} of {total}",
    addMedicine: "Add Medicine",
    addMedicineTitle: "Add Prescribed Medicine",
    saveMedicine: "Save Medicine",
    medName: "Medicine Name",
    medPurpose: "Purpose (Optional)",
    medDays: "Course Duration (Days)",
    medFood: "Food Instruction (Optional)",
    medTiming: "Timing",
    morning: "Morning",
    afternoon: "Afternoon",
    night: "Night",
    foodNone: "None",
    afterFood: "After Food",
    beforeBreakfast: "Before Breakfast",
    afterDinner: "After Dinner",
    beforeFood: "Before Food",
    noMedicines: "No medicines added yet. Tap “Add Medicine” to add a prescribed course.",
    deleteMedicine: "Delete medicine",
    medicineAdded: "Medicine added.",
    medicineRemoved: "Medicine removed.",

    // Visits
    visitsTitle: "Doctor Visits & Advice",
    visitsSubtitle: "Keep track of visit purpose, doctor's advice, and your next appointment.",
    nextVisitLabel: "Next Visit",
    purposeLabel: "Purpose of Visit",
    adviceLabel: "Doctor's Advice",
    reportsDiscussedLabel: "Reports Discussed",
    addVisit: "Add Visit",
    recordVisit: "Record New Doctor Visit",
    visitHint: "Saving a new visit starts a fresh cycle and closes the previous visit.",
    visitDate: "Visit Date",
    followupDays: "Advised Follow-up (Days, Optional)",
    opWeight: "OP Weight (kg, Optional)",
    opBp: "OP Blood Pressure (Optional)",
    opPulse: "OP Pulse (bpm, Optional)",
    saveVisit: "Save Visit",
    visitSaved: "New visit recorded. The previous visit is now closed.",
    activeCycle: "Active Cycle",
    completedCycle: "Completed",
    followupWindow: "Advised follow-up window: about {days} days (flexible)",
    flexible: "Flexible",

    // Brief
    briefTitle: "Your Progress Brief",
    briefSubtitle: "A simple summary of what you have noted since your last visit.",
    betweenVisits: "Summary Since Last Visit",
    sumNone: "No daily check-ins recorded yet for this visit.",
    sumLogged: "Logged {n} day(s) between {from} and {to}.",
    sumMissed: "{n} day(s) in this period had no check-in.",
    sumTrend: "{label}: {first} → {last}",
    sumRange: "(highest {max}, lowest {min})",
    sumSingle: "{label}: {first}",

    // Reports
    reportsTitle: "Lab & X-Ray Reports",
    reportsSubtitle: "Store and review your blood tests, bone density, and thyroid/hormone reports.",
    comingSoonBadge: "Coming Soon",
    reportsComingSoonTitle: "Lab & Scan Report Uploads",
    reportsComingSoonDesc: "Soon you will be able to upload blood tests (Vitamin D, Calcium, Thyroid, FSH) and scans here so your doctor can review them alongside your daily progress.",

    // Profile & OP Vitals
    profileTitle: "Patient Profile & OP Details",
    profileSubtitle: "Personal details and latest OP vitals shared with your doctor.",
    editProfile: "Edit Profile",
    saveProfile: "Save Profile",
    profileSaved: "Profile updated.",
    opVitalsTitle: "Latest OP Vitals & Background",
    patientIdLabel: "Patient OP ID",
    aadhaarLabel: "Aadhaar (Last 4 digits)",
    aadhaarHint: "Last 4 digits only",
    primaryConcernLabel: "Primary Concern",
    ageLabel: "Age",
    weightLabel: "Weight",
    heightLabel: "Height",
    bpLabel: "Blood Pressure (BP)",
    pulseLabel: "Pulse",
    bloodGroupLabel: "Blood Group",
    allergiesLabel: "Allergies",
    conditionsLabel: "Existing Conditions",
    phoneLabel: "Phone",
    deleteAccount: "Delete my account & data",
    deleteAccountPrompt: "This permanently deletes your account and ALL your health records. Type DELETE to confirm.",
    accountDeleted: "Your account and data have been deleted.",

    // Doctor Dashboard (English only)
    doctorPatients: "Patients",
    doctorBriefTitle: "Menopause Clinical Brief",
    topConcerns: "Top Concerns",
    activeMedicines: "Medicine Courses",
    chartTitle: "Menopause Symptoms vs. Medicine Schedule",
    chartSubtitle: "Patient-rated levels per day. Gaps mean no check-in that day. Hover a point to read the patient's own note.",
    dailyLogInspector: "Daily Patient Logs",
    showOriginal: "Show original",
    showEnglish: "Show English",
    notTranslated: "Original text — English translation not available yet"
  },

  te: {
    appName: "ఆరోగ్యట్రాక్",
    appTagline: "మెనోపాజ్ సంరక్షణ & రోజువారీ పురోగతి",
    loading: "లోడ్ అవుతోంది…",
    cancel: "రద్దు చేయండి",

    // Auth
    signIn: "లాగిన్",
    signOut: "లాగ్ అవుట్",
    createAccount: "ఖాతా తెరవండి",
    fullName: "పూర్తి పేరు",
    phoneNumber: "ఫోన్ నంబర్",
    password: "పాస్‌వర్డ్",
    passwordHint: "కనీసం 8 అక్షరాలు",
    consentText: "నేను గోప్యతా విధానానికి అంగీకరిస్తున్నాను. నా ఆరోగ్య వివరాలు భద్రపరచి, నా డాక్టర్‌తో పంచుకోవడానికి అనుమతిస్తున్నాను.",
    privacyLink: "గోప్యతా విధానం",
    welcomeTitle: "ఆరోగ్యట్రాక్‌కు స్వాగతం",
    welcomeDesc: "ప్రతిరోజూ మీకు ఎలా ఉందో నమోదు చేయడానికి, మీ పురోగతిని డాక్టర్‌తో పంచుకోవడానికి లాగిన్ అవ్వండి.",
    accountCreated: "ఖాతా సిద్ధమైంది! ఆరోగ్యట్రాక్‌కు స్వాగతం.",
    signedIn: "లాగిన్ అయ్యారు!",
    signedOut: "లాగ్ అవుట్ అయ్యారు.",
    noPatientRecord: "ఈ ఖాతాకు ఇంకా రోగి రికార్డు లేదు.",
    useDoctorPortal: "డాక్టర్ ఖాతాలు డాక్టర్ పోర్టల్‌ను ఉపయోగించాలి.",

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
    voiceUnsupported: "వాయిస్ ఇన్‌పుట్ కోసం Google Chrome వాడండి. మీరు టైప్ కూడా చేయవచ్చు.",
    voicePermissionDenied: "మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్‌లో మైక్ అనుమతి ఇవ్వండి.",
    voiceError: "మాటలు సరిగ్గా వినిపించలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.",
    voicePrivacy: "మీ బ్రౌజర్ స్పీచ్ సర్వీస్ మీ వాయిస్‌ను టెక్స్ట్‌గా మారుస్తుంది.",
    notesLabel: "మీ రోజువారీ వివరాలు (తెలుగు లేదా ఇంగ్లీష్)",
    notesPlaceholder: "ఈరోజు మీకు ఎలా ఉందో రాయండి — వేడి ఆవిర్లు, కీళ్ళు/కాలు నొప్పి, నిద్ర, గ్యాస్ట్రిక్, శక్తి...",
    needInput: "దయచేసి కనీసం ఒక లక్షణాన్ని ఎంచుకోండి లేదా వివరాలు రాయండి.",
    todaySaved: "ఈరోజు నమోదు సేవ్ అయింది. ఈరోజు ఎప్పుడైనా మార్చవచ్చు.",
    notRated: "ఎంచుకోలేదు",
    noNote: "వివరాలు లేవు",
    recentEmpty: "ఇంకా నమోదులు లేవు. మీ మొదటి నమోదు ఇక్కడ కనిపిస్తుంది.",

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
    medicinesSubtitle: "చివరి సందర్శనలో ఇచ్చిన మందులు, ప్రారంభ తేదీ నుండి లెక్కించబడ్డాయి.",
    courseCompleted: "పూర్తయింది",
    courseActive: "కొనసాగుతోంది",
    dayOf: "{total} రోజులలో {current}వ రోజు",
    addMedicine: "మందు జోడించండి",
    addMedicineTitle: "సూచించిన మందు జోడించండి",
    saveMedicine: "మందు సేవ్ చేయండి",
    medName: "మందు పేరు",
    medPurpose: "ఉపయోగం (ఐచ్ఛికం)",
    medDays: "కోర్సు రోజులు",
    medFood: "ఆహార సూచన (ఐచ్ఛికం)",
    medTiming: "సమయం",
    morning: "ఉదయం",
    afternoon: "మధ్యాహ్నం",
    night: "రాత్రి",
    foodNone: "ఏమీ లేదు",
    afterFood: "భోజనం తర్వాత",
    beforeBreakfast: "టిఫిన్ ముందు",
    afterDinner: "రాత్రి భోజనం తర్వాత",
    beforeFood: "భోజనం ముందు",
    noMedicines: "ఇంకా మందులు జోడించలేదు. “మందు జోడించండి” నొక్కండి.",
    deleteMedicine: "మందు తొలగించండి",
    medicineAdded: "మందు జోడించబడింది.",
    medicineRemoved: "మందు తొలగించబడింది.",

    // Visits
    visitsTitle: "డాక్టర్ సందర్శనలు & సలహాలు",
    visitsSubtitle: "సందర్శన ఉద్దేశ్యం, డాక్టర్ సలహా మరియు తదుపరి సందర్శన తేదీ.",
    nextVisitLabel: "తదుపరి సందర్శన",
    purposeLabel: "సందర్శన ఉద్దేశ్యం",
    adviceLabel: "డాక్టర్ సలహా",
    reportsDiscussedLabel: "చర్చించిన రిపోర్టులు",
    addVisit: "సందర్శన జోడించండి",
    recordVisit: "కొత్త డాక్టర్ సందర్శన నమోదు",
    visitHint: "కొత్త సందర్శన సేవ్ చేస్తే కొత్త చక్రం మొదలవుతుంది, గత సందర్శన ముగుస్తుంది.",
    visitDate: "సందర్శన తేదీ",
    followupDays: "సూచించిన తదుపరి సందర్శన (రోజులు, ఐచ్ఛికం)",
    opWeight: "బరువు (కిలో, ఐచ్ఛికం)",
    opBp: "రక్తపోటు (ఐచ్ఛికం)",
    opPulse: "నాడి (bpm, ఐచ్ఛికం)",
    saveVisit: "సందర్శన సేవ్ చేయండి",
    visitSaved: "కొత్త సందర్శన నమోదైంది. గత సందర్శన ముగిసింది.",
    activeCycle: "కొనసాగుతున్నది",
    completedCycle: "పూర్తయింది",
    followupWindow: "సూచించిన తదుపరి సందర్శన: సుమారు {days} రోజులు (మారవచ్చు)",
    flexible: "సమయం మారవచ్చు",

    // Brief
    briefTitle: "మీ ఆరోగ్య పురోగతి సారాంశం",
    briefSubtitle: "చివరి సందర్శన నుండి మీరు నమోదు చేసిన వివరాల సంక్షిప్త రూపం.",
    betweenVisits: "చివరి సందర్శన నుండి సారాంశం",
    sumNone: "ఈ సందర్శనలో ఇంకా రోజువారీ నమోదులు లేవు.",
    sumLogged: "{from} నుండి {to} వరకు {n} రోజులు నమోదయ్యాయి.",
    sumMissed: "ఈ కాలంలో {n} రోజులు నమోదు లేదు.",
    sumTrend: "{label}: {first} → {last}",
    sumRange: "(ఎక్కువ: {max}, తక్కువ: {min})",
    sumSingle: "{label}: {first}",

    // Reports
    reportsTitle: "ల్యాబ్ & ఎక్స్-రే రిపోర్టులు",
    reportsSubtitle: "మీ రక్త పరీక్షలు, విటమిన్ D, థైరాయిడ్ రిపోర్టులను ఒకే చోట భద్రపరచుకోండి.",
    comingSoonBadge: "త్వరలో వస్తుంది",
    reportsComingSoonTitle: "ల్యాబ్ & స్కాన్ రిపోర్టుల అప్‌లోడ్",
    reportsComingSoonDesc: "త్వరలో మీరు రక్త పరీక్షలు (Vitamin D, Calcium, Thyroid) మరియు స్కాన్ రిపోర్టులను ఇక్కడ అప్‌లోడ్ చేయవచ్చు.",

    // Profile & OP Vitals
    profileTitle: "రోగి ప్రొఫైల్ & OP వివరాలు",
    profileSubtitle: "డాక్టర్‌తో పంచుకునే మీ వ్యక్తిగత వివరాలు మరియు తాజా OP వైటల్స్.",
    editProfile: "ప్రొఫైల్ మార్చండి",
    saveProfile: "ప్రొఫైల్ సేవ్ చేయండి",
    profileSaved: "ప్రొఫైల్ మార్చబడింది.",
    opVitalsTitle: "తాజా OP వివరాలు & నేపథ్యం",
    patientIdLabel: "రోగి OP ID",
    aadhaarLabel: "ఆధార్ (చివరి 4 అంకెలు)",
    aadhaarHint: "చివరి 4 అంకెలు మాత్రమే",
    primaryConcernLabel: "ప్రధాన సమస్య",
    ageLabel: "వయస్సు",
    weightLabel: "బరువు",
    heightLabel: "ఎత్తు",
    bpLabel: "రక్తపోటు (BP)",
    pulseLabel: "నాడి (Pulse)",
    bloodGroupLabel: "బ్లడ్ గ్రూప్",
    allergiesLabel: "అలర్జీలు",
    conditionsLabel: "ఇతర ఆరోగ్య సమస్యలు",
    phoneLabel: "ఫోన్ నంబర్",
    deleteAccount: "నా ఖాతా & డేటా తొలగించండి",
    deleteAccountPrompt: "ఇది మీ ఖాతాను మరియు మీ ఆరోగ్య రికార్డులన్నింటినీ శాశ్వతంగా తొలగిస్తుంది. నిర్ధారించడానికి DELETE అని టైప్ చేయండి.",
    accountDeleted: "మీ ఖాతా మరియు డేటా తొలగించబడ్డాయి."
  }
};

function t(key, vars = {}) {
  const dict = TRANSLATIONS[window.appState?.lang || "en"] || TRANSLATIONS.en;
  let str = dict[key] || TRANSLATIONS.en[key] || key;
  Object.keys(vars).forEach((k) => {
    str = str.split(`{${k}}`).join(vars[k]);
  });
  return str;
}

// null-safe: an un-rated symptom shows an em dash instead of a made-up value
function formatSeverity(val) {
  return val === null || val === undefined ? "—" : t(`sev${val}`);
}

function formatPositive(val) {
  return val === null || val === undefined ? "—" : t(`pos${val}`);
}

const TIMING_KEYS = { Morning: "morning", Afternoon: "afternoon", Night: "night" };
const FOOD_KEYS = {
  "After Food": "afterFood",
  "Before Breakfast": "beforeBreakfast",
  "After Dinner": "afterDinner",
  "Before Food": "beforeFood"
};
function timingLabel(v) {
  return TIMING_KEYS[v] ? t(TIMING_KEYS[v]) : v;
}
function foodLabel(v) {
  return FOOD_KEYS[v] ? t(FOOD_KEYS[v]) : v;
}
