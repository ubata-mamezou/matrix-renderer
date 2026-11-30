import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DAY_MS = 24 * 60 * 60 * 1000;
const HISTORY_DAYS = 5;

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
})[char]);

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateScore(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 10) {
    throw new Error(`${label} must be a number from 0 to 10`);
  }
  return value;
}

function extractSnapshot(report, date) {
  if (!report || typeof report !== "object" || Array.isArray(report)) {
    throw new Error("Invalid Scorecard JSON: expected an object");
  }
  if (!Array.isArray(report.checks)) {
    throw new Error("Invalid Scorecard JSON: checks must be an array");
  }

  const checks = report.checks.map((check, index) => {
    if (!check || typeof check.name !== "string" || check.name.length === 0) {
      throw new Error(`Invalid Scorecard JSON: checks[${index}].name is missing`);
    }
    if (!Number.isInteger(check.score) || check.score < -1 || check.score > 10) {
      throw new Error(`Invalid Scorecard JSON: checks[${index}].score must be -1 to 10`);
    }
    return {
      name: check.name,
      score: check.score,
      reason: typeof check.reason === "string" ? check.reason : "",
    };
  });

  return {
    date,
    score: validateScore(report.score, "Scorecard score"),
    checks,
  };
}

function validateHistory(history) {
  if (!Array.isArray(history)) {
    throw new Error("Invalid Scorecard history: expected an array");
  }
  for (const [index, item] of history.entries()) {
    if (!item || typeof item !== "object" || !isDate(item.date)) {
      throw new Error(`Invalid Scorecard history: entry ${index} has an invalid date`);
    }
    validateScore(item.score, `Scorecard history entry ${index} score`);
    if (!Array.isArray(item.checks)) {
      throw new Error(`Invalid Scorecard history: entry ${index} checks must be an array`);
    }
  }
  return history;
}

