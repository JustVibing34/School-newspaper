import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";

execFileSync("sh", [".github/scripts/build-site.sh"], { stdio: "inherit" });
// Netlify's external rewrites are handled by the Worker instead.
unlinkSync("dist/_redirects");
const policy = readFileSync("dist/privacy.html", "utf8")
  .replace("a Netlify function", "a Cloudflare Worker")
  .replace("Netlify Blobs stores", "Cloudflare Durable Objects storage holds")
  .replace(
    /<p><b>What it does not receive from us:<\/b> We do not send Netlify[^<]+<\/p>/,
    "<p><b>Ranked play:</b> A Cloudflare Worker passes your sign-in token to Firebase for verification. It processes the account ID and verification status and stores daily results as described in Section 7.6. Firebase manages your sign-in.</p>",
  )
  .replaceAll("Netlify", "Cloudflare");
writeFileSync("dist/privacy.html", policy);
const settings = readFileSync("dist/settings.js", "utf8");
writeFileSync(
  "dist/settings.js",
  settings.replace(
    /const POLICY_VERSION = '([^']+)'/,
    "const POLICY_VERSION = '$1-cloudflare'",
  ),
);
