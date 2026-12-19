import rank from "./netlify/functions/rank.mjs";
export { DailyBoard } from "./observer-store.mjs";

const menu =
  /^\/flik-api\/weeks\/school\/dining-hall\/menu-type\/(breakfast|lunch|dinner)\/\d{4}\/\d{2}\/\d{2}\/$/;
const weather =
  "https://api.open-meteo.com/v1/forecast?latitude=42.35&longitude=-71.22&current=temperature_2m,weather_code,apparent_temperature&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=1";

async function feed(target) {
  try {
    const result = await fetch(target, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" },
      cf: { cacheEverything: true, cacheTtl: 300 },
    });
    if (result.ok)
      return Response.json(await result.json(), {
        headers: { "Cache-Control": "public, max-age=300" },
      });
  } catch {
    /* The site provides a retry button for unavailable feeds. */
  }
  return Response.json({ error: "Feed unavailable" }, { status: 502 });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.fessyobserver.com") {
      url.hostname = "fessyobserver.com";
      return Response.redirect(url.href, 301);
    }
    const path = url.pathname;
    if (path === "/.netlify/functions/rank") return rank(request);
    if (!["GET", "HEAD"].includes(request.method))
      return new Response(null, { status: 405 });
    if (path === "/weather-api/forecast") return feed(weather);
    if (menu.test(path))
      return feed(
        "https://fessenden.api.flikisdining.com/menu/api/" +
          path.slice("/flik-api/".length),
      );
    return env.ASSETS.fetch(request);
  },
};
