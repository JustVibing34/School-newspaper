"""Static link checks, 88 responsive page checks, and deterministic provider fixtures.

Never uses live Google accounts, real student data, or the deployed site.
Set BROWSER_EXECUTABLE only when using a preinstalled local Chromium binary.
"""
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import mimetypes
import os
import re
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else "dist").resolve()
ORIGIN = "http://observer.test/"
FIXED_DATE = datetime(2026, 12, 17, 17, 0, tzinfo=timezone.utc)
PAGES = sorted(ROOT.glob("*.html"))
VIEWPORTS = [(320, 740), (390, 844), (768, 1024), (1440, 900)]
THEMES = ["light", "dark"]
MODE = {"mode": "good", "auth": False}

def launch(playwright):
    executable = os.environ.get("BROWSER_EXECUTABLE")
    options = (
        {"executable_path": executable, "args": ["--no-sandbox", "--single-process", "--no-zygote"]}
        if executable else {}
    )
    return playwright.chromium.launch(**options)

class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.links = [], []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])

def static_checks():
    assert len(PAGES) >= 11, "Required publication pages missing"
    for asset in ("favicon.svg", "firebase-config.js", "_redirects", "index.html"):
        assert (ROOT / asset).is_file(), f"Missing deployment asset: {asset}"
    assert not (ROOT / ".github").exists(), "Development files leaked into publish directory"
    assert not (ROOT / "firestore.rules").exists(), "Rules file leaked into publish directory"
    routes = (ROOT / "_redirects").read_text().splitlines()
    assert any(line.startswith("https://fessyobserverofficial.netlify.app/*") and "https://fessyobserver.com/:splat" in line for line in routes)
    assert any(line.startswith("/flik-api/*") and "200" in line for line in routes)
    assert any(line.startswith("/weather-api/*") and "200" in line for line in routes)
    parsed = {}
    for file in PAGES:
        parser = PageLinks()
        parser.feed(file.read_text(encoding="utf-8"))
        assert len(set(parser.ids)) == len(parser.ids), f"Duplicate HTML ID: {file.name}"
        parsed[file.name] = parser
    for name, parser in parsed.items():
        for href in parser.links:
            u = urlsplit(href)
            if u.scheme or u.netloc:
                continue
            dest = unquote(u.path).lstrip("/") or name
            assert (ROOT / dest).is_file(), f"Broken relative link: {name}: {href}"
            if u.fragment and dest in parsed:
                assert unquote(u.fragment) in parsed[dest].ids, f"Broken fragment: {name}: {href}"
    print(f"Static link and build checks passed: {len(PAGES)} pages.", flush=True)

MOCK_APP = """
const apps=[];
export function initializeApp(config,name='[DEFAULT]') {
  const old=apps.find(a=>a.name===name); if(old)return old;
  const app={name,options:config}; apps.push(app); return app;
}
export function getApps(){return apps;}
"""
MOCK_AUTH = """
const auth={currentUser:null}; const observers=[];
export function getAuth(){return auth;}
export class GoogleAuthProvider {}
export function onAuthStateChanged(a,callback){observers.push(callback);queueMicrotask(()=>callback(a.currentUser));return ()=>{};}
export async function signInWithPopup(a){a.currentUser={uid:'fixture-reader',displayName:'Test Reader',email:'reader@example.invalid',photoURL:null};observers.forEach(f=>f(a.currentUser));return {user:a.currentUser};}
export async function signOut(a){a.currentUser=null;observers.forEach(f=>f(null));}
"""

def route(request):
    u = urlsplit(request.request.url)
    if u.netloc == "www.gstatic.com" and MODE["auth"]:
        modules = {"firebase-app.js": MOCK_APP, "firebase-auth.js": MOCK_AUTH}
        script = modules.get(u.path.rsplit("/", 1)[-1])
        if script:
            return request.fulfill(content_type="text/javascript", body=script, headers={"Access-Control-Allow-Origin": "*"})
    if u.netloc != "observer.test":
        return request.abort()
    if u.path.startswith("/flik-api/"):
        if MODE["mode"] == "fail":
            return request.fulfill(status=503, body="fixture unavailable")
        if MODE["mode"] == "empty":
            return request.fulfill(json={"days": []})
        match = re.search(r"(\d{4})/(\d{2})/(\d{2})", u.path)
        meal = u.path.split("/menu-type/")[1].split("/")[0]
        date = "-".join(match.groups())
        return request.fulfill(json={"days": [{"date": date, "menu_items": [
            {"is_station_header": True, "text": "Entrée"},
            {"food": {"name": meal.title() + " fixture", "rounded_nutrition_info": {"calories": 250}}}
        ]}]})
    if u.path.startswith("/weather-api/"):
        if MODE["mode"] == "fail":
            return request.fulfill(status=503, body="fixture unavailable")
        return request.fulfill(json={"current": {"temperature_2m": 39, "weather_code": 2, "apparent_temperature": 34},
                                     "daily": {"temperature_2m_max": [45], "temperature_2m_min": [29]}})
    file = (ROOT / unquote(u.path).lstrip("/")).resolve()
    if ROOT in file.parents and file.is_file():
        return request.fulfill(path=str(file), content_type=mimetypes.guess_type(str(file))[0] or "application/octet-stream")
    return request.fulfill(status=404, body="Not found")

