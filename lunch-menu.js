/* Today's lunch menu, pulled live from the FLIK dining site
   (https://fessenden.flikisdining.com/menu/dining-hall/lunch).
   The FLIK API doesn't allow browsers on other sites to read it directly,
   so requests go through /flik-api/, a Netlify proxy set up in _redirects. */
(function () {
  const box = document.getElementById("lunch-menu");
  if (!box) return;

  const API = "/flik-api/weeks/school/dining-hall/menu-type/lunch/";
  const FLIK_PAGE = "https://fessenden.flikisdining.com/menu/dining-hall/lunch/";

  const label = document.getElementById("lunch-menu-date");
  const prev = document.getElementById("lunch-prev");
  const next = document.getElementById("lunch-next");
  const todayBtn = document.getElementById("lunch-today");
  const link = document.getElementById("lunch-menu-link");

  const weeks = {}; // cache: "YYYY-MM-DD" (any day in the request) -> promise of days[]
  let current = startOfDay(new Date());

  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  function loadWeek(d) {
    const key = iso(d);
    for (const k in weeks) {
      if (weeks[k].dates && weeks[k].dates.has(key)) return weeks[k].promise;
    }
    const url = API + d.getFullYear() + "/" + pad(d.getMonth() + 1) + "/" + pad(d.getDate()) + "/";
    const entry = { dates: null };
    entry.promise = fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        const days = data.days || [];
        entry.dates = new Set(days.map(function (x) { return x.date; }));
        return days;
      })
      .catch(function (err) {
        delete weeks[key];
        throw err;
      });
    weeks[key] = entry;
    return entry.promise;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function showMessage(text, withLink) {
    box.replaceChildren();
    const p = el("p", "lunch-menu-msg", text);
    if (withLink) {
      p.append(" ");
      const a = el("a", "red", "See the menu on FLIK →");
      a.href = FLIK_PAGE + iso(current);
      a.target = "_blank";
      a.rel = "noopener";
      p.append(a);
    }
    box.append(p);
  }

  // Group items under their station header ("Entree", "Sides", ...).
  function stations(items) {
    const groups = [];
    let group = null;
    items.forEach(function (it) {
      if (it.is_section_title || it.is_station_header) {
        group = { title: (it.text || "").trim() || "Menu", foods: [] };
        groups.push(group);
        return;
      }
      const name = it.food && it.food.name ? it.food.name.trim() : (it.text || "").trim();
      if (!name) return;
      if (!group) { group = { title: "Menu", foods: [] }; groups.push(group); }
      const cal = it.food && it.food.rounded_nutrition_info ? it.food.rounded_nutrition_info.calories : null;
      group.foods.push({ name: name, cal: cal });
    });
    return groups.filter(function (g) { return g.foods.length; });
  }

  function render(day) {
    const groups = day ? stations(day.menu_items || []) : [];
    if (!groups.length) {
      showMessage("No lunch menu is posted for this day.", false);
      return;
    }
    box.replaceChildren();
    groups.forEach(function (g, i) {
      const card = el("article", "story lunch-station");
      const head = el("span", "mono");
      head.append(el("span", "num", pad(i + 1)), g.title);
      card.append(head);
      const ul = el("ul", "lunch-foods");
      g.foods.forEach(function (f) {
        const li = el("li");
        li.append(el("span", "lunch-food", f.name));
        if (f.cal != null) li.append(el("span", "mono lunch-cal", Math.round(f.cal) + " cal"));
        ul.append(li);
      });
      card.append(ul);
      box.append(card);
    });
  }

  function show() {
    const key = iso(current);
    label.textContent = current.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    link.href = FLIK_PAGE + key;
    todayBtn.hidden = key === iso(startOfDay(new Date()));
    showMessage("Loading the menu…", false);
    const asked = key;
    loadWeek(current)
      .then(function (days) {
        if (iso(current) !== asked) return; // user moved on
        render(days.find(function (d) { return d.date === asked; }));
      })
      .catch(function () {
        if (iso(current) !== asked) return;
        showMessage("Couldn't load the menu right now.", true);
      });
  }

  function move(n) {
    current = new Date(current.getFullYear(), current.getMonth(), current.getDate() + n);
    show();
  }

  prev.addEventListener("click", function () { move(-1); });
  next.addEventListener("click", function () { move(1); });
  todayBtn.addEventListener("click", function () { current = startOfDay(new Date()); show(); });

  show();
})();
