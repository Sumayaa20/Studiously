/* Studiously app logic
   - Data lives in S (subjects, tasks, sessions) and C (flashcards).
   - If a server answers at /api/subjects, /api/tasks and /api/sessions, data syncs there;
     otherwise everything is saved in this browser (localStorage).
   - render() redraws every tab from the data. Change data, then call render(). */
{
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    T = ["subjects", "tasks", "sessions"];
  const ic = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    focus: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
    tasks:
      '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 11l2.5 2.5L16 8"/>',
    planner:
      '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    cards:
      '<rect x="6" y="3" width="14" height="18" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2"/>',
    subjects:
      '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M18 19v2"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  };
  const tabs = [
    ["home", "Home", "Home"],
    ["focus", "Focus", "Focus"],
    ["tasks", "Tasks", "Tasks"],
    ["planner", "Planner", "Plan"],
    ["cards", "Flashcards", "Cards"],
    ["subjects", "Subjects", "Subjects"],
    ["stats", "Stats", "Stats"],
  ];
  $("#nav").innerHTML =
    tabs
      .map(
        ([k, l, sh], i) =>
          `<a href="#${k}" data-v="${k}" class="${i > 3 ? "extra" : ""}"><svg viewBox="0 0 24 24">${ic[k]}</svg><span class="lg">${l}</span><span class="sh">${sh}</span></a>`,
      )
      .join("") +
    `<button type="button" id="more" aria-expanded="false" aria-controls="sheet"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg><span>More</span></button>`;
  $("#sheetL").innerHTML = tabs
    .slice(4)
    .map(
      ([k, l]) =>
        `<a href="#${k}" data-v="${k}"><svg viewBox="0 0 24 24">${ic[k]}</svg><span>${l}</span><svg class="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></a>`,
    )
    .join("");
  const sheet = (o) => {
    $("#sheet").classList.toggle("open", o);
    $("#scrim").classList.toggle("open", o);
    $("#more").setAttribute("aria-expanded", o);
  };
  $("#more").onclick = () => sheet(!$("#sheet").classList.contains("open"));
  $("#scrim").onclick = () => sheet(false);
  $("#sheetL").onclick = (e) => {
    if (e.target.closest("a")) sheet(false);
  };
  addEventListener("keydown", (e) => {
    if (e.key == "Escape") sheet(false);
  });

  let S = { subjects: [], tasks: [], sessions: [] },
    C = [],
    online = false,
    goal = 60;
  try {
    goal = +localStorage.getItem("studiously_goal") || 60;
  } catch (e) {}
  const uid = () => Date.now() + Math.floor(Math.random() * 1e4);
  const day = (d) => {
    d = d || new Date();
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  };
  const ago = (n) => {
    const x = new Date();
    x.setDate(x.getDate() - n);
    return day(x);
  };
  const pd = (k) => new Date(k + "T00:00");
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const col = (c) => (/^#[0-9a-f]{3,8}$/i.test(c) ? c : "#cccccc");
  const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
  const fmt = (k) =>
    pd(k).toLocaleDateString("en", { month: "short", day: "numeric" });
  async function api(m, p, b) {
    const r = await fetch("/api/" + p, {
      method: m,
      headers: { "Content-Type": "application/json" },
      body: b ? JSON.stringify(b) : undefined,
    });
    if (!r.ok) throw 0;
    return r.json();
  }
  const keep = () => {
    try {
      localStorage.setItem("studiously", JSON.stringify(S));
      localStorage.setItem("studiously_cards", JSON.stringify(C));
    } catch (e) {}
  };
  const seed = () => ({
    subjects: [
      { id: 1, name: "Biology", color: "#8aa894" },
      { id: 2, name: "Calculus", color: "#8e9bb3" },
      { id: 3, name: "History", color: "#c4a084" },
    ],
    tasks: [
      {
        id: 1,
        title: "Read chapter 4",
        subjectId: 1,
        due: ago(-1),
        done: false,
      },
      { id: 2, title: "Problem set 6", subjectId: 2, due: ago(2), done: false },
      { id: 3, title: "Essay outline", subjectId: 3, due: ago(-2), done: true },
      {
        id: 4,
        title: "Lab report draft",
        subjectId: 1,
        due: ago(-4),
        done: false,
      },
    ],
    sessions: [
      { id: 1, subjectId: 2, minutes: 50, day: ago(1) },
      { id: 2, subjectId: 1, minutes: 25, day: ago(2) },
      { id: 3, subjectId: 3, minutes: 40, day: ago(3) },
      { id: 4, subjectId: 2, minutes: 25, day: ago(0) },
      { id: 5, subjectId: 1, minutes: 45, day: ago(5) },
      { id: 6, subjectId: 3, minutes: 30, day: ago(9) },
      { id: 7, subjectId: 2, minutes: 60, day: ago(12) },
    ],
  });
  const seedC = () => [
    {
      id: 1,
      subjectId: 1,
      q: "What organelle makes ATP?",
      a: "The mitochondrion",
      known: false,
    },
    {
      id: 2,
      subjectId: 1,
      q: "What does DNA stand for?",
      a: "Deoxyribonucleic acid",
      known: false,
    },
    { id: 3, subjectId: 2, q: "Derivative of sin x", a: "cos x", known: false },
    { id: 4, subjectId: 2, q: "∫ 1/x dx", a: "ln|x| + C", known: false },
    {
      id: 5,
      subjectId: 3,
      q: "Year the Berlin Wall fell",
      a: "1989",
      known: false,
    },
  ];
  async function load() {
    try {
      for (const t of T) S[t] = await api("GET", t);
      online = true;
    } catch (e) {
      try {
        S = JSON.parse(localStorage.getItem("studiously")) || seed();
      } catch (_) {
        S = seed();
      }
    }
    try {
      C = JSON.parse(localStorage.getItem("studiously_cards")) || seedC();
    } catch (e) {
      C = seedC();
    }
  }
  async function add(t, o) {
    if (online) {
      try {
        o = await api("POST", t, o);
      } catch (e) {
        toast("Could not save");
        return;
      }
    } else o.id = uid();
    S[t].push(o);
    keep();
    render();
  }
  async function patch(t, id, o) {
    Object.assign(S[t].find((i) => i.id == id) || {}, o);
    if (online)
      try {
        await api("PATCH", t + "/" + id, o);
      } catch (e) {
        toast("Could not save");
      }
    keep();
    render();
  }
  async function del(t, id) {
    const snap = JSON.stringify([S, C]);
    if (online)
      try {
        await api("DELETE", t + "/" + id);
      } catch (e) {
        toast("Could not delete");
        return;
      }
    S[t] = S[t].filter((i) => i.id != id);
    if (t == "subjects") {
      S.tasks = S.tasks.filter((i) => i.subjectId != id);
      S.sessions = S.sessions.filter((i) => i.subjectId != id);
      C = C.filter((i) => i.subjectId != id);
    }
    keep();
    render();
    if (!online)
      toast(t == "subjects" ? "Subject deleted" : "Task deleted", () => {
        [S, C] = JSON.parse(snap);
        keep();
        render();
      });
  }
  function toast(m, undo) {
    const e = $("#toast");
    $("#toastM").textContent = m;
    e.classList.toggle("undo", !!undo);
    toast.u = undo;
    e.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => e.classList.remove("show"), undo ? 5000 : 2300);
  }
  $("#undo").onclick = () => {
    toast.u && toast.u();
    $("#toast").classList.remove("show");
  };
  const sub = (id) =>
    S.subjects.find((s) => s.id == id) || {
      name: "No subject",
      color: "#cccccc",
    };
  const tag = (s) =>
    `<span class="tag" style="background:${col(s.color)}33"><span class="sw" style="background:${col(s.color)}"></span>${esc(s.name)}</span>`;

  const show = (v) => {
    if (!tabs.some((t) => t[0] == v)) v = "home";
    $$(".view").forEach((e) => e.classList.toggle("on", e.id == "v-" + v));
    $$("#nav a,#sheetL a").forEach((a) =>
      a.classList.toggle("on", a.dataset.v == v),
    );
    $("#more").classList.toggle("on", tabs.findIndex((t) => t[0] == v) > 3);
    window.scrollTo(0, 0);
  };
  addEventListener("hashchange", () => show(location.hash.slice(1)));
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g) location.hash = g.dataset.go;
  });

  let tf = "open",
    tq = "",
    wOff = 0,
    deck = null,
    order = [],
    ci = 0,
    flipped = false;

  function render() {
    const opts = S.subjects
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`)
      .join("");
    for (const id of ["#tsub", "#ts"]) {
      const e = $(id),
        v = e.value;
      e.innerHTML = opts;
      if (v) e.value = v;
    }
    const by = {};
    S.sessions.forEach(
      (s) => (by[s.day] = (by[s.day] || 0) + (+s.minutes || 0)),
    );
    const td = by[day()] || 0,
      now = day();
    const wk = [...Array(7)].map((_, i) => {
      const k = ago(6 - i);
      return {
        k,
        l: pd(k).toLocaleDateString("en", { weekday: "short" }),
        m: by[k] || 0,
      };
    });
    const mx = Math.max(60, ...wk.map((w) => w.m)),
      tot = wk.reduce((a, w) => a + w.m, 0);
    let st = 0,
      i = td ? 0 : 1;
    while (by[ago(i)]) {
      st++;
      i++;
    }
    const open = S.tasks.filter((t) => !t.done);
    $("#streak").textContent = st;
    $("#wk").textContent = hm(tot);
    $("#open").textContent = open.length;
    $("#ncards").textContent = C.length;
    $("#bars").innerHTML = wk
      .map(
        (w, i) =>
          `<div class="bar ${i == 6 ? "today" : ""}" title="${w.m} min">${w.m ? w.m : ""}<i style="height:${(w.m / mx) * 100}%"></i>${w.l}</div>`,
      )
      .join("");
    const pct = Math.min(100, (td / goal) * 100);
    $("#gb").style.width = pct + "%";
    $("#gNow").innerHTML = `${td}<small> min</small>`;
    $("#gt").textContent = `${Math.round(pct)}% of ${goal} min`;
    $("#goalIn").value = goal;
    $("#msg").textContent = !td
      ? "Nothing logged yet today. One short session is enough to start the streak."
      : pct < 100
        ? `${goal - td} minutes left to reach today's goal.`
        : "Goal reached for today. Take a proper break.";
    const nS = S.sessions.filter((s) => s.day == now).length;
    $("#fsub").textContent =
      `${nS} session${nS == 1 ? "" : "s"} today · ${td >= goal ? "daily goal reached" : goal - td + " min to your goal"}`;
    const nx = [...open]
      .sort((a, b) => (a.due || "9").localeCompare(b.due || "9"))
      .slice(0, 5);
    $("#next").innerHTML = nx.length
      ? nx.map(taskRow).join("")
      : '<p class="empty">Nothing due. Enjoy it.</p>';
    const rs = [...S.sessions]
      .sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id)
      .slice(0, 5);
    $("#recent").innerHTML = rs.length
      ? rs
          .map(
            (s) =>
              `<div class="item">${tag(sub(s.subjectId))}<span class="tt"></span><span class="due">${s.day == now ? "Today" : fmt(s.day)}</span><b>${esc(s.minutes)} min</b></div>`,
          )
          .join("")
      : '<p class="empty">No sessions yet.</p>';
    const nT = S.sessions.filter((s) => s.day == now).length;
    $("#tcnt").innerHTML = nT
      ? "<i></i>".repeat(nT)
      : '<span class="due">None yet</span>';
    $("#tcount").textContent =
      `${open.length} to do · ${S.tasks.length - open.length} done`;
    const wEnd = ago(-7);
    let tk = S.tasks.filter(
      (t) =>
        tf == "all" ||
        (tf == "done"
          ? t.done
          : !t.done &&
            (tf == "open" ||
              (tf == "late" ? t.due && t.due < now : t.due && t.due <= wEnd))),
    );
    if (tq)
      tk = tk.filter((t) =>
        (t.title + " " + sub(t.subjectId).name).toLowerCase().includes(tq),
      );
    tk.sort(
      (a, b) => a.done - b.done || (a.due || "9").localeCompare(b.due || "9"),
    );
    $("#tlist").innerHTML = tk.length
      ? tk.map(taskRow).join("")
      : `<p class="empty">${tq ? "No tasks match your search." : "All clear here."}</p>`;
    const base = new Date();
    base.setDate(base.getDate() - ((base.getDay() + 6) % 7) + wOff * 7);
    const days = [...Array(7)].map((_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return day(d);
    });
    $("#wklabel").textContent =
      `${fmt(days[0])} – ${fmt(days[6])}${wOff == 0 ? " · this week" : ""}`;
    $("#week").innerHTML = days
      .map((k) => {
        const ts = S.tasks.filter((t) => t.due == k),
          m = by[k] || 0,
          d = pd(k);
        return `<div class="day ${k == now ? "today" : ""}"><h4>${d.toLocaleDateString("en", { weekday: "short" })}<b>${d.getDate()}</b></h4>${m ? `<span class="mins">${hm(m)} studied</span>` : ""}${ts.map((t) => `<div class="pt ${t.done ? "done" : ""}" data-ptog="${esc(t.id)}" title="Click to mark done"><span class="sw" style="background:${col(sub(t.subjectId).color)}"></span>${esc(t.title)}</div>`).join("")}<form data-pday="${k}"><input type="text" placeholder="+ Add task" aria-label="Add task on ${k}"></form></div>`;
      })
      .join("");
    $("#slist").innerHTML =
      S.subjects
        .map((s) => {
          const m = S.sessions
              .filter((x) => x.subjectId == s.id)
              .reduce((a, x) => a + (+x.minutes || 0), 0),
            n = S.tasks.filter((x) => x.subjectId == s.id && !x.done).length,
            c = C.filter((x) => x.subjectId == s.id).length;
          return `<div class="srow" style="--sc:${col(s.color)}"><span class="sw" style="background:${col(s.color)}"></span><b>${esc(s.name)}</b><span><strong>${hm(m)}</strong>studied</span><span><strong>${n}</strong>open tasks</span><span><strong>${c}</strong>cards</span><button class="x" type="button" data-ds="${esc(s.id)}" aria-label="Delete subject">×</button></div>`;
        })
        .join("") ||
      '<p class="empty" style="padding:20px">Add a subject to get started.</p>';
    const all = S.sessions.reduce((a, s) => a + (+s.minutes || 0), 0),
      l30 = [...Array(30)].reduce((a, _, i) => a + (by[ago(i)] || 0), 0),
      best = Math.max(0, ...Object.values(by));
    $("#sTot").textContent = hm(all);
    $("#sAvg").textContent = hm(Math.round(l30 / 30));
    $("#sBest").textContent = hm(best);
    $("#sDone").textContent = S.tasks.length - open.length;
    const per = S.subjects
        .map((s) => ({
          s,
          m: S.sessions
            .filter((x) => x.subjectId == s.id)
            .reduce((a, x) => a + (+x.minutes || 0), 0),
        }))
        .sort((a, b) => b.m - a.m),
      pm = Math.max(1, ...per.map((p) => p.m));
    $("#bysub").innerHTML = per.length
      ? per
          .map(
            (p) =>
              `<div class="hrow"><span>${esc(p.s.name)}</span><span class="tr"><i style="width:${(p.m / pm) * 100}%;background:${col(p.s.color)}"></i></span><span>${hm(p.m)}</span></div>`,
          )
          .join("")
      : '<p class="empty">No subjects yet.</p>';
    const start = new Date();
    start.setDate(start.getDate() - 83 - ((start.getDay() + 6) % 7));
    $("#hm").innerHTML = [...Array(84 + ((new Date().getDay() + 6) % 7) + 1)]
      .map((_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const k = day(d),
          m = by[k] || 0;
        const c = !m
          ? "var(--sf2)"
          : m < 20
            ? "color-mix(in srgb,var(--acc) 28%,var(--sf2))"
            : m < 45
              ? "color-mix(in srgb,var(--acc) 55%,var(--sf2))"
              : m < 90
                ? "var(--acc)"
                : "var(--c3)";
        return `<i style="background:${c}" title="${k}: ${m} min"></i>`;
      })
      .join("");
    renderCards();
  }
  function taskRow(t) {
    const s = sub(t.subjectId),
      now = day(),
      late = !t.done && t.due && t.due < now;
    return `<div class="item ${t.done ? "done" : ""}"><input class="chk" type="checkbox" ${t.done ? "checked" : ""} data-tog="${esc(t.id)}" aria-label="Mark done"><span class="tt">${esc(t.title)}</span>${tag(s)}${t.due ? `<span class="${late ? "late" : "due"}">${late ? "Overdue · " : ""}${t.due == now ? "Today" : fmt(t.due)}</span>` : ""}<button class="x" type="button" data-dt="${esc(t.id)}" aria-label="Delete task">×</button></div>`;
  }

  function renderCards() {
    const decks = S.subjects.filter((s) => C.some((c) => c.subjectId == s.id));
    if (deck == null || !S.subjects.some((s) => s.id == deck))
      deck = (decks[0] || S.subjects[0] || {}).id;
    $("#deck").innerHTML = S.subjects
      .map(
        (s) =>
          `<option value="${esc(s.id)}">${esc(s.name)} (${C.filter((c) => c.subjectId == s.id).length})</option>`,
      )
      .join("");
    if (deck != null) $("#deck").value = deck;
    const dc = C.filter((c) => c.subjectId == deck);
    order = order.filter((id) => dc.some((c) => c.id == id));
    dc.forEach((c) => {
      if (!order.includes(c.id)) order.push(c.id);
    });
    if (ci >= order.length) ci = 0;
    const c = C.find((x) => x.id == order[ci]);
    $("#cfront").textContent = c ? c.q : "No cards in this deck yet";
    $("#cback").textContent = c ? c.a : "Add one on the right";
    $("#flip").classList.toggle("on", flipped && !!c);
    const k = dc.filter((x) => x.known).length;
    $("#cprog").textContent = dc.length
      ? `Card ${ci + 1} of ${dc.length} · ${k} known`
      : "";
    $("#clist").innerHTML = dc.length
      ? dc
          .map(
            (x) =>
              `<div class="item"><span class="tt">${esc(x.q)}</span>${x.known ? '<span class="tag" style="color:var(--ok)">Known</span>' : ""}<button class="x" type="button" data-dc="${esc(x.id)}" aria-label="Delete card">×</button></div>`,
          )
          .join("")
      : '<p class="empty">Empty deck.</p>';
  }
  const nextCard = (known) => {
    const c = C.find((x) => x.id == order[ci]);
    if (!c) return;
    c.known = known;
    flipped = false;
    ci = (ci + 1) % order.length;
    keep();
    render();
  };
  $("#flip").onclick = () => {
    flipped = !flipped;
    $("#flip").classList.toggle("on", flipped);
  };
  $("#flip").onkeydown = (e) => {
    if (e.key == " " || e.key == "Enter") {
      e.preventDefault();
      $("#flip").onclick();
    }
  };
  $("#know").onclick = () => nextCard(true);
  $("#again").onclick = () => nextCard(false);
  $("#shuf").onclick = () => {
    order.sort(() => Math.random() - 0.5);
    ci = 0;
    flipped = false;
    renderCards();
  };
  $("#deck").onchange = (e) => {
    deck = +e.target.value || e.target.value;
    order = [];
    ci = 0;
    flipped = false;
    renderCards();
  };
  $("#cf").onsubmit = (e) => {
    e.preventDefault();
    if (deck == null) {
      toast("Add a subject first");
      return;
    }
    C.push({
      id: uid(),
      subjectId: deck,
      q: $("#cq").value.trim(),
      a: $("#ca").value.trim(),
      known: false,
    });
    e.target.reset();
    keep();
    render();
    toast("Card added");
  };

  const modes = {
    focus: ["Focus", () => +$("#tlen").value],
    short: ["Short break", () => 5],
    long: ["Long break", () => 15],
  };
  let mode = "focus",
    total = 1500,
    left = 1500,
    endAt = 0,
    iv = null;
  const paint = () => {
    const t =
      String(Math.floor(left / 60)).padStart(2, "0") +
      ":" +
      String(left % 60).padStart(2, "0");
    $("#clock").textContent = t;
    $("#miniT").textContent = t;
    $("#clockL").textContent = modes[mode][0];
    $("#miniL").textContent = modes[mode][0];
    $("#arc").style.strokeDashoffset = 590.6 * (1 - left / total);
    $("#arc").style.stroke = mode == "focus" ? "var(--acc)" : "var(--ink)";
    $("#mini").classList.toggle("show", !!iv);
    document.title = iv ? t + " · Studiously" : "Studiously";
  };
  function logIt(m) {
    if (m < 1) {
      toast("Study for at least a minute first");
      return;
    }
    if (!S.subjects.length) {
      toast("Add a subject first");
      return;
    }
    add("sessions", {
      subjectId: +$("#tsub").value || $("#tsub").value,
      minutes: m,
      day: day(),
    });
    toast(`Logged ${m} min of ${sub($("#tsub").value).name}`);
  }
  function reset() {
    clearInterval(iv);
    iv = null;
    $("#go").textContent = "Start";
    left = total = modes[mode][1]() * 60;
    paint();
  }
  function tick() {
    left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    paint();
    if (left <= 0) {
      const wasF = mode == "focus";
      if (wasF) logIt(Math.round(total / 60));
      else toast("Break over. Back to it.");
      mode = wasF ? "short" : "focus";
      $$("#tmode button").forEach((b) =>
        b.classList.toggle("on", b.dataset.m == mode),
      );
      reset();
    }
  }
  $("#go").onclick = () => {
    if (iv) {
      clearInterval(iv);
      iv = null;
      $("#go").textContent = "Resume";
      paint();
      return;
    }
    endAt = Date.now() + left * 1000;
    $("#go").textContent = "Pause";
    iv = setInterval(tick, 250);
    paint();
  };
  $("#rst").onclick = reset;
  $("#fin").onclick = () => {
    if (mode == "focus") logIt(Math.floor((total - left) / 60));
    reset();
  };
  $("#tlen").onchange = () => {
    if (!iv && mode == "focus") reset();
  };
  $("#tmode").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    mode = b.dataset.m;
    $$("#tmode button").forEach((x) => x.classList.toggle("on", x == b));
    reset();
  };
  $("#mini").onclick = () => (location.hash = "focus");

  $("#goalIn").onchange = (e) => {
    const v = parseInt(e.target.value);
    if (v > 0) {
      goal = v;
      try {
        localStorage.setItem("studiously_goal", v);
      } catch (_) {}
      render();
    }
  };
  $("#tfil").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    tf = b.dataset.f;
    $$("#tfil button").forEach((x) => x.classList.toggle("on", x == b));
    render();
  };
  $("#tq").oninput = (e) => {
    tq = e.target.value.trim().toLowerCase();
    render();
    $("#tq").focus();
  };
  $("#wprev").onclick = () => {
    wOff--;
    render();
  };
  $("#wnext").onclick = () => {
    wOff++;
    render();
  };
  $("#wnow").onclick = () => {
    wOff = 0;
    render();
  };
  $("#tf").onsubmit = (e) => {
    e.preventDefault();
    if (!S.subjects.length) {
      toast("Add a subject first");
      return;
    }
    add("tasks", {
      title: $("#tt").value.trim(),
      subjectId: +$("#ts").value || $("#ts").value,
      due: $("#td").value || null,
      done: false,
    });
    e.target.reset();
  };
  $("#sf").onsubmit = (e) => {
    e.preventDefault();
    add("subjects", { name: $("#sn").value.trim(), color: $("#sc").value });
    $("#sn").value = "";
  };
  document.addEventListener("submit", (e) => {
    const k = e.target.dataset.pday;
    if (!k) return;
    e.preventDefault();
    const v = e.target.querySelector("input").value.trim();
    if (!v) return;
    if (!S.subjects.length) {
      toast("Add a subject first");
      return;
    }
    add("tasks", {
      title: v,
      subjectId: S.subjects[0].id,
      due: k,
      done: false,
    });
  });
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-dt],[data-ds],[data-dc],[data-ptog]");
    if (!el) return;
    const d = el.dataset;
    if (d.dt) del("tasks", d.dt);
    if (d.ds) del("subjects", d.ds);
    if (d.dc) {
      C = C.filter((c) => c.id != d.dc);
      keep();
      render();
    }
    if (d.ptog) {
      const t = S.tasks.find((x) => x.id == d.ptog);
      if (t) {
        patch("tasks", t.id, { done: !t.done });
      }
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.dataset.tog) {
      patch("tasks", e.target.dataset.tog, { done: e.target.checked });
    }
  });
  const h = new Date().getHours();
  $("#hello").textContent =
    h < 12 ? "Good morning." : h < 18 ? "Good afternoon." : "Good evening.";
  $("#today").textContent = new Date().toLocaleDateString("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  show(location.hash.slice(1));
  load().then(() => {
    render();
    reset();
  });
}
