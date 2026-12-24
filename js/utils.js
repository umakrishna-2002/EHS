// Shared helpers: HTML escaping, India-local dates, friendly errors, script detection

const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" };

// Escape ANY user-controlled text before putting it into innerHTML (prevents stored XSS).
function esc(value) {
  return String(value ?? "").replace(/[&<>"'`]/g, (c) => ESC_MAP[c]);
}

// Today's date in the user's LOCAL time zone (YYYY-MM-DD) — never UTC.
function localDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function daysBetween(fromStr, toStr) {
  if (!fromStr || !toStr) return 0;
  const a = Date.parse(fromStr + "T00:00:00Z");
  const b = Date.parse(toStr + "T00:00:00Z");
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function shortDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

function hasTelugu(text) {
  return /[\u0C00-\u0C7F]/.test(String(text || ""));
}

// Turn technical errors into short, safe messages. The original is kept in the console.
function friendlyError(err) {
  console.error(err);
  const msg = String((err && err.message) || err || "");
  const code = err && err.code;

  if (err && err.userFacing) return msg;
  if (code === "P0001") return msg; // our own RAISE EXCEPTION texts are written for users
  if (code === "42501" || /row-level security|permission denied/i.test(msg)) {
    return "You don't have permission to do that.";
  }
  if (/invalid login credentials/i.test(msg)) return "Phone number or password is incorrect.";
  if (/already registered|already been registered/i.test(msg)) {
    return "This phone number already has an account. Please sign in.";
  }
  if (/password should be at least|weak password|pwned|leaked/i.test(msg)) {
    return "Please choose a stronger password (at least 8 characters).";
  }
  if (/rate limit|too many/i.test(msg)) return "Too many attempts. Please wait a minute and try again.";
  if (/failed to fetch|networkerror|network request failed/i.test(msg)) {
    return "No internet connection. Please check and try again.";
  }
  if (code === "23505") return "That entry already exists.";
  if (code === "23514") return "One of the values is not allowed. Please check and try again.";
  return "Something went wrong. Please try again.";
}

// Purely factual summary built from the ratings (no AI, no advice, no causes).
const SUMMARY_FIELDS = [
  ["legPain", false],
  ["hotFlashes", false],
  ["bloating", false],
  ["headache", false],
  ["mood", false],
  ["sleep", true],
  ["energy", true]
];

function buildFactualSummary(logs) {
  if (!logs || !logs.length) return [t("sumNone")];

  const lines = [];
  const first = logs[0].date;
  const last = logs[logs.length - 1].date;
  lines.push(t("sumLogged", { n: logs.length, from: shortDate(first), to: shortDate(last) }));

  const missed = daysBetween(first, last) + 1 - logs.length;
  if (missed > 0) lines.push(t("sumMissed", { n: missed }));

  SUMMARY_FIELDS.forEach(([key, positive]) => {
    const rated = logs.filter((l) => l[key] !== null && l[key] !== undefined);
    if (!rated.length) return;
    const fmt = positive ? formatPositive : formatSeverity;
    const values = rated.map((l) => l[key]);
    const max = Math.max(...values);
    const min = Math.min(...values);
    if (rated.length === 1) {
      lines.push(t("sumSingle", { label: t(key), first: fmt(values[0]) }));
    } else {
      let line = t("sumTrend", { label: t(key), first: fmt(values[0]), last: fmt(values[values.length - 1]) });
      if (max !== min) line += " " + t("sumRange", { max: fmt(max), min: fmt(min) });
      lines.push(line);
    }
  });
  return lines;
}
