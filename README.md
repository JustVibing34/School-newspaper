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

## 🔐 Google login

Login uses Firebase (free tier is plenty). Until `firebase-config.js` is filled in, the site works normally and the login button says it isn't set up yet.

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and create a project.
2. **Build → Authentication → Get started → Sign-in method → Google → Enable.**
3. **Authentication → Settings → Authorized domains** → add `fessyobserverofficial.netlify.app` (`localhost` is already there for testing).
4. **Project settings (gear) → Your apps → Web (`</>`)** → register an app, then copy `apiKey`, `authDomain`, `projectId`, `appId` into `firebase-config.js`.
5. Deploy to Netlify. (Sign-in doesn't work when opening the HTML files directly from your computer; use the website or a local server.)

The Firebase config values are meant to be public.

## 🌐 URL

```text
fessyobserverofficial.netlify.app
```

## 📝 License

This project is for educational and personal use.

## 🌹 Desmond's Garden: removing a message

Visitors can remove their own flower. To remove anyone else's, open the Firebase console → Firestore Database → `tributes` → `desmond` → `garden`, find the message, and delete that document.