async function readHistory(path) {
  try {
    return validateHistory(JSON.parse(await readFile(path, "utf8")));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

function renderCheckSparkline(name, observations, dates) {
  let pathData = "";
  let markers = "";
  let previous = false;
  for (const [index, score] of observations.entries()) {
    if (score === null || score < 0) {
      previous = false;
      continue;
    }

    const x = 4 + index * 23;
    const y = 26 - score * 2.2;
    pathData += `${previous ? ` L ${x} ${y}` : `M ${x} ${y}`}`;
    markers += `<circle cx="${x}" cy="${y}" r="2.5"><title>${dates[index]}: ${score}</title></circle>`;
    previous = true;
  }
  return `<svg class="sparkline" viewBox="0 0 100 30" role="img" aria-label="${escapeHtml(name)} のスコア推移"><path d="${pathData}" />${markers}</svg>`;
}

function renderPage(history, date) {
  const start = new Date(`${date}T00:00:00Z`).getTime() - (HISTORY_DAYS - 1) * DAY_MS;
  const dates = Array.from({ length: HISTORY_DAYS }, (_, index) =>
    new Date(start + index * DAY_MS).toISOString().slice(0, 10));
  const byDate = new Map(history.map((entry) => [entry.date, entry]));
  const points = dates.map((day, index) => {
    const entry = byDate.get(day);
    if (!entry) return null;
    return {
      date: day,
      score: entry.score,
      x: 54 + index * 130,
      y: 25 + (10 - entry.score) * 21,
    };
  });

  let pathData = "";
  let previous = null;
  for (const point of points) {
    if (!point) {
      previous = null;
      continue;
    }
    pathData += `${previous ? ` L ${point.x} ${point.y}` : `M ${point.x} ${point.y}`}`;
    previous = point;
  }

  const grid = Array.from({ length: 6 }, (_, index) => {
    const score = 10 - index * 2;
    const y = 25 + index * 42;
    return `<g><line x1="44" y1="${y}" x2="574" y2="${y}" /><text x="34" y="${y + 4}" text-anchor="end">${score}</text></g>`;
  }).join("");
  const labels = dates.map((day, index) => {
    const x = 54 + index * 130;
    return `<text x="${x}" y="253" text-anchor="middle">${day.slice(5)}</text>`;
  }).join("");
  const markers = points.filter(Boolean).map((point) =>
    `<circle cx="${point.x}" cy="${point.y}" r="5"><title>${point.date}: ${point.score.toFixed(1)}/10</title></circle>`
  ).join("");

  const latest = byDate.get(date);
  const latestScore = latest ? latest.score.toFixed(1) : "—";
  const checkNames = [...new Set(history.flatMap((entry) => entry.checks.map((check) => check.name)))].sort();
  const rows = checkNames.map((name) => {
    const observations = dates.map((day) => {
      const check = byDate.get(day)?.checks.find((entry) => entry.name === name);
      return check ? check.score : null;
    });
    const scoredObservations = observations.filter((score) => score !== null && score >= 0);
    const delta = scoredObservations.length > 1
      ? scoredObservations.at(-1) - scoredObservations[0]
      : null;
    const deltaLabel = delta === null ? "—" : `${delta > 0 ? "+" : ""}${delta}`;
    const latestReason = latest?.checks.find((check) => check.name === name)?.reason ?? "—";
    const cells = observations.map((score) => {
      const value = score === null ? "—" : score === -1 ? "判定不能" : score;
      return `<td>${value}</td>`;
    }).join("");
    const sparkline = renderCheckSparkline(name, observations, dates);
    return `<tr><th scope="row">${escapeHtml(name)}</th><td>${sparkline}</td>${cells}<td>${deltaLabel}</td><td>${escapeHtml(latestReason)}</td></tr>`;
  }).join("\n");
  const table = rows
    ? `<div class="table-wrap"><table><thead><tr><th>チェック</th><th>推移</th>${dates.map((day) => `<th>${day.slice(5)}</th>`).join("")}<th>変化</th><th>最新の理由</th></tr></thead><tbody>${rows}</tbody></table></div>`
    : "<p>チェック結果がありません。</p>";

  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="OpenSSF Scorecard の直近5日間のスコア推移">
  <title>OpenSSF Scorecard | matrix-renderer</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; color: #17212b; background: #f4f7fa; }
    body { margin: 0; }
    main { max-width: 900px; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
    a { color: #1769aa; }
    .card { background: white; border: 1px solid #dce4ec; border-radius: 12px; padding: 1.25rem; margin-top: 1.25rem; }
    .score { font-size: 2.5rem; font-weight: 700; }
    .score small { font-size: 1rem; font-weight: 400; color: #536273; }
    svg { width: 100%; height: auto; overflow: visible; }
    svg line { stroke: #dce4ec; }
    svg text { fill: #536273; font-size: 12px; }
    .score-chart path { fill: none; stroke: #1769aa; stroke-width: 3; }
    circle { fill: #1769aa; }
    .sparkline { display: block; width: 140px; min-width: 140px; height: 36px; }
    .sparkline path { fill: none; stroke: #6564de; stroke-width: 2; }
    .sparkline circle { fill: #6564de; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th, td { padding: .65rem; border-bottom: 1px solid #e6ebf0; vertical-align: top; }
    td:nth-child(n+3):nth-child(-n+7) { white-space: nowrap; }
  </style>
</head>
<body>
  <main>
    <p><a href="../">← ショーケースへ戻る</a></p>
    <h1>OpenSSF Scorecard</h1>
    <p>直近5日間の総合スコアと、チェックごとのスコア変遷です。</p>
    <section class="card" aria-labelledby="history-heading">
      <h2 id="history-heading">スコア推移</h2>
      <p class="score">${latestScore}<small> ・ ${date}</small></p>
      <svg class="score-chart" viewBox="0 0 600 270" role="img" aria-label="直近5日間のScorecardスコア推移。縦軸は0から10。">
        ${grid}<path d="${pathData}" />
        ${markers}${labels}
      </svg>
    </section>
    <section class="card" aria-labelledby="checks-heading">
      <h2 id="checks-heading">チェック別スコアの変遷</h2>
      <p>「変化」は期間内で最初に計測できたスコアから最新スコアへの差分です。判定不能は Scorecard の値 -1 を示します。スコアは10点満点です。</p>
      ${table}
    </section>
  </main>
</body>
</html>
`;
}

export async function buildScorecardPage(resultsPath, historyPath, siteDir, date) {
  if (!isDate(date)) throw new Error(`Invalid date: ${date}`);

  const report = JSON.parse(await readFile(resultsPath, "utf8"));
  const snapshot = extractSnapshot(report, date);
  const history = await readHistory(historyPath);
  const cutoff = new Date(`${date}T00:00:00Z`).getTime() - (HISTORY_DAYS - 1) * DAY_MS;
  const byDate = new Map(
    history
      .filter((entry) => new Date(`${entry.date}T00:00:00Z`).getTime() >= cutoff)
      .map((entry) => [entry.date, entry]),
  );
  byDate.set(date, snapshot);
  const nextHistory = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const content = `${JSON.stringify(nextHistory, null, 2)}\n`;

  await mkdir(dirname(historyPath), { recursive: true });
  await writeFile(historyPath, content);
  await mkdir(siteDir, { recursive: true });
  await writeFile(join(siteDir, "history.json"), content);
  await writeFile(join(siteDir, "index.html"), renderPage(nextHistory, date));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [resultsPath, historyPath, siteDir, date] = process.argv.slice(2);
  if (!resultsPath || !historyPath || !siteDir || !date) {
    throw new Error("Usage: node scorecard.js <results.json> <history.json> <site-dir> <YYYY-MM-DD>");
  }
  await buildScorecardPage(resultsPath, historyPath, siteDir, date);
}