def make_context(browser, width, height, theme, consent=True):
    context = browser.new_context(viewport={"width": width, "height": height},
                                  reduced_motion="reduce", timezone_id="America/Los_Angeles")
    context.add_init_script(f'try{{localStorage.setItem("fessy-settings", JSON.stringify({{theme:"{theme}",effects:false}}));' +
                             ('localStorage.setItem("fessy-privacy-consent",JSON.stringify({version:"2026-12-19"}));' if consent else '') + '}catch(e){}')
    context.route("**/*", route)
    return context

def verify_matrix():
    count = 0
    # One browser per combination: reliable even in single-process local environments.
    for width, height in VIEWPORTS:
        for theme in THEMES:
            with sync_playwright() as p:
                browser = launch(p)
                context = make_context(browser, width, height, theme)
                page = context.new_page()
                page.clock.set_fixed_time(FIXED_DATE)
                errors, missing = [], []
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("response", lambda r: missing.append(r.url.removeprefix(ORIGIN)) if r.status >= 400 and r.url.startswith(ORIGIN) else None)
                for file in PAGES:
                    errors.clear()
                    missing.clear()
                    page.goto(ORIGIN + file.name, wait_until="load")
                    page.wait_for_timeout(100)
                    label = f"{file.name} {width}px {theme}"
                    metrics = page.evaluate("""() => ({
                      theme:document.documentElement.dataset.theme,
                      width:document.documentElement.scrollWidth,
                      icon:!!document.querySelector('link[rel~="icon"]'),
                      clipped:[...document.querySelectorAll('main *')].filter(e=>{
                        const r=e.getBoundingClientRect();return r.width>0 && r.right>innerWidth+3 &&
                        getComputedStyle(e).position!=='absolute' &&
                        !e.closest('svg,.bg-lines,.petal-layer,.xw-scroll,.garden-scene,.photo-wrap,.rose-cluster')
                      }).slice(0,6).map(e=>e.tagName+'.'+e.className)
                    })""")
                    assert metrics["theme"] == theme, label + " theme"
                    assert metrics["width"] <= width + 2, label + " overflow"
                    assert not metrics["clipped"], label + str(metrics["clipped"])
                    assert metrics["icon"], label + " favicon"
                    assert not errors, label + str(errors)
                    assert not [r for r in missing if r != "images/desmond.png"], label + str(missing)
                    if "images/desmond.png" in missing:
                        assert page.locator(".photo-fallback").count(), label + " missing photo fallback"
                    if file.name == "index.html":
                        for meal in ("lunch", "breakfast", "dinner"):
                            page.locator(f'[data-meal="{meal}"]').get_by_text(meal.title() + " fixture").wait_for()
                        page.locator("#school-weather").get_by_text("39°F").wait_for()
                        assert page.locator("[data-school-events] li").count() > 0
                        assert page.locator("[data-sports-events] li").count() > 0
                        assert page.locator("#school-personal").is_hidden()
                    if file.name == "lunch.html":
                        page.get_by_text("Lunch fixture").wait_for()
                        previous = page.locator("#lunch-menu-date").inner_text()
                        page.locator("#lunch-prev").click()
                        assert page.locator("#lunch-menu-date").inner_text() != previous
                        page.locator("#lunch-today").click()
                        assert page.locator("#lunch-menu-date").inner_text() == previous
                    if file.name == "sports.html":
                        assert page.locator("[data-sport-offerings] article").count() == 3
                    count += 1
                    print("PASS", label, flush=True)
                browser.close()
    print(f"PASS {count}/{len(PAGES)*len(VIEWPORTS)*len(THEMES)} page/theme/viewport combinations.", flush=True)

