// Realistic 15-day Menopause Follow-up mock data (0-3 scale for elder-friendly clarity)
const MOCK_PATIENTS = [
  {
    id: "p1",
    patientCode: "OP-2026-014",
    aadhaarMasked: "XXXX-XXXX-4821",
    phone: "+91 98480 12345",
    name: "Lakshmi Devi",
    nameTe: "లక్ష్మీ దేవి",
    age: 52,
    gender: "Female",
    primaryConcern: "Menopause Follow-up",
    bloodGroup: "O+",
    heightCm: "156 cm",
    weightKg: "64 kg",
    bp: "126/82 mmHg",
    pulse: "76 bpm",
    allergies: "None",
    existingConditions: "Low Vitamin D3",
    status: "improving",
    lastVisitDate: "Dec 15, 2026",
    nextVisitDate: "Dec 30, 2026",
    daysUntilNextVisit: 7,
    topConcerns: [
      { label: "Joint/Leg Pain Improving (Severe → Mild)", type: "emerald" },
      { label: "Night Hot Flashes (Moderate → Mild)", type: "teal" },
      { label: "Mild Gastric Bloating (Days 3–5)", type: "amber" }
    ],
    doctorSummary: [
      "Joint & leg pain dropped from Severe to Mild during the 5-day pain-relief course and stayed manageable afterward.",
      "Nighttime hot flashes and sweating reduced from Moderate to Mild; sleep quality improved from Poor to Good since Day 5.",
      "Moderate gastric bloating was logged on Days 3–4 and dropped to None by Day 7.",
      "Continuing 15-day Calcium + Vitamin D3 + Evening Primrose support; mood and daytime energy are noticeably steadier."
    ],
    patientBriefEn:
      "Since your Dec 15 visit, your leg and joint pain has come down nicely from severe to mild. Nighttime hot flashes have also reduced, helping you sleep better over the last 3 nights. Mild bloating around Days 3–4 has now settled.",
    patientBriefTe:
      "డిసెంబర్ 15 సందర్శన తర్వాత మీ కీళ్ళు మరియు కాలు నొప్పి బాగా తగ్గింది. రాత్రిపూట వచ్చే వేడి ఆవిర్లు కూడా తగ్గి, గత 3 రోజులుగా నిద్ర బాగా పడుతోంది. మధ్యలో వచ్చిన కొంచెం కడుపు ఉబ్బరం ఇప్పుడు తగ్గిపోయింది.",
    medicines: [
      {
        name: "Aceclofenac + Paracetamol",
        purpose: "Joint & Leg Pain Relief",
        purposeTe: "కీళ్ళు & కాలు నొప్పి తగ్గడానికి",
        totalDays: 5,
        currentDay: 5,
        status: "completed",
        timing: ["Morning", "Night"],
        food: "After Food"
      },
      {
        name: "Pantoprazole 40mg",
        purpose: "Gastric / Bloating Support",
        purposeTe: "గ్యాస్ట్రిక్ / ఉబ్బరం తగ్గడానికి",
        totalDays: 7,
        currentDay: 7,
        status: "completed",
        timing: ["Morning"],
        food: "Before Breakfast"
      },
      {
        name: "Calcium + Vit D3 + Evening Primrose",
        purpose: "Menopause Bone & Hot Flash Support",
        purposeTe: "ఎముకల బలం & వేడి ఆవిర్లు తగ్గడానికి",
        totalDays: 15,
        currentDay: 8,
        status: "active",
        timing: ["Night"],
        food: "After Dinner"
      }
    ],
    visits: [
      {
        date: "Dec 15, 2026",
        purpose: "Menopause follow-up: leg/joint pain, night hot flashes, disturbed sleep, and bloating",
        advice: "Complete 5-day pain course, take gastric tablet before breakfast, continue Calcium/Vit D3 for 15 days, cotton nightwear & light evening walk.",
        reportsDiscussed: "Vitamin D3 (Low), Thyroid TSH (Normal), Calcium"
      },
      {
        date: "Nov 28, 2026",
        purpose: "Initial menopause consultation for irregular sleep, hot flashes, and knee pain",
        advice: "Advised Vitamin D3 & Thyroid blood panel; warm water compress for leg pain.",
        reportsDiscussed: "None"
      }
    ],
    logs: [
      {
        day: "Day 1",
        date: "Dec 16",
        legPain: 3,
        hotFlashes: 2,
        bloating: 1,
        mood: 2,
        sleep: 0,
        energy: 1,
        english: "Severe leg pain while walking and woke up twice at night with hot flashes.",
        telugu: "నడుస్తుంటే కాలు నొప్పి చాలా ఎక్కువగా ఉంది, రాత్రి వేడి ఆవిర్లతో రెండుసార్లు మెలకువ వచ్చింది."
      },
      {
        day: "Day 2",
        date: "Dec 17",
        legPain: 2,
        hotFlashes: 2,
        bloating: 1,
        mood: 2,
        sleep: 1,
        energy: 1,
        english: "Pain is slightly less than yesterday, still felt tired and irritable in the afternoon.",
        telugu: "నిన్నటి కంటే నొప్పి కొంచెం తగ్గింది, కానీ మధ్యాహ్నం నీరసంగా, చిరాకుగా అనిపించింది."
      },
      {
        day: "Day 3",
        date: "Dec 18",
        legPain: 2,
        hotFlashes: 2,
        bloating: 2,
        mood: 1,
        sleep: 1,
        energy: 1,
        english: "Leg pain reducing well, but noticed stomach bloating after lunch.",
        telugu: "కాలు నొప్పి తగ్గుతోంది, కానీ మధ్యాహ్నం భోజనం తర్వాత కడుపు ఉబ్బరంగా ఉంది."
      },
      {
        day: "Day 4",
        date: "Dec 19",
        legPain: 1,
        hotFlashes: 1,
        bloating: 2,
        mood: 1,
        sleep: 2,
        energy: 2,
        english: "Slept better last night with fewer sweats. Mild bloating continues.",
        telugu: "రాత్రి చెమటలు తగ్గి నిద్ర బాగానే పట్టింది. కొంచెం గ్యాస్ట్రిక్ ఉబ్బరం ఉంది."
      },
      {
        day: "Day 5",
        date: "Dec 20",
        legPain: 1,
        hotFlashes: 1,
        bloating: 1,
        mood: 1,
        sleep: 2,
        energy: 2,
        english: "Finished 5-day pain tablets. Able to walk comfortably around the house.",
        telugu: "5 రోజుల నొప్పి మాత్రలు పూర్తయ్యాయి. ఇంట్లో సులభంగా నడవగలుగుతున్నాను."
      },
      {
        day: "Day 6",
        date: "Dec 21",
        legPain: 1,
        hotFlashes: 1,
        bloating: 1,
        mood: 0,
        sleep: 2,
        energy: 2,
        english: "Good sleep and calm mood today. Bloating is much better.",
        telugu: "ఈరోజు నిద్ర బాగా పట్టింది, మనసు ప్రశాంతంగా ఉంది. ఉబ్బరం కూడా తగ్గింది."
      },
      {
        day: "Day 7",
        date: "Dec 22",
        legPain: 1,
        hotFlashes: 1,
        bloating: 0,
        mood: 0,
        sleep: 3,
        energy: 2,
        english: "Went for a 15-minute evening walk. Feeling much better overall.",
        telugu: "సాయంత్రం 15 నిమిషాలు నడిచాను. మొత్తానికి చాలా బాగుంది."
      }
    ]
  },
  {
    id: "p2",
    patientCode: "OP-2026-019",
    aadhaarMasked: "XXXX-XXXX-7390",
    phone: "+91 98490 67890",
    name: "Padma Kumari",
    nameTe: "పద్మ కుమారి",
    age: 49,
    gender: "Female",
    primaryConcern: "Perimenopause Follow-up",
    bloodGroup: "B+",
    heightCm: "158 cm",
    weightKg: "61 kg",
    bp: "122/78 mmHg",
    pulse: "78 bpm",
    allergies: "None",
    existingConditions: "None",
    status: "attention",
    lastVisitDate: "Dec 17, 2026",
    nextVisitDate: "Jan 01, 2027",
    daysUntilNextVisit: 9,
    topConcerns: [
      { label: "Frequent Hot Flashes (Severe)", type: "rose" },
      { label: "Poor Sleep Quality (4 days)", type: "amber" }
    ],
    doctorSummary: [
      "Hot flashes remain frequent (Moderate to Severe) especially after 10 PM, with Poor sleep logged on 2 of 3 days.",
      "Joint pain stayed Mild and stable; no gastric issues logged.",
      "Daytime energy was rated Fair across all 3 logged days."
    ],
    patientBriefEn:
      "Hot flashes and disturbed sleep have been your main concerns this week. Joint pain and bloating remain mild.",
    patientBriefTe:
      "ఈ వారం వేడి ఆవిర్లు మరియు నిద్ర సరిగ్గా పట్టకపోవడం ప్రధాన సమస్యగా ఉన్నాయి. కీళ్ళ నొప్పి తక్కువగానే ఉంది.",
    medicines: [
      {
        name: "Calcium + Vitamin D3",
        purpose: "Bone Strength",
        purposeTe: "ఎముకల బలం కోసం",
        totalDays: 15,
        currentDay: 6,
        status: "active",
        timing: ["Morning"],
        food: "After Breakfast"
      }
    ],
    visits: [
      {
        date: "Dec 17, 2026",
        purpose: "Frequent night sweats and fatigue",
        advice: "Track hot flash timing daily for 15 days; avoid spicy food at dinner.",
        reportsDiscussed: "Thyroid Panel (Normal)"
      }
    ],
    logs: [
      {
        day: "Day 1",
        date: "Dec 18",
        legPain: 1,
        hotFlashes: 3,
        bloating: 0,
        mood: 2,
        sleep: 0,
        energy: 1,
        english: "Strong hot flashes at night, couldn't sleep properly.",
        telugu: "రాత్రి వేడి ఆవిర్లు ఎక్కువగా వచ్చాయి, సరిగ్గా నిద్ర పట్టలేదు."
      },
      {
        day: "Day 2",
        date: "Dec 19",
        legPain: 1,
        hotFlashes: 3,
        bloating: 1,
        mood: 2,
        sleep: 0,
        energy: 1,
        english: "Feeling drained today due to poor sleep.",
        telugu: "నిద్ర లేకపోవడం వల్ల ఈరోజు చాలా నీరసంగా ఉంది."
      },
      {
        day: "Day 3",
        date: "Dec 20",
        legPain: 1,
        hotFlashes: 2,
        bloating: 0,
        mood: 1,
        sleep: 1,
        energy: 1,
        english: "Slightly fewer flashes after light dinner.",
        telugu: "రాత్రి తక్కువ భోజనం చేసిన తర్వాత వేడి ఆవిర్లు కొంచెం తగ్గాయి."
      }
    ]
  }
];
