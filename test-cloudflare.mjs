import { Miniflare } from "miniflare";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const mf = new Miniflare({
  modules: true,
  script: readFileSync(".worker-test/observer-worker.js", "utf8"),
  compatibilityDate: "2025-09-01",
  compatibilityFlags: ["nodejs_compat"],
  durableObjects: { BOARDS: { className: "DailyBoard", useSQLite: true } },
  outboundService: async (req) => {
    const u = new URL(req.url);
    if (u.hostname === "identitytoolkit.googleapis.com")
      return Response.json({
        users: [{ localId: (await req.json()).idToken, emailVerified: true }],
      });
    if (u.hostname === "api.open-meteo.com")
      return Response.json({ current: { temperature_2m: 42 } });
    if (u.hostname === "fessenden.api.flikisdining.com")
      return Response.json({ days: [] });
    throw new Error(u.hostname);
  },
});
const day = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/New_York",
}).format(new Date());
const banks = JSON.parse(readFileSync("games/banks.json"));
const games = ["wordle", "spelling-bee", "sudoku", "crossword"];
try {
  for (const [i, game] of games.entries()) {
    const call = (action, result = {}, uid = "first") =>
      mf.dispatchFetch("https://observer.test/.netlify/functions/rank", {
        method: "POST",
        headers: { Authorization: "Bearer " + uid },
        body: JSON.stringify({ action, result, game, day }),
      });
    const id = (Date.parse(day) / 86400000 + i * 23) % 100,
      b = banks.data[game];
    const answer = [
      { words: [b.answers?.[id]] },
      { words: b[id]?.words?.slice(0, 5), attempts: 6 },
      { grid: b[id]?.solution },
      { grid: b[id]?.rows?.join("") },
    ][i];
    const players = ["one", "two", "three"];
    const starts = await Promise.all(
      players.map((uid) => call("start", {}, uid)),
    );
    for (const r of starts) assert.equal(r.status, 200);
    assert.equal((await call("finish", {}, "one")).status, 422);
    const results = await Promise.all(
      players.map((uid) => call("finish", answer, uid)),
    );
    for (const r of results) assert.equal(r.status, 200);
    const list = await (await call("read")).json();
    assert.equal(list.leaders.length, 3);
    console.log(game, "PASS", list.leaders.length);
  }
  for (const url of [
    "/weather-api/forecast",
    "/flik-api/weeks/school/dining-hall/menu-type/lunch/2026/12/19/",
  ]) {
    const r = await mf.dispatchFetch("https://observer.test" + url);
    assert.equal(r.status, 200);
    console.log(url, await r.text());
  }
  const redirect = await mf.dispatchFetch(
    "https://www.fessyobserver.com/games?check=1",
    { redirect: "manual" },
  );
  assert.equal(redirect.status, 301);
  assert.equal(
    redirect.headers.get("location"),
    "https://fessyobserver.com/games?check=1",
  );
  assert.equal(
    (
      await mf.dispatchFetch("https://observer.test/.netlify/functions/rank", {
        method: "POST",
      })
    ).status,
    401,
  );
} finally {
  await mf.dispose();
}