def verify_interactions():
    with sync_playwright() as p:
        browser = launch(p)
        ctx = make_context(browser, 390, 844, "light", consent=False)
        page = ctx.new_page()
        page.clock.install(time=datetime(2026, 12, 18, 4, 59, 35, tzinfo=timezone.utc))
        MODE.update(mode="fail", auth=True)
        page.goto(ORIGIN + "index.html")
        page.get_by_role("button", name="Agree", exact=True).click()
        page.locator('[data-meal="lunch"]').get_by_text("Menu unavailable.", exact=False).wait_for()
        page.get_by_text("Weather is temporarily unavailable.").wait_for()
        MODE["mode"] = "empty"
        page.locator('[data-meal="lunch"]').get_by_role("button", name="Retry", exact=True).click()
        page.get_by_text("No lunch menu is posted for this day.").wait_for()
        MODE["mode"] = "good"
        page.clock.fast_forward(61000)
        page.wait_for_function("document.getElementById('school-day-date').textContent.startsWith('Friday, December 18')")
        page.locator('[data-meal="lunch"]').get_by_text("Lunch fixture").wait_for()
        assert page.locator('[data-meal="lunch"] [data-meal-source]').get_attribute("href").endswith("/2026-12-18")
        page.get_by_role("button", name="Retry weather").click()
        page.get_by_text("39°F").wait_for()
        page.get_by_role("button", name="Settings", exact=False).click()
        page.locator('fieldset[data-pref=theme] label:has(input[value=dark])').click()
        assert page.locator("html").get_attribute("data-theme") == "dark"
        page.get_by_role("button", name="Close settings").click()
        # Firebase SDK is a deterministic mock; no real account is created or authenticated.
        page.wait_for_function("window.FessyAuth.status === 'ready'")
        page.locator(".auth-btn").click()
        dialog = page.locator("dialog.fs-consent")
        assert dialog.locator("[data-go]").is_disabled()
        dialog.locator("[data-check]").check()
        dialog.locator("[data-go]").click()
        page.locator("#personal-title").get_by_text("Test", exact=False).wait_for()
        page.locator("#school-priority").select_option("athletics")
        assert page.locator("#sd-content > section").first.get_attribute("id") == "sd-athletics"
        page.locator(".auth-btn").click()
        page.locator(".auth-signout").click()
        assert page.locator("#school-personal").is_hidden()
        assert page.locator("#sd-content > section").first.get_attribute("id") == "sd-dining"
        browser.close()
    print("PASS policy consent, failed feeds, empty menu, retries, midnight rollover, theme change, mocked login consent, personalization and sign-out.", flush=True)

def verify_games():
    MODE.update(mode="good", auth=False)
    import json
    banks = json.loads(Path("games/banks.json").read_text())["data"]
    with sync_playwright() as p:
        browser = launch(p)
        ctx = make_context(browser, 390, 844, "light")
        page = ctx.new_page()
        page.clock.set_fixed_time(FIXED_DATE)
        errors, calls = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        def rank(route):
            body = route.request.post_data_json
            calls.append(body)
            assert route.request.headers["authorization"] == "Bearer fixture"
            route.fulfill(json={"position": int(body["action"] == "finish"), "leaders": [], "started": False})
        page.route("**/.netlify/functions/rank", rank)
        page.goto(ORIGIN+"games.html")
        frame = page.frame_locator("#puzzles")
        frame.locator("h1").wait_for()
        assert page.locator("#ranked").is_hidden() and not calls
        for width in (320,390,768,1440):
            page.set_viewport_size({"width":width, "height":844})
            for game in ("spelling-bee","sudoku","crossword","fessy-chess","where-at-fessy","wordle"):
                selector = f'[data-game="{game}"]'
                frame.locator(selector).evaluate("a=>a.click()")
                frame.locator(selector+"[aria-current]").wait_for()
                assert frame.locator("body").evaluate("b=>b.scrollWidth<=innerWidth+1"), (game,width)
        page.evaluate("""()=>{FessyAuth.user={uid:'fixture',getIdToken:async()=>'fixture'};
            dispatchEvent(new Event('fessy-auth'))}""")
        for game in ("wordle","spelling-bee","sudoku","crossword"):
            frame.locator(f'[data-game="{game}"]').evaluate("a=>a.click()")
            frame.locator(f'[data-game="{game}"][aria-current]').wait_for()
            practice = frame.locator("#puzzle-number").inner_text()
            page.locator("#ranked").click()
            page.locator("#practice").wait_for()
            index = page.evaluate("dailyGames.index",game)
            assert frame.locator("#puzzle-number").inner_text() != practice
            assert frame.locator("#reset").is_hidden()
            frame.locator("h1").click()
            if game == "wordle":
                words = [banks[game]["answers"][index]]
            elif game == "spelling-bee":
                words = banks[game][index]["words"][:5]
            else:
                example = banks[game][index]
                solution = example["solution"] if game=="sudoku" else "".join(example["rows"])
                frame.locator("body").evaluate("""(body, solution) => {
                  for (const [i,key] of [...solution].entries()) {
                    const cell = document.querySelector('[data-cell="'+i+'"]');
                    if(!cell || cell.classList.contains('given')) continue;
                    cell.click();
                    body.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
                  }
                }""",solution)
                words = []
            for word in words:
                page.keyboard.type(word)
                page.keyboard.press("Enter")
            page.get_by_text("Your rank today is #1.", exact=True).wait_for(timeout=6000)
            assert calls[-1]["game"] == game and calls[-1]["action"] == "finish"
            result = calls[-1]["result"]
            if words:
                assert result["words"] == words
                if game=="spelling-bee": assert result["attempts"] == 5
            else:
                assert result["grid"] == solution
            print("PASS ranked", game, flush=True)
            page.locator("#practice").click()
            page.locator("#practice").wait_for(state="hidden")
        page.evaluate("()=>{FessyAuth.user=null;dispatchEvent(new Event('fessy-auth'))}")
        page.locator("#standings").wait_for(state="hidden")
        assert not errors, errors
        browser.close()
        print("PASS 24 game layouts, guest isolation, four ranked games and sign-out with fixture API.",flush=True)

if __name__ == "__main__":
    static_checks()
    verify_matrix()
    verify_interactions()
    verify_games()
