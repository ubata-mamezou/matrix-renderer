import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildScorecardPage } from "../showcase/scorecard.js";

test("Scorecard JSON を直近5日分の履歴とグラフページに変換する", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "matrix-scorecard-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const results = join(root, "results.json");
  const history = join(root, "scorecard", "history.json");
  const site = join(root, "site");
  await mkdir(join(root, "scorecard"));
  await writeFile(history, JSON.stringify([
    { date: "2026-03-01", score: 6.5, checks: [{ name: "CI-Tests", score: 4, reason: "Tests found" }] },
    { date: "2026-03-02", score: 7, checks: [{ name: "CI-Tests", score: 6, reason: "Tests found" }] },
  ]));
  await writeFile(results, JSON.stringify({
    date: "2026-03-03T00:00:00Z",
    repo: { name: "github.com/example/project", commit: "abc123" },
    scorecard: { version: "5.4.1", commit: "def456" },
    score: 8.5,
    checks: [
      { name: "Binary-Artifacts", score: 10, reason: "<script>alert('x')</script>" },
      { name: "Branch-Protection", score: -1, reason: "No default branch" },
      { name: "CI-Tests", score: 7, reason: "CI test results vary" },
    ],
  }));

  await buildScorecardPage(results, history, site, "2026-03-03");

  const savedHistory = JSON.parse(await readFile(history, "utf8"));
  assert.deepEqual(savedHistory.map(({ date, score }) => ({ date, score })), [
    { date: "2026-03-01", score: 6.5 },
    { date: "2026-03-02", score: 7 },
    { date: "2026-03-03", score: 8.5 },
  ]);
  const html = await readFile(join(site, "index.html"), "utf8");
  assert.match(html, /8\.5/);
  assert.match(html, /Binary-Artifacts/);
  assert.match(html, /CI-Tests/);
  assert.match(html, /<td>4<\/td>/);
  assert.match(html, /<td>6<\/td>/);
  assert.match(html, /<td>7<\/td>/);
  assert.match(html, /\+3/);
  assert.match(html, /スコアは10点満点です/);
  assert.match(html, /class="sparkline"/);
  assert.match(html, /CI-Tests のスコア推移/);
  assert.match(html, /判定不能/);
  assert.match(html, /&lt;script&gt;alert\(&#39;x&#39;\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>/i);
  assert.match(html, /<path d=/);
  assert.deepEqual(JSON.parse(await readFile(join(site, "history.json"), "utf8")), savedHistory);
});

test("日付の同日実行は置き換え、5日より古い履歴は除外する", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "matrix-scorecard-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const results = join(root, "results.json");
  const history = join(root, "history.json");
  await writeFile(history, JSON.stringify([
    { date: "2026-02-26", score: 4, checks: [] },
    { date: "2026-02-27", score: 5, checks: [] },
    { date: "2026-03-02", score: 6, checks: [] },
    { date: "2026-03-03", score: 7, checks: [] },
  ]));
  await writeFile(results, JSON.stringify({ score: 9, checks: [] }));

  await buildScorecardPage(results, history, join(root, "site"), "2026-03-03");

  const savedHistory = JSON.parse(await readFile(history, "utf8"));
  assert.deepEqual(savedHistory.map(({ date, score }) => ({ date, score })), [
    { date: "2026-02-27", score: 5 },
    { date: "2026-03-02", score: 6 },
    { date: "2026-03-03", score: 9 },
  ]);
});

test("不正なScorecard JSONは失敗し、履歴を維持する", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "matrix-scorecard-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const results = join(root, "results.json");
  const history = join(root, "history.json");
  const originalHistory = '[{"date":"2026-03-02","score":6,"checks":[]}]\n';
  await writeFile(history, originalHistory);
  await writeFile(results, JSON.stringify({ score: 11, checks: [] }));

  await assert.rejects(
    buildScorecardPage(results, history, join(root, "site"), "2026-03-03"),
    /Scorecard score must be a number from 0 to 10/,
  );
  assert.equal(await readFile(history, "utf8"), originalHistory);
});
