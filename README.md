# 📰 The Fessy Observer

A static newspaper-style website for the school community, built as a polished editorial landing page and multi-page mini publication.

## ✨ Overview

The Fessy Observer is a school newspaper-inspired website with:

- a magazine-style editorial layout shared by every page
- slow-moving ruled lines in the background for the paper look
- a big masthead title and typing "carpe alius diem" on the home page
- a daily quote and logic question on the home page
- multiple section pages for campus, interviews, lunch, sports, and games
- responsive styling for desktop and smaller screens

## 📁 Project Structure

- `index.html` — home page
- `campus.html` — campus and residential section
- `interviews.html` — interviews section
- `lunch.html` — lunch section, with the day's lunch menu loaded live from FLIK Dining (arrows switch days)
- `lunch-menu.js` — fetches and shows the FLIK lunch menu
- `_redirects` — Netlify proxy (`/flik-api/*` → FLIK's menu API); **needed for the lunch menu**, because FLIK blocks direct browser requests from other sites
- `sports.html` — sports section
- `games.html` — games section
- `crossword.html` — the Fessenden Crossword (linked from the Games page)
- `arts.html` — extra page (not in the nav yet)
- `magazine.css` — all site styling
- `script.js` — typing motto on the home page
- `daily.js` — today's date, quote of the day, and logic question
- `creative-writing.html` — fill-in-the-blank story (words fly into the story after you submit)
- `auth.js` + `firebase-config.js` — Google login
- `desmond.html` + `tribute.js` — the Desmond tribute (rose pencil title, shared "send a flower" counter)
- `garden.js` — Desmond's Garden: visitors sign in and plant a flower with a message (stored in Firestore)
- `handwrite.js` — small section labels write themselves in cursive
- `settings.js` — the Settings menu (theme/dark mode, text size, effects, sign in/out) and the Privacy Policy. Visitors must agree to the policy the first time they open the site, and tick a checkbox before signing in (creating an account). Loaded in every page's `<head>`. The prompts just say **Agree** and link to the policy.
- `privacy.html` — the full Privacy Policy (about 20,000 words). To change it, edit this page, update its dates and version history, and bump `POLICY_VERSION` in `settings.js` so everyone is asked to agree again.
- `firestore.rules` — database rules; **needed for the flower counter** (paste into Firebase → Firestore → Rules → Publish)


## 🌐 URL

**Planned primary domain:** [https://fessyobserver.com](https://fessyobserver.com)

**Existing Netlify address:** [https://fessyobserverofficial.netlify.app](https://fessyobserverofficial.netlify.app) (keep available until the custom domain is verified).

### Custom-domain launch checklist

1. Connect this repository to the existing Netlify project using the `main` branch. Before PR #1 merges, publish the repository root (`.`); after merge, `netlify.toml` builds and publishes the isolated `dist` folder automatically.
2. In Netlify domain management, add `fessyobserver.com` and set it as the primary domain.
3. For standard Netlify networking with external Cloudflare DNS, use DNS-only records: `A @ → 75.2.60.5` and `CNAME www → fessyobserverofficial.netlify.app`. Confirm the exact targets shown in Netlify before changing conflicting records. Keep mail-related DNS records intact.
4. Wait for DNS verification and HTTPS provisioning. Test the root domain, the `www` redirect, and the lunch menu proxy.
5. The school’s existing Firebase browser configuration is restored and the project responds. A Firebase project administrator must add `fessyobserver.com` at Authentication → Settings → Authorized domains (retain the existing domains). Verify actual Google sign-in and Desmond’s Garden after deployment; do not share admin credentials.
6. Only after the custom domain works over HTTPS, add this host-specific redirect to `_redirects`, before the existing FLIK proxy rule, to move the old Netlify hostname to the primary domain:

```text
https://fessyobserverofficial.netlify.app/* https://fessyobserver.com/:splat 301!
```

The repository cannot register the custom domain or provision its TLS certificate on its own. Do not enable the old-host redirect before the custom domain is live.

## 📝 License

This project is for educational and personal use.

## 🌹 Desmond's Garden: removing a message

Visitors can remove their own flower. To remove anyone else's, open the Firebase console → Firestore Database → `tributes` → `desmond` → `garden`, find the message, and delete that document.


### School-day bulletin
- Today's breakfast (boarders), lunch (everyone), and dinner (boarders) are fetched from the school's FLIK menu through the existing `/flik-api/` proxy, using the school’s America/New_York date. The page refreshes on date rollover and handles closed days and failed requests.
- The weather proxy requests a fixed West Newton forecast from Open-Meteo, never visitor geolocation or account information. The campus calendar and varsity fixture lists are dated snapshots from the editor-supplied December 17, 2026 exports; check the linked official school calendars for changes. No raw calendar exports or individual schedules are published.
- Signed-in readers can move a preferred section to the top for their visit. The greeting and selection are not sent to providers or saved in an additional database.
- The original memorial photograph is referenced at `images/desmond.png` but is not in the current Git tree. The site displays a respectful text fallback until the approved original image is restored; do not substitute a generated portrait.
- On deploy, verify real menu responses for all three meal types, the weather proxy, Google sign-in (with the school's Firebase configuration), and the custom-domain HTTPS redirect.


### Repeatable pre-deployment verification
`netlify.toml` sets a dependency-free static build and publishes only runtime files into `dist`. The GitHub Actions Site verification workflow checks every page at four viewport sizes in light and dark modes, link integrity, FLIK/forecast response handling, date rollover, privacy consent, and a mocked Google sign-in and sign-out. It never modifies the live Firebase project or creates actual accounts.

Run locally:
```sh
sh .github/scripts/build-site.sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
python .github/scripts/verify-site.py dist
```

Live custom-domain and provider proxy verification remains a post-deployment step. The approved original memorial photo is still needed at `images/desmond.png`.
