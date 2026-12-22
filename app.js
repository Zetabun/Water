import {
  areas,
  shop,
  paths,
  pearlTree,
  research,
  branches,
  projects,
  towns,
  thresholds,
  tierCost,
  labels,
  relics,
  rewards,
  routes,
  boatParts,
  fossils,
  flowers,
  pairs,
  minerals,
  fmt,
  clock,
  iconFor,
  raw,
} from "./data.js";
import * as G from "./game.js";
import { icon, crop, picture, atlas, mineScreen, activityArt } from "./art.js";
const $ = (q) => document.querySelector(q);
const hud = $("#hud"),
  panel = $("#panel"),
  nav = $("nav"),
  view = $("#view"),
  play = $("#play"),
  title = $("#title"),
  meter = $("#meter"),
  over = $("#over"),
  dialog = $("#dialog"),
  sheet = $("#sheet"),
  canvas = $("#mine"),
  mine = mineScreen(canvas);
const key = "aquifer.water.v1";
let s = G.fresh(),
  notice = "",
  noticeTime = 0,
  lastSave = 0,
  dirty = true;
let page = "Mine",
  tab = 0,
  group = 0,
  sel = 0,
  cell = 11,
  modal = "",
  amount = 0.4,
  report = "",
  frameTime = 0,
  lastUI = 0,
  held = -1,
  nextPick = 0,
  autopick = false,
  keyboard = 19,
  returnPage = "",
  saving = true,
  sfx = null,
  seenTown = 0,
  spaceHeld = false;
const names = ["Mine", "Forge", "Surface", "Lab", "Relics"];
const parent = () =>
  ["River", "Gardens", "Fossils", "Shrine"].includes(page)
    ? "Surface"
    : page === "Guide"
      ? "Mine"
      : page;
const paint = (el, str) => {
  if (el._html !== str) {
    el._html = str;
    el.innerHTML = str;
  }
};
const action = (id, content, cl = "", hint = "") =>
  `<button type="button" data-act="${id}" class="${cl}" ${hint ? 'aria-label="' + hint + '"' : ""}>${content}</button>`;
const btn = (id, str, cl = "") => action(id, str, "btn " + cl);
const bar = (n, max = 1) =>
  `<div class="progress"><i style="width:${Math.max(0, Math.min(100, (n / max) * 100))}%"></i></div>`;
const text = (str, cl = "") => `<div class="${cl}">${str}</div>`;
const line = (a, b = "", cl = "barrow") =>
  text(`<span>${a}</span><span>${b}</span>`, cl);
const row = (img, head, sub, control = "") =>
  text(
    (img?.startsWith("<") ? img : img ? icon(img) : "") +
      text(`<b>${head}</b><small>${sub}</small>`, "fill") +
      control,
    "row",
  );
const rows = (arr) => text(arr.join(""), "rows");
const note = (t) => text(t, "lock");
const summary = (name, item) => line(name, item, "line box");
const sceneTitle = (name) =>
  line(
    name,
    action("go:" + parent(), icon(parent().toLowerCase()) + parent(), "green"),
    "line box",
  );
const toggler = (id, val) =>
  btn(id, val ? "On" : "Off", val ? "mint" : "ghost");
const tabs = (arr, selected = tab, act = "tab", extra = "") =>
  text(
    arr
      .map((a, i) => action(act + ":" + i, a, selected === i ? "on" : ""))
      .join("") + extra,
    "tabs",
  );
const card = (id, a, b = "", cl = "") =>
  action(id, text(a + (b ? "<small>" + b + "</small>" : "")), cl);
const slot = (id, img, on = false, owned = false, locked = false, desc = "") =>
  action(
    id,
    (img.startsWith("<") ? img : icon(img)) +
      (owned ? "<em>✓</em>" : locked ? "<em>?</em>" : ""),
    "slot" +
      (on ? " mark" : "") +
      (owned ? " owned" : "") +
      (locked ? " locked" : ""),
    desc,
  );
const lock = (req) => note(req) + btn("go:Mine", "Return to mine", "mint wide");
const price = (act, res, cost, can) =>
  action(
    act,
    icon(res) + fmt(cost),
    "price " + (can ? "" : "dim"),
    fmt(cost) + " " + labels[res],
  );
const caption = (m) => text(m, "center copy");
const mini = (str) => text(str, "sub");
const time = () => performance.now();
const on = () => {
  dirty = true;
};
function toast(str, ms = 2200) {
  notice = str;
  noticeTime = time() + ms;
  if (dialog.open) {
    const el = $("#dialogMessage");
    if (el) el.textContent = str;
  } else {
    $("#toast").textContent = str;
    $("#toast").classList.add("show");
  }
}
function tone(f = 440, len = 0.09, v = 0.025, type = "square", end = f * 0.6) {
  if (!s.sound || !sfx || sfx.state !== "running") return;
  const o = sfx.createOscillator(),
    g = sfx.createGain(),
    t = sfx.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.00001, t + len);
  o.connect(g).connect(sfx.destination);
  o.start();
  o.stop(t + len);
}
function enableAudio() {
  if (!s.sound) return;
  try {
    if (!sfx && window.AudioContext) sfx = new AudioContext();
    if (sfx?.state === "suspended") sfx.resume();
  } catch {}
}
function chime() {
  tone(530, 0.15, 0.023, "sine", 780);
  setTimeout(() => tone(920, 0.2, 0.032, "sine", 1250), 90);
}
function stop() {
  held = -1;
  spaceHeld = false;
  autopick = false;
  mine.select(-1);
}
function go(to) {
  stop();
  aiming = false;
  notice = "";
  $("#toast").classList.remove("show");
  if (dialog.open) dialog.close();
  modal = "";
  page = to;
  tab = 0;
  group = 0;
  sel = 0;
  cell = to === "Fossils" ? 15 : 11;
  if (page === "Guide") sel = s.region * 5;
  if (page === "Relics") sel = s.found[0] ?? 0;
  if (page === "Surface") sel = Math.min(7, Math.max(0, G.town(s) - 1));
  if (page === "Lab") sel = Math.min(3, s.lab[0]);
  if (page === "Shrine") {
    tab = s.earned ? 0 : 1;
    sel = Math.min(3, s.paths[0]);
  }
  panel.scrollTop = 0;
  on();
}
function pop(name) {
  stop();
  modal = name;
  notice = "";
  sheet._html = null;
  $("#toast").classList.remove("show");
  dialog.className = name === "chest" ? "chest" : "";
  showDialog();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  on();
}
function close() {
  modal = "";
  dialog.close();
  on();
}
function resources() {
  const items = [
    ["stone", s.stone],
    ["copper", s.copper],
    ["steel", s.steel],
    ["gems", s.gems],
  ];
  if (s.region > 4) items[1] = [raw(s.region), s[raw(s.region)]];
  paint(
    hud,
    items
      .map(([k, n]) =>
        action(
          "bag",
          icon(k) + fmt(n),
          "resource " + (n > 9999 ? "long" : ""),
          labels[k] + " " + fmt(n),
        ),
      )
      .join("") + action("settings", icon("settings"), "resource", "Settings"),
  );
  paint(
    nav,
    names
      .map((n) =>
        action(
          "go:" + n,
          icon(n.toLowerCase()) + n,
          (n === parent() ? "on " : "") +
            ((n === "Mine" && G.atGate(s)) || (n === "Surface" && s.earned)
              ? "dot"
              : ""),
        ),
      )
      .join(""),
  );
}
function mineUI() {
  let a = areas[s.region],
    b = G.band(s),
    at = G.atGate(s);
  let highlight = at
    ? "Gate " + s.depth
    : s.region !== b
      ? "Return"
      : "D." + s.depth;
  paint(
    title,
    text(
      action("depth", a[0]) +
        action("guide", icon("book"), "", "Mineral field guide") +
        action("depth", highlight, "green"),
      "line",
    ) + bar(s.done, G.quota(s)),
  );
  let msg =
    s.total < 1
      ? "Tap a blue crack • hold to mine"
      : s.total < 5
        ? "Slide to target another rock"
        : s.stone >= 8 && !s.u.tip && s.stone < 30
          ? "Upgrade your tip below"
          : at
            ? "Gate " + s.depth + " • " + (G.canGate(s) ? "Open" : "View needs")
            : s.region !== b
              ? "Return to depth " + s.depth
              : s.u.crank === 0 && s.stone >= 30
                ? "Build your drill"
                : s.cap < G.tank(s).cap
                  ? "Expand tank"
                  : s.parked
                    ? "Drills parked"
                    : s.left > 0
                      ? rewards[s.timed][0] + " " + clock(s.left)
                      : "";
  let jump =
    at || s.region !== b
      ? "depth"
      : s.u.crank === 0 && s.stone >= 30
        ? "tab:1"
        : s.stone >= 8 && !s.u.tip && s.stone < 30
          ? "tab:0"
          : s.cap < G.tank(s).cap
            ? "tab:2"
            : "depth";
  paint(
    over,
    (msg ? action(jump, msg, "hint") : "") +
      (s.chests.length
        ? action("chest", icon("chest"), "floatChest new", "Open Drift Chest")
        : "") +
      (s.depth >= 15 ? action("abilities", "Skill", "floating") : ""),
  );
  const n = s.shells.reduce((a, b) => a + b, 0);
  paint(
    meter,
    text(
      icon("water") +
        action(
          "depth",
          line(fmt(s.water) + " / " + fmt(s.cap) + " L") + bar(s.water, s.cap),
          "fill",
        ) +
        action("release", icon("shell") + n, "inline") +
        btn(
          G.canGate(s) ? "depth" : "release",
          G.canGate(s) ? "Gate" : "Release",
          "mint",
        ),
      "meter",
    ),
  );
  const arr = [];
  let t = G.tank(s);
  if (tab === 2 && t.cap > s.cap)
    arr.push(
      row(
        "water",
        fmt(t.cap) + " L tank",
        "Keep your stored water",
        price("tank", t.res, t.cost, s[t.res] >= t.cost),
      ),
    );
  if (tab === 1 && G.drills(s))
    arr.push(
      row(
        "drill",
        G.drills(s) + " working drills",
        G.drillPower(s) +
          " per hit • " +
          ["Balanced", "Wet", "Ore", "Shells", "Weak"][s.routeDrill],
        btn("control", "Tune", "ghost"),
      ),
    );
  for (let [i, it] of shop[tab].entries()) {
    const q = G.quote(s, it);
    let txt = it[1] + (it[7] && q.lv ? " " + q.lv : "");
    let control = q.full
      ? text("Built", "green")
      : s.depth < it[6]
        ? action("depth", "D." + it[6], "price dim")
        : price("buy:" + i, q.res, q.cost, !q.reason);
    arr.push(row(it[3], txt, it[2], control));
  }
  const quick = action("quick", icon("chest"), "end", "Activities and boosts");
  return (
    tabs(["Tools", "Drills", "Water"], tab, "tab", quick) +
    rows(arr) +
    btn("depth", "Gate requirements", "wide ghost")
  );
}
function forgeUI() {
  let q = s.queue[0],
    unlocked = s.depth > 25;
  let rank = s.temper + 1,
    mat = rank <= 8 ? raw(rank + 4) : null;
  let scene =
    sceneTitle("Stoneworks") +
    picture(
      "Forge",
      174,
      744,
      '<i class="shine" style="top:48%;left:50%"></i>',
    );
  let info = text(
    line(
      icon("steel") +
        " " +
        (q ? (q.metal === "bar" ? "Copper bar" : "Iron bar") : "Furnace idle"),
      q ? q.total - q.n + " / " + q.total : "",
    ) +
      bar(q ? q.total - q.n + q.time / 3 : 0, q?.total || 1) +
      line("4 ore per bar", s.extra[4] ? "Hot forge" : "3s base time"),
    "box",
  );
  let body = "";
  if (!unlocked) body = lock("Open gate 25 to fire the forge.");
  else if (tab === 0)
    body = rows(
      ["bar", "steel"].map((m, i) =>
        row(
          i ? "ingot" : "bar",
          i ? "Iron bar" : "Copper bar",
          fmt(i ? s.iron : s.copper) + " ore • " + fmt(s[m]) + " bars",
          btn("smelt:" + m, "Queue"),
        ),
      ),
    );
  else if (tab === 1)
    body = rows(
      ["Copper", "Iron"].map((m, i) =>
        row(
          "pick",
          m + " tools",
          "Triple base damage",
          s.grade > i
            ? text("Owned", "green")
            : price(
                "grade:" + i,
                i ? "steel" : "bar",
                i ? 12 : 8,
                s.grade === i && (i ? s.steel >= 12 : s.bar >= 8),
              ),
        ),
      ),
    );
  else
    body =
      (s.queue.length
        ? rows(
            s.queue.map((x, i) =>
              row(
                x.metal,
                labels[x.metal],
                x.n + " remaining",
                btn("cancel:" + i, "Refund", "ghost"),
              ),
            ),
          )
        : note("Queue ore in Smelt.")) +
      (G.has(s, 4, 0)
        ? line(
            "Auto forge",
            toggler("toggle:autoForge", s.autoForge),
            "box line",
          )
        : "");
  if (tab === 1 && G.band(s) >= 5 && mat)
    body += rows([
      row(
        "hammer",
        "Deep tools " + rank,
        "+4 all damage • 5 gems and 100 " + labels[mat],
        btn("temper", "Temper", rank + 4 > G.band(s) ? "dim" : ""),
      ),
    ]);
  return scene + info + tabs(["Smelt", "Tools", "Queue"]) + body;
}
function surfaceUI() {
  let n = G.town(s),
    gate = thresholds[n],
    pr = projects[sel];
  let map = picture(
    "Surface",
    172,
    758,
    (n > 0 ? action("go:River", "", "hot", "River expeditions") : "") +
      (n > 0 ? '<i class="shine" style="left:26%;top:63%"></i>' : ""),
    !n ? "filter:sepia(1) brightness(.58)" : n < 3 ? "filter:saturate(.7)" : "",
  );
  if (n >= 4)
    map = map.replace(
      "</div>",
      crop(
        "Surface",
        48,
        376,
        280,
        184,
        "position:absolute;right:7%;top:4%;width:31.56%;clip-path:polygon(0 48%,9% 44%,25% 18%,25% 2%,40% 2%,40% 11%,66% 11%,81% 41%,100% 41%,100% 100%,67% 100%,67% 94%,8% 94%,8% 50%)",
      ) + "</div>",
    );
  let info = text(
    line(
      icon("water") + " Water delivered",
      fmt(s.sent) + (gate ? " / " + fmt(gate) : "") + " L",
    ) +
      bar(s.sent, gate || s.sent) +
      line(
        gate && s.sent >= gate ? "Explore deeper" : "Next unlock",
        towns[n] || "Restored",
      ),
    "box",
  );
  let body = "";
  if (!n) body = lock("Open gate 10 to restore the Spring.");
  else if (!tab) {
    body =
      text(
        line(
          action("district:-1", "<"),
          towns[sel] +
            "  " +
            (sel + 1) +
            "/" +
            n +
            "  " +
            action("district:1", ">"),
          "line",
        ),
        "box",
      ) +
      caption(
        !s.buildings[sel]
          ? "First project is free"
          : fmt(s.bundles) + " bundles stored",
      ) +
      rows(
        pr.map(([a, b], j) =>
          row(
            [
              ["gear"],
              ["leaf", "tree"],
              ["fish", "pier"],
              ["tree", "hammer"],
              ["forge", "notes"],
              ["water", "tree"],
              ["pier", "gear"],
              ["crate", "lens"],
            ][sel][j],
            a,
            b,
            G.has(s, sel, j)
              ? text("Built", "green")
              : btn("project:" + j, s.buildings[sel] ? "5 bundles" : "Build"),
          ),
        ),
      );
  } else if (tab === 1)
    body = rows([
      row(
        "water",
        "Irrigation pool",
        fmt(s.pool) + " L available",
        btn("go:Mine", "Mine"),
      ),
      row(
        "leaf",
        "Meadow orders",
        s.buildings[1]
          ? fmt(s.bundles) + " bundles • 25 L / 2m"
          : "Build at the meadow",
        toggler("toggle:orderOn", s.orderOn),
      ),
      row(
        "tray",
        "Auto tank",
        "Expand when funded",
        toggler("toggle:autotank", s.autotank),
      ),
    ]);
  else body = caption("Keep working while you mine");
  const shortcuts = rows(
    [
      ["River", "sail", "River expeditions", n >= 1, s.trips + " trips"],
      ["Gardens", "leaf", "Water gardens", n >= 2, s.harvest + " crops"],
      [
        "Fossils",
        "bone",
        "Fossil workshop",
        n >= 3 && s.record >= 50,
        s.digs + " digs",
      ],
      [
        "Shrine",
        "pearls",
        "Pearl shrine",
        s.record >= 100,
        s.pearls + " pearls",
      ],
    ].map(([id, ic, a, open, b], i) =>
      row(
        ic,
        a,
        open ? b : ["Spring", "Meadow", "Gate 50", "Gate 100"][i],
        btn("go:" + id, open ? "Visit" : "View", open ? "" : "ghost"),
      ),
    ),
  );
  return (
    sceneTitle("Willow Pond") +
    map +
    info +
    tabs(["Projects", "Irrigation", "Activities"]) +
    body +
    (tab === 2 ? shortcuts : "")
  );
}
function labUI() {
  const lv = s.lab[tab],
    data = research[tab][sel],
    cost = tierCost[sel],
    names = ["Water", "Rocks", "Tech", "Life"];
  const icons = [
    ["rock", "spring", "valve", "power"],
    ["lens", "gem", "split", "soft"],
    ["drill", "gear", "power", "forge"],
    ["leaf", "tray", "flower", "lily"],
  ];
  let content = text(
    icons[tab]
      .map((ic, j) =>
        slot("select:" + j, ic, j === sel, j < lv, j > lv, research[tab][j][0]),
      )
      .join(""),
    "nodes track",
  );
  return (
    sceneTitle("Pond research") +
    picture("Lab", 174, 451) +
    summary(
      icon("samples") + " " + s.samples + " samples",
      lv + " / 4 learned",
    ) +
    tabs(names) +
    content +
    text(row(icons[tab][sel], data[0], data[1]), "desc") +
    (s.record < 50
      ? lock("Open gate 50 to unlock research.")
      : summary(
          icon("samples") + " " + cost + (cost === 1 ? " sample" : " samples"),
          btn(
            "research",
            sel < lv ? "Learned" : sel > lv ? "Locked" : "Research",
            sel !== lv ? "dim" : "",
          ),
        ))
  );
}
const relicIcons = [
  "float",
  "split",
  "crown",
  "aqua",
  "gear",
  "shell",
  "gem",
  "lens",
  "rock",
  "notes",
];
function relicUI() {
  const full = s.equip.length >= 2 + (s.paths[2] ? 1 : 0),
    has = s.found.includes(sel),
    eq = s.equip.includes(sel);
  const tops = [0, 1, 2]
    .slice(0, 2 + (s.paths[2] ? 1 : 0))
    .map((_, j) =>
      action(
        "equipped:" + j,
        s.equip[j] != null ? icon(relicIcons[s.equip[j]]) : "+",
        "plinth",
      ),
    )
    .join("");
  let wall = picture(
    "Relics",
    168,
    563,
    '<div class="pedestals">' + tops + "</div>",
  );
  const slots = text(
    relics
      .map(([a], i) =>
        slot(
          "select:" + i,
          s.found.includes(i) ? relicIcons[i] : "question",
          sel === i,
          s.equip.includes(i),
          false,
          a,
        ),
      )
      .join(""),
    "nodes",
  );
  let content =
    slots +
    text(
      row(
        has ? relicIcons[sel] : "question",
        has
          ? relics[sel][0] + " " + (s.levels[sel] ? "+" + s.levels[sel] : "")
          : "Lost relic",
        has ? relics[sel][1] : "Craft with 10 fragments",
        tab === 2 || !has
          ? btn("craft", has ? "Improve" : "Craft")
          : btn("equip", eq ? "Remove" : full ? "Swap" : "Equip"),
      ),
      "desc",
    );
  if (tab === 1)
    content =
      rows(
        ["The tide", "The machine", "The deep"].map((a, j) =>
          row(
            ["float", "gear", "gem"][j],
            a,
            "Own three, equip two",
            text(
              G.setActive(s, j)
                ? "Active"
                : s.found.filter((i) => Math.floor(i / 3) === j).length +
                    " / 3",
              "green",
            ),
          ),
        ),
      ) + caption("Each active set gives +10% mining water.");
  return (
    sceneTitle("Ancient vault") +
    wall +
    summary(
      "Equipped " + s.equip.length + "/" + (s.paths[2] ? 3 : 2),
      icon("fragments") + " " + s.fragments + " fragments",
    ) +
    tabs(["Collection", "Sets", "Craft"]) +
    (s.record >= 50
      ? content +
        (tab === 2 ? caption("10 fragments to craft • 20 to improve") : "")
      : lock("Find your first relic at gate 50."))
  );
}

function riverUI() {
  let duration = routes[s.route][1];
  const buoy =
    s.sailing && G.town(s) && s.buoys < 3 && s.boat >= (duration * s.buoys) / 3;
  const spot = (
    s.route === 1
      ? [
          [56, 52],
          [69, 45],
          [78, 37],
        ]
      : [
          [34, 51],
          [26, 45],
          [19, 34],
        ]
  )[s.buoys];
  let body = rows(
    routes.map(([a, sec, notes], i) =>
      row(
        ["wave", "crate", "gem"][i],
        a,
        Math.round(sec / 60) + " min   " + ["2 notes", "Salvage", "Sample"][i],
        btn(
          "sail:" + i,
          i === s.route && s.sailing ? "Sailing" : "Sail",
          s.route === i && s.sailing ? "mint" : "",
        ),
      ),
    ),
  );
  if (tab === 1)
    body = rows(
      boatParts.map(([a, n, desc], j) =>
        row(
          ["power", "sail", "notes", "pier"][j],
          a,
          desc,
          s.parts > j
            ? text("Fitted", "green")
            : price("boat:" + j, "notes", n, s.parts === j && s.notes >= n),
        ),
      ),
    );
  if (tab === 2)
    body = rows([
      row("notes", "Survey log", s.trips + " trips • " + s.notes + " notes"),
      row("crate", "Salvage", s.salvage + "/3 toward a relic fragment"),
      row(
        "lens",
        "Brass compass",
        s.charts >= 6
          ? "Mark wet pockets every 40 breaks"
          : "Chart six landmarks",
      ),
    ]);
  const map = picture(
    "River",
    172,
    758,
    action("sail:0", "", "hot left", "Take the main channel") +
      action("sail:1", "", "hot right", "Explore the mud banks") +
      (buoy
        ? '<span class="buoy" style="left:' +
          spot[0] +
          "%;top:" +
          spot[1] +
          '%">' +
          action("steer", "»", "", "Steer through buoy") +
          "</span>"
        : "") +
      (s.sailing
        ? '<i class="shine" style="left:' +
          (s.route === 1
            ? 52 + (30 * s.boat) / duration
            : 48 - (26 * s.boat) / duration) +
          "%;top:" +
          (56 - (25 * s.boat) / duration) +
          '%"></i>'
        : ""),
  );
  return (
    sceneTitle("River expeditions") +
    map +
    text(
      line(icon("notes") + " Willow Fork", s.charts + "/6 charted") +
        bar(s.sailing ? s.boat / duration : s.charts / 6) +
        line(
          s.notes +
            " notes  " +
            (s.sailing ? clock((duration - s.boat) / G.boatSpeed(s)) : ""),
          "Auto pilot " + toggler("toggle:autoBoat", s.autoBoat),
        ),
      "box",
    ) +
    tabs(["Map", "Boat", "Finds"]) +
    (G.town(s)
      ? (tab === 0 ? caption("Tap » to steer • " + s.buoys + "/3 buoys") : "") +
        body
      : lock("Restore the Spring at gate 10."))
  );
}
const flowerIcon = ["flower", "leaf", "tree", "lily", "leaf", "flower", "lily"];
function gardenUI() {
  let id = pairs.findIndex(
      ([a, b]) => s.plants.includes(a) && s.plants.includes(b),
    ),
    net = G.irrigated(s);
  let connected = net.has(2) && net.has(7),
    available = (i) =>
      i < 2 || (i === 2 && s.harvest >= 6) || (i >= 3 && s.breeds[i - 3] >= 3);
  let body =
    text(
      icon(flowerIcon[s.plants[0]]) +
        " + " +
        icon(flowerIcon[s.plants[1]]) +
        " → " +
        icon(id < 0 ? "question" : flowerIcon[id + 3]),
      "center recipe",
    ) +
    summary(
      id < 0
        ? "No hybrid"
        : flowers[id + 3] +
            mini(
              (connected ? "" : "Connect both • ") +
                Math.min(3, s.breeds[id]) +
                "/3 matches",
            ),
      btn("rotate", "↻ Rotate"),
    );
  if (tab === 1)
    body =
      caption("Choose bed, then seed") +
      text(
        s.plants
          .map((f, j) =>
            btn("select:" + j, flowers[f], j === sel ? "mint" : "ghost"),
          )
          .join(""),
        "center",
      ) +
      text(
        flowers
          .map((a, j) =>
            card(
              "seed:" + j,
              icon(flowerIcon[j]) + a,
              available(j) ? "Plant" : j === 2 ? "6 harvests" : "Breed first",
            ),
          )
          .join(""),
        "grid",
      );
  if (tab === 2)
    body = rows([
      row(
        "leaf",
        "Harvests",
        s.harvest + " crops",
        btn("plant", s.gardenOn ? "Growing" : "Plant"),
      ),
      row(
        "water",
        "Irrigate",
        "25 L per faster crop",
        toggler("toggle:irrigate", s.irrigate),
      ),
      ...pairs.map(([a, b], j) =>
        row(
          flowerIcon[j + 3],
          flowers[j + 3],
          flowers[a] + " + " + flowers[b],
          text(s.breeds[j] + "/3", "green"),
        ),
      ),
    ]);
  return (
    sceneTitle("Water gardens") +
    '<div id="gardenBox"></div>' +
    text(
      line(
        "Next harvest",
        s.gardenOn ? clock(G.cropDuration(s) - s.plantTime) : "Paused",
      ) +
        bar(s.plantTime, G.cropDuration(s)) +
        line(
          icon("water") + (s.fed ? " Irrigation" : " Free spring"),
          "Auto plant " + toggler("toggle:autoPlant", s.autoPlant),
        ),
      "box",
    ) +
    tabs(["Layout", "Seeds", "Nursery"]) +
    (G.town(s) >= 2 ? body : lock("Restore the Meadow with 210 L."))
  );
}
const count = (n) => n.toString(2).split("1").length - 1;
function fossilUI() {
  const i = s.habitat,
    n = s.bones[i];
  let board =
    summary(fossils[i][0], count(n) + "/6 pieces") +
    text(
      Array.from({ length: 6 }, (_, j) =>
        slot(
          "bone:" + j,
          n & (1 << j)
            ? crop("Fossils", 54 + (j % 3) * 136, 263, 94, 91)
            : "question",
        ),
      ).join(""),
      "nodes bones",
    ) +
    '<div id="fossilBox"></div>';
  let body =
    text(
      ["Sound", "Brush", "Chisel"]
        .map((a, j) =>
          card(
            "tool:" + j,
            (j
              ? icon(j === 1 ? "brush" : "chisel")
              : crop("Fossils", 87, 1365, 149, 76)) +
              "<br>" +
              a,
            "",
            s.tool === j ? "on" : "",
          ),
        )
        .join(""),
      "grid trio",
    ) +
    text(
      'Auto dig <div class="fill">' +
        bar(s.digTime, 900) +
        "</div>" +
        clock(900 - s.digTime),
      "meter",
    );
  if (tab === 1)
    body =
      caption("Three duplicates fill one missing piece automatically.") +
      summary("Duplicates", s.duplicates[i] + "/3") +
      btn("clue", "Reveal a bone • 4 rubbings", "wide");
  if (tab === 2)
    body = rows(
      fossils.map(([name, reward], j) =>
        row(
          "bone",
          name,
          reward,
          btn(
            "habitat:" + j,
            s.record < 50 + j * 25
              ? "D." + (50 + j * 25)
              : s.exhibits[j]
                ? "Done"
                : "Dig",
          ),
        ),
      ),
    );
  return (
    sceneTitle("Fossil workshop") +
    board +
    summary(8 - s.actions + " moves left", s.rubbings + " rubbings") +
    tabs(["Dig", "Assembly", "Museum"]) +
    (s.record >= 50 ? body : lock("Open gate 50 to start a dig."))
  );
}
function shrineUI() {
  const d = pearlTree[group][sel];
  let body =
    picture("Prestige", 266, 679) +
    summary("Depth " + s.depth, icon("pearls") + " +" + s.earned + " Pearls") +
    rows([
      row("surface", "Keep", "Surface, research, relics, gems and collections"),
      row("drill", "Reset", "Depth, ore, bars, drills, tank and power"),
    ]) +
    btn("review", "Review flood →", "wide");
  if (tab)
    body =
      picture(
        "Upgrades",
        254,
        176,
        '<span class="balance">' + s.pearls + " Pearls</span>",
      ) +
      paths
        .map(
          (a, j) =>
            text(a, "label copy") +
            text(
              pearlTree[j]
                .map(([title], k) =>
                  slot(
                    "pearl:" + j + ":" + k,
                    crop("Upgrades", 61 + 213 * k, 520 + 218 * j, 117, 101),
                    group === j && sel === k,
                    k < s.paths[j],
                    k > s.paths[j],
                    title,
                  ),
                )
                .join(""),
              "nodes track small",
            ),
        )
        .join("") +
      text(
        row(
          "",
          d[0],
          d[1],
          btn(
            "unlock",
            sel < s.paths[group] ? "Owned" : 2 ** sel + " P • Unlock",
          ),
        ),
        "desc stick",
      );
  return (
    sceneTitle("Pearl shrine") +
    tabs(["Great Flood", "Upgrades"]) +
    (s.record >= 100 ? body : lock("Open gate 100 to unlock the Pearl shrine."))
  );
}
function guideUI() {
  const b = Math.floor(sel / 5),
    n = s.marks[sel] || 0,
    req = [1, 10, 50, 100, 500, 1000, 10000],
    next = req.find((x) => x > n) || 10000;
  if (tab === 1)
    return (
      sceneTitle("Field guide") +
      tabs(["Minerals", "Fossils", "Biomes"]) +
      picture("Fossils", 381, 682) +
      btn("go:Fossils", "Visit the workshop", "wide")
    );
  if (tab === 2)
    return (
      sceneTitle("Field guide") +
      tabs(["Minerals", "Fossils", "Biomes"]) +
      rows(
        areas.map(([name], j) =>
          row(
            iconFor(j * 5 + 3),
            name,
            s.claimed[j] ? "Guide complete" : "Find the first four types",
            btn("biome:" + j, j <= G.band(s) ? "View" : "Locked"),
          ),
        ),
      )
    );
  const rewards = [
    "Specimen",
    sel === 18 ? "+2% water" : "+1 gem",
    "+1 sample",
    sel === 18 ? "+10% wet crit yield" : "+2 fragments",
    "+3 samples",
    "+10 fragments",
    "+1 Pearl",
  ];
  const specimen = (i) =>
    icon(
      iconFor(i),
      "filter:hue-rotate(" +
        [0, 35, 330, 0, 278, 56, 91, 165, 315, 110, 215, 300, 12][
          Math.floor(i / 5)
        ] +
        "deg)",
    );
  const spread = picture(
    "Minerals",
    272,
    453,
    sel === 18 ? "" : '<span class="specimen">' + specimen(sel) + "</span>",
  );
  return (
    sceneTitle("Field guide") +
    tabs(["Minerals", "Fossils", "Biomes"]) +
    spread +
    line(action("region:-1", "<"), areas[b][0], "line").replace(
      "</div>",
      action("region:1", ">") + "</div>",
    ) +
    text(
      Array.from({ length: 5 }, (_, j) =>
        slot(
          "select:" + (b * 5 + j),
          s.marks[b * 5 + j] || b === s.region
            ? specimen(b * 5 + j)
            : "question",
          sel === b * 5 + j,
        ),
      ).join(""),
      "nodes",
    ) +
    text(
      line(
        minerals[sel],
        btn("pin", s.pin === sel ? "Pinned" : "Pin", "ghost"),
      ) +
        line("Mined", fmt(n) + " / " + fmt(next)) +
        bar(n, next),
      "box",
    ) +
    req
      .map((r, j) =>
        line(
          (n >= r ? "✓ " : "• ") + fmt(r),
          rewards[j],
          "line box " + (n >= r ? "green" : r === next ? "gold" : ""),
        ),
      )
      .join("") +
    btn("visit:" + b, b === s.region ? "Back to mine" : "Travel here", "wide")
  );
}
const views = {
  Mine: mineUI,
  Forge: forgeUI,
  Surface: surfaceUI,
  Lab: labUI,
  Relics: relicUI,
  River: riverUI,
  Gardens: gardenUI,
  Fossils: fossilUI,
  Shrine: shrineUI,
  Guide: guideUI,
};
const board = document.createElement("canvas");
board.width = 887;
function render() {
  resources();
  play.hidden = page !== "Mine";
  paint(panel, views[page]());
  const garden = page === "Gardens";
  if (garden || page === "Fossils") {
    const h = garden ? 824 : 776;
    if (board.height !== h) board.height = h;
    const target = garden ? $("#gardenBox") : $("#fossilBox");
    target.className = "scene";
    if (!target.contains(board)) target.append(board);
    activityArt(board, s, page, cell);
  }
  if (dialog.open && modal !== "backup" && modal !== "load") showDialog();
  $("#app").classList.toggle("quiet", !s.motion);
  dirty = false;
}

function showDialog() {
  let h = "",
    body = "",
    t = G.tank(s),
    a = areas[G.band(s)];
  const pair = (n, v) => line(n, text(v, "green"), "line box");
  if (modal === "bag") {
    h = "Inventory";
    body =
      Object.entries(labels)
        .filter(
          ([k]) =>
            s[k] != null && (!areas.slice(5).some((a) => a[6] === k) || s[k]),
        )
        .map(([k, l]) => pair(icon(k) + " " + l, fmt(s[k])))
        .join("") + btn("guide", "Field guide", "wide");
  } else if (modal === "depth") {
    h = Number.isFinite(a[1]) ? "Gate " + a[1] : "Endless ocean";
    let can = G.canGate(s);
    body =
      caption(areas[G.band(s)][0]) +
      pair(
        "Depth " + s.depth,
        Math.min(G.quota(s), s.done) + " / " + G.quota(s),
      ) +
      bar(s.done, G.quota(s)) +
      (Number.isFinite(a[1])
        ? G.gateNeeds(s)
            .map(([str, ok]) =>
              line(
                str,
                ok ? "✓" : "Pending",
                "box line " + (ok ? "green" : ""),
              ),
            )
            .join("")
        : caption("All gates open. Keep diving for new records.")) +
      (s.parked
        ? note("Drills parked. Mine by hand or open your gate.")
        : s.readyTime
          ? note("Drills park in " + clock(1200 - s.readyTime))
          : "") +
      (s.region !== G.band(s)
        ? btn("visit:" + G.band(s), "Return to current shaft", "wide mint")
        : "") +
      (t.cap > s.cap
        ? btn(
            "tank",
            fmt(t.cap) + " L tank • " + t.cost + " " + labels[t.res],
            "wide",
          )
        : "") +
      (s.depth > 25 ? btn("go:Forge", "Open forge", "wide ghost") : "") +
      (s.depth === 75 && !s.u.pump
        ? btn("tab:2", "Find pump", "wide ghost")
        : "") +
      (s.depth === 100 && !s.u.turbine
        ? btn("tab:1", "Find turbine", "wide ghost")
        : "") +
      (can
        ? btn("gate", "Open • Send " + fmt(s.cap * 0.6) + " L", "wide mint")
        : btn("close", "Keep mining", "wide ghost")) +
      btn("guide", "Field guide & travel", "wide ghost");
  } else if (modal === "release") {
    h = "Release water";
    let lvl = Math.round(amount * s.cap),
      lit = Math.max(0, s.water - lvl),
      n = G.exposed(s, lvl);
    body =
      s.record < 10
        ? note("Fill the tank and open gate 10 to connect the spring.") +
          btn("depth", "Gate progress", "wide")
        : text(
            [0.7, 0.4, 0.1]
              .map((x, j) =>
                btn(
                  "amount:" + x,
                  ["70%", "40%", "10%"][j],
                  amount === x ? "mint" : "ghost",
                ),
              )
              .join(""),
            "center copy",
          ) +
          pair("Remaining", fmt(Math.min(lvl, s.water)) + " L") +
          pair("Irrigation", "+" + fmt(lit) + " L") +
          pair("Shells", n || "None") +
          pair("Lifetime delivery", fmt(s.sent + lit) + " L") +
          pair("Drill pressure", lvl >= s.cap * 0.25 ? "+10%" : "Base") +
          (thresholds[G.town(s)] <= s.sent + lit && G.town(s) < 5
            ? note("Unlock " + towns[G.town(s)])
            : "") +
          (lit > 0
            ? btn("drain", "Send " + fmt(lit) + " L", "mint wide")
            : note("Choose a lower waterline."));
  } else if (modal === "settings") {
    h = "Aquifer";
    body =
      caption("Water Miner • Local save") +
      ["sound", "motion", "haptic", "autoHold", "awayBoost"]
        .map((k, j) =>
          pair(
            [
              "Sound",
              "Motion",
              "Vibration",
              "Tap to keep mining",
              "Use boosts away",
            ][j],
            toggler("toggle:" + k, s[k]),
          ),
        )
        .join("") +
      pair("Offline limit", G.limit(s) + " hours") +
      pair("Rested work", clock(s.rested)) +
      btn("help", "How to play", "wide ghost") +
      btn("backup", "Export save", "wide mint") +
      btn("load", "Import save", "wide ghost") +
      btn("reset", "New game", "wide ghost");
  } else if (modal === "help") {
    h = "How to play";
    body = [
      "Tap a block or hold and slide. Cyan cracks release water. Spend 8 stone on your first tip.",
      "Your first drill costs 30 stone and 10 L. The free Drift Chest arrives after five drill breaks.",
      "Break enough tiles to descend. Tap the depth at the top to see your next gate. A full tank opens the way once the requirements are met.",
      "At 50% and 75% the bottom rows flood. Break six rocks in one submerged spot to grow a shell. Release water below it to harvest.",
      "Gate 10 restores the spring. Open Surface and choose Activities. Use the small chest in Mine to jump to activities and boosts.",
      "After gate 25, smelt four ore into a bar. Upgrade tools in Forge. Earlier minerals are available through the book beside your depth.",
      "Automatic jobs continue when you leave. Unfamiliar gates wait for you. Export your save before switching devices.",
    ]
      .map((p) => "<p>" + p + "</p>")
      .join("");
  } else if (modal === "backup" || modal === "load") {
    h = modal === "load" ? "Import save" : "Export save";
    body =
      caption(
        modal === "load"
          ? "Paste an Aquifer save. This replaces progress on this device."
          : "Copy and keep this save code to play on another device.",
      ) +
      '<textarea id="code" aria-label="Save code" spellcheck="false">' +
      (modal === "backup" ? btoa(JSON.stringify(s)) : "") +
      "</textarea>" +
      btn(
        modal === "load" ? "import" : "copy",
        modal === "load" ? "Replace local save" : "Copy save",
        "wide mint",
      );
  } else if (modal === "reset") {
    h = "Start over?";
    body =
      note(
        "This deletes your local progress, including surface projects and pearls.",
      ) +
      btn("close", "Cancel", "wide") +
      btn("wipe", "Delete save and start again", "wide danger");
  } else if (modal === "quick") {
    h = "Activities & boosts";
    body =
      rows([
        row(
          "chest",
          "Drift Chest",
          s.chests.length +
            "/6 • " +
            (!s.chestStarted
              ? "Build a drill"
              : s.chests.length >= 6
                ? "Full"
                : clock(1200 - s.chestTime)),
          btn("chest", "Open"),
        ),
        row(
          "sail",
          "Expeditions",
          s.trips + " trips",
          btn("go:River", "Visit"),
        ),
        row(
          "leaf",
          "Water gardens",
          s.harvest + " crops",
          btn("go:Gardens", "Visit"),
        ),
        row(
          "bone",
          "Fossil workshop",
          s.digs + " slabs",
          btn("go:Fossils", "Visit"),
        ),
        row(
          "pearls",
          "Pearl shrine",
          s.pearls + " pearls",
          btn("go:Shrine", "Visit"),
        ),
      ]) +
      beltUI() +
      btn("abilities", "Active skills", "wide ghost") +
      btn("control", "Automation", "wide ghost");
  } else if (modal === "abilities") {
    h = "Active skills";
    body =
      rows([
        row(
          "power",
          "Dynamite",
          "Break a 3 × 3 area",
          btn(
            "bomb",
            s.depth < 15 ? "D.15" : s.blast > 0 ? clock(s.blast) : "Aim",
          ),
        ),
        row(
          "water",
          "Hydro blast",
          "Hit lower rows • " +
            fmt(s.cap * (s.lab[0] >= 4 ? 0.075 : 0.1)) +
            " L",
          btn(
            "hydro",
            s.depth < 35 ? "D.35" : s.hydro ? clock(s.hydro) : "Fire",
          ),
        ),
        row(
          "drill",
          "Overdrive",
          "Double speed • 3 power",
          btn("boost", s.depth < 75 ? "D.75" : "Start"),
        ),
      ]) +
      pair("Power", s.power.toFixed(1)) +
      beltUI();
  } else if (modal === "control") {
    h = "Automation";
    body =
      pair("Drills", G.drills(s)) +
      pair("Pressure", Math.round((G.reservoir(s) - 1) * 100) + "%") +
      pair("Strike damage", G.drillPower(s)) +
      pair("Power", s.power.toFixed(1)) +
      (s.lab[2] >= 2
        ? pair(
            "Targets",
            btn(
              "priority",
              ["Balanced", "Water", "Ore", "Shells", "Weak"][s.routeDrill],
            ),
          )
        : caption("Research Sorters to set drill priorities.")) +
      (s.u.turbine
        ? pair("Power from overflow", toggler("toggle:powerOn", s.powerOn))
        : "") +
      (s.depth >= 75
        ? pair("Tide cycles", toggler("toggle:tide", s.tide))
        : "") +
      (G.town(s) >= 2
        ? pair("Auto tank", toggler("toggle:autotank", s.autotank))
        : "") +
      (G.town(s) >= 5
        ? pair("Repeat gates", toggler("toggle:autoGate", s.autoGate))
        : "") +
      (s.paths[3] >= 2
        ? pair("Buy tip and belt", toggler("toggle:autoShop", s.autoShop))
        : "");
  } else if (modal === "chest") {
    h = "Drift Chest   " + s.chests.length + "/6";
    const b = s.chests[0];
    body =
      caption("Choose one reward") +
      rows(
        G.chestOptions(s).map((i) => {
          let [n, d, img] =
            i < 0
              ? ["Supplies", "+" + (b ? 4 : 12) + " " + labels[raw(b)], raw(b)]
              : rewards[i];
          return row(img, n, d, btn("take:" + i, "Take"));
        }),
      ) +
      mini("Boosts go into your belt. Open Activities to use them.");
  } else if (modal === "boosts") {
    h = "Boost belt";
    body = beltUI() + btn("close", "Back to mine", "wide ghost");
  } else if (modal === "review") {
    h = "The Great Flood";
    body =
      note("Reset this shaft permanently?") +
      pair("Pearls earned", "+" + s.earned) +
      caption(
        "Keeps the surface, activities, gems, discoveries, research, relics and boosts. Resets depth, tools, tank, forge, ore and stone.",
      ) +
      btn("close", "Keep exploring", "wide ghost") +
      btn("flood", "Flood the mine", "wide danger");
  } else if (modal === "away") {
    h = "Welcome back";
    body = report + btn("close", "Continue", "wide mint");
  } else if (modal === "smelt") {
    h = amount === "bar" ? "Copper bar" : "Iron bar";
    const n = Math.floor((amount === "bar" ? s.copper : s.iron) / 4);
    body =
      pair("Bars available", n) +
      caption("4 raw ore per bar") +
      text(
        [1, 5, n]
          .map((q, j) =>
            btn(
              "queue:" + q,
              j === 2 ? "All" : q + "x",
              q > n || !n ? "dim" : "mint",
            ),
          )
          .join(""),
        "center copy",
      );
  }
  paint(
    sheet,
    line(h, action("close", "×", "close", "Close"), "line") +
      body +
      '<div id="dialogMessage" role="status" class="gold center"></div>',
  );
  const lineEl = $("#dialogMessage");
  if (lineEl && notice && time() < noticeTime) lineEl.textContent = notice;
}
function beltUI() {
  return (
    caption("Boost belt " + s.belt.length + "/3") +
    rows(
      s.belt.map((id, j) =>
        row(
          rewards[id][2],
          rewards[id][0],
          rewards[id][1],
          btn("activate:" + j, "Use"),
        ),
      ),
    ) +
    (s.left ? caption(rewards[s.timed][0] + " • " + clock(s.left)) : "") +
    s.extra
      .map((n, i) => (n ? mini(rewards[i][0] + " • " + n + " remaining") : ""))
      .join("")
  );
}
function notifyHit(e) {
  mine.impact(e, s);
  if (e.manual) {
    tone(e.broken ? 184 : 108, 0.075, 0.035, "triangle");
    if (s.haptic && navigator.vibrate && e.crit) navigator.vibrate(15);
  } else if (page === "Mine" && e.broken) tone(125, 0.045, 0.012, "triangle");
  if (e.litres && page === "Mine")
    setTimeout(() => tone(495, 0.11, 0.029, "sine", 825), 160);
  if (e.broken && e.kind === 4 && page === "Mine") {
    toast(minerals[e.id] + " found!", 1250);
    chime();
  } else if (e.up && page === "Mine") {
    toast("Depth " + s.depth, 900);
    chime();
  }
  if (e.broken) on();
}
let aiming = false;
function tap(i) {
  if (i < 0 || i > 47) return;
  if (aiming) {
    aiming = false;
    s.blast = 60;
    for (let j = 0; j < 48; j++)
      if (
        Math.abs((j % 8) - (i % 8)) <= 1 &&
        Math.abs(Math.floor(j / 8) - Math.floor(i / 8)) <= 1
      )
        G.strike(s, j, false, notifyHit, 1e5);
    tone(110, 0.38, 0.045, "triangle", 20);
    stop();
    return;
  }
  if (time() < nextPick) return;
  const rock = s.tiles[i];
  G.strike(s, i, true, notifyHit);
  nextPick = time() + 600;
  if (rock !== s.tiles[i] && (held >= 0 || autopick) && !G.atGate(s)) {
    let best = -1,
      max = -Infinity;
    s.tiles.forEach((v, k) => {
      let dist =
        Math.abs((i % 8) - (k % 8)) +
        Math.abs(Math.floor(i / 8) - Math.floor(k / 8));
      let value =
        (rock.water && v.water ? 5 : 0) + (rock.kind === v.kind ? 2 : 0) - dist;
      if (k !== i && value > max) {
        best = k;
        max = value;
      }
    });
    if (best >= 0) held = best;
  }
  mine.select(held);
}
function locate(e) {
  let b = canvas.getBoundingClientRect(),
    x = ((e.clientX - b.left) * 224) / b.width - 24,
    y = ((e.clientY - b.top) * 190) / b.height - 31;
  return x < -3 || y < -3 || x >= 178 || y >= 134
    ? -1
    : Math.max(0, Math.min(5, Math.floor(y / 22))) * 8 +
        Math.max(0, Math.min(7, Math.floor(x / 22)));
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  enableAudio();
  const i = locate(e);
  if (i < 0) return;
  if (autopick && s.autoHold) {
    stop();
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  held = i;
  mine.select(i);
  autopick = s.autoHold;
  keyboard = i;
  if (s.haptic) navigator.vibrate?.(8);
  tap(i);
};
canvas.onpointermove = (e) => {
  if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) {
    let i = locate(e);
    if (i < 0) {
      stop();
      return;
    }
    if (i !== held) {
      held = i;
      mine.select(i);
    }
  }
};
canvas.onpointerup = (e) => {
  if (e.isPrimary && !autopick) stop();
};
canvas.onpointercancel = () => stop();
canvas.onkeydown = (e) => {
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    held = keyboard;
    tap(held);
    return;
  }
  const step = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[
    e.key
  ];
  if (step) {
    e.preventDefault();
    keyboard = Math.max(0, Math.min(47, keyboard + step));
    mine.select(keyboard);
  }
};
canvas.onkeyup = () => {
  held = -1;
};
canvas.onblur = () => {
  if (!autopick) stop();
};
board.onclick = (e) => {
  const b = board.getBoundingClientRect(),
    x = ((e.clientX - b.left) * 887) / b.width,
    y = ((e.clientY - b.top) * board.height) / b.height;
  if (page === "Gardens" && G.town(s) >= 2) {
    const col = Math.floor((x - 130) / 155),
      r = Math.floor((y - 102) / 155);
    if (col < 0 || r < 0 || col > 3 || r > 3) return;
    cell = r * 4 + col;
    if (s.channels[cell] === -1) {
      tab = 1;
      sel = cell === 2 ? 0 : 1;
    } else if (s.channels[cell] > 0) run("rotate");
  } else if (page === "Fossils" && s.record >= 50) {
    let col = Math.floor((x - 80) / 121),
      r = Math.floor((y - 30) / 108);
    if (col < 0 || col > 5 || r < 0 || r > 5) return;
    cell = r * 6 + col;
    if (G.dig(s, cell)) {
      chime();
      toast("Fossil piece recovered!");
    } else tone(skeletonAt(cell) ? 410 : 190);
  }
  on();
  save();
};
function skeletonAt(i) {
  return G.skeleton.includes(i);
}

function run(str) {
  const [a, arg, val] = str.split(":"),
    i = +arg,
    j = +val;
  on();
  tone(395, 0.055, 0.012, "square", 435);
  if (a === "go") {
    go(arg);
    return;
  }
  if (
    [
      "settings",
      "help",
      "review",
      "bag",
      "depth",
      "control",
      "quick",
      "abilities",
      "backup",
      "load",
      "reset",
    ].includes(a)
  ) {
    if (a === "review" && !s.earned)
      return toast("Open a new Pearl gate this run");
    return pop(a);
  }
  switch (a) {
    case "close":
      close();
      break;
    case "guide":
      go("Guide");
      break;
    case "tab":
      if (dialog.open) close();
      tab = i;
      sel =
        page === "Lab"
          ? Math.min(3, s.lab[i])
          : page === "Surface"
            ? Math.max(0, G.town(s) - 1)
            : page === "Relics"
              ? s.found[0] || 0
              : 0;
      panel.scrollTop = 0;
      break;
    case "toggle":
      s[arg] = !s[arg];
      if (arg === "autoBoat" && s.autoBoat) s.sailing = true;
      if (arg === "autoPlant" && s.autoPlant) s.gardenOn = true;
      break;
    case "select":
      sel = i;
      break;
    case "tank": {
      let t = G.tank(s);
      if (!G.buyTank(s)) return toast("Need " + t.cost + " " + labels[t.res]);
      chime();
      toast("Tank expanded");
      break;
    }
    case "buy": {
      const it = shop[tab][i],
        q = G.quote(s, it);
      if (!G.buy(s, it)) return toast(q.reason);
      chime();
      toast(it[1] + " upgraded");
      break;
    }
    case "gate": {
      if (!G.canGate(s)) return toast("Check gate requirements");
      let prev = G.town(s);
      G.gate(s);
      close();
      go("Mine");
      save();
      chime();
      toast(G.town(s) > prev ? towns[prev] + " restored!" : areas[s.region][0]);
      if (s.depth === 11) {
        go("Surface");
        tab = 2;
        toast("Spring restored • permanent drill!");
      }
      break;
    }
    case "release":
      amount = s.water > 0.4 * s.cap ? 0.4 : 0.1;
      pop("release");
      break;
    case "amount":
      amount = i;
      break;
    case "drain": {
      if (s.record < 10) return;
      let l = Math.round(s.cap * amount),
        n = s.water - l;
      if (n <= 0) return;
      const shells = G.drain(s, l);
      close();
      tone(560, 0.45, 0.05, "sine", 90);
      toast("Sent " + fmt(n) + " L • " + shells + " shells");
      break;
    }
    case "smelt":
      amount = arg;
      pop("smelt");
      break;
    case "queue":
      if (!G.queue(s, amount, i)) return toast("Need 4 raw ore per bar");
      close();
      tab = 2;
      break;
    case "cancel": {
      const q = s.queue.splice(i, 1)[0];
      if (q) s[q.metal === "bar" ? "copper" : "iron"] += q.n * 4;
      break;
    }
    case "temper":
      if (!G.temper(s)) return toast("Find the required gems and materials");
      chime();
      break;
    case "grade": {
      const r = i ? "steel" : "bar",
        n = i ? 12 : 8;
      if (s.grade !== i) return toast("Buy the previous grade first");
      if (s[r] < n) return toast("Need " + n + " " + labels[r]);
      s[r] -= n;
      s.grade++;
      chime();
      break;
    }
    case "district":
      sel = (sel + i + G.town(s)) % G.town(s);
      break;
    case "project":
      if (s.buildings[sel] && s.bundles < 5)
        return toast("Grow bundles in Irrigation");
      G.project(s, sel, i);
      chime();
      break;
    case "research": {
      if (s.lab[tab] !== sel) return toast("Learn nodes in order");
      let n = tierCost[sel];
      if (s.samples < n) return toast("Collect " + n + " samples");
      s.samples -= n;
      s.lab[tab]++;
      sel = Math.min(3, sel + 1);
      chime();
      break;
    }
    case "equipped":
      if (s.equip[i] != null) sel = s.equip[i];
      tab = 0;
      break;
    case "equip":
      if (!s.found.includes(sel)) return;
      if (s.equip.includes(sel)) s.equip = s.equip.filter((x) => x !== sel);
      else {
        if (s.equip.length >= (s.paths[2] ? 3 : 2)) s.equip.pop();
        s.equip.push(sel);
      }
      chime();
      break;
    case "craft": {
      let existing = s.found.includes(sel),
        n = existing ? 20 : 10;
      if (s.fragments < n) return toast("Need " + n + " fragments");
      s.fragments -= n;
      if (existing) s.levels[sel]++;
      else {
        s.found.push(sel);
        tab = 0;
      }
      chime();
      break;
    }
    case "steer":
      if (G.steer(s)) {
        chime();
        toast(s.buoys === 3 ? "All buoys • bonus find!" : "20 seconds faster!");
      }
      break;
    case "sail":
      if (!G.town(s) || (i === 2 && s.record < 50))
        return toast("Explore deeper to unlock");
      G.sail(s, i);
      toast(routes[i][0]);
      break;
    case "boat": {
      if (i !== s.parts) return toast("Fit upgrades in order");
      if (i >= 2 && G.town(s) < (i === 2 ? 3 : 5))
        return toast(i === 2 ? "Restore the pond" : "Restore River Town");
      const n = boatParts[i][1];
      if (s.notes < n) return toast("Need " + n + " notes");
      s.notes -= n;
      s.parts++;
      chime();
      break;
    }
    case "rotate": {
      const m = s.channels[cell];
      if (m <= 0) return toast("Select a channel first");
      s.channels[cell] = ((m << 1) & 15) | (m >> 3);
      tone(580, 0.09, 0.04, "sine", 820);
      break;
    }
    case "seed":
      if (
        i < 2 ||
        (i === 2 && s.harvest >= 6) ||
        (i >= 3 && s.breeds[i - 3] >= 3)
      ) {
        s.plants[sel] = i;
        toast("Planted " + flowers[i]);
      } else toast("Seed still locked");
      break;
    case "plant":
      s.gardenOn = true;
      break;
    case "bone":
      toast(
        s.bones[s.habitat] & (1 << i) ? "Piece collected" : "Keep excavating",
      );
      break;
    case "tool":
      s.tool = i;
      break;
    case "clue": {
      if (s.rubbings < 4) return toast("Need 4 rubbings");
      let x = G.skeleton.find((v) => !s.cleared.includes(v));
      if (x !== undefined) {
        s.cleared.push(x);
        s.rubbings -= 4;
        tab = 0;
        cell = x;
      }
      break;
    }
    case "habitat":
      if (s.record < 50 + i * 25) return toast("Reach the indicated depth");
      if (s.habitat !== i) {
        s.cleared = [];
        s.actions = 0;
        s.habitat = i;
      }
      tab = 0;
      break;
    case "pearl":
      group = i;
      sel = j;
      break;
    case "unlock": {
      if (s.paths[group] !== sel) return toast("Unlock each path in order");
      if (s.pearls < 2 ** sel) return toast("More Pearls needed");
      s.pearls -= 2 ** sel;
      s.paths[group]++;
      sel = Math.min(3, sel + 1);
      chime();
      break;
    }
    case "flood":
      if (s.earned) {
        G.flood(s);
        go("Mine");
        chime();
        toast("A new shaft • " + s.pearls + " Pearls");
      }
      break;
    case "pin":
      s.pin = sel === s.pin ? -1 : sel;
      break;
    case "visit":
      if (i > G.band(s)) return toast("Area still locked");
      if (s.region !== i) G.newZone(s, i);
      go("Mine");
      break;
    case "biome":
      if (i <= G.band(s)) {
        sel = i * 5;
        tab = 0;
        panel.scrollTop = 0;
      } else toast("Area still locked");
      break;
    case "region":
      sel = ((Math.floor(sel / 5) + i + G.band(s) + 1) % (G.band(s) + 1)) * 5;
      break;
    case "priority":
      s.routeDrill = (s.routeDrill + 1) % 5;
      break;
    case "chest":
      if (!s.chests.length)
        return toast(
          s.chestStarted
            ? "Next in " + clock(1200 - s.chestTime)
            : "Let a drill break five rocks",
        );
      pop("chest");
      break;
    case "take":
      if (!G.take(s, i)) return toast("Belt full • use a boost first");
      chime();
      if (i < 0) {
        close();
        toast("Supplies collected");
      } else pop("boosts");
      break;
    case "activate": {
      const msg = G.activate(s, i);
      if (msg) return toast(msg);
      close();
      toast("Boost activated");
      break;
    }
    case "bomb":
      if (s.blast || s.depth < 15) return toast("Skill unavailable");
      close();
      aiming = true;
      toast("Tap the centre of your blast");
      break;
    case "hydro": {
      const cost = s.cap * (s.lab[0] >= 4 ? 0.075 : 0.1);
      if (s.hydro || s.depth < 35 || s.water < cost)
        return toast("Need water or cooldown");
      s.hydro = 90;
      s.water -= cost;
      for (let j = 32; j < 48; j++)
        G.strike(s, j, false, notifyHit, G.pickPower(s) * 3);
      close();
      break;
    }
    case "boost":
      if (s.depth < 75 || s.power < 3 || s.boost)
        return toast("Need 3 stored power");
      s.power -= 3;
      s.boost = G.has(s, 3, 0) ? 30 : 20;
      close();
      break;
    case "copy": {
      let code = $("#code");
      code.select();
      navigator.clipboard
        ?.writeText(code.value)
        .then(() => toast("Copied"))
        .catch(() => toast("Select and copy your save"));
      break;
    }
    case "import": {
      try {
        let candidate = parseSave(atob($("#code").value.trim()));
        s = candidate;
        saving = true;
        seenTown = G.town(s);
        go("Mine");
        toast("Save loaded");
      } catch {
        toast("Invalid Aquifer save");
      }
      break;
    }
    case "wipe":
      saving = true;
      s = G.fresh();
      seenTown = 0;
      go("Mine");
      toast("New shaft started");
      break;
  }
}
function parseSave(data) {
  const v = JSON.parse(data),
    base = G.fresh();
  if (
    !v ||
    v.version !== 1 ||
    !Array.isArray(v.tiles) ||
    v.tiles.length !== 48 ||
    v.region < 0 ||
    v.region >= areas.length ||
    v.depth < 1
  )
    throw Error();
  function valid(x) {
    if (typeof x === "string") return ["bar", "steel"].includes(x);
    if (typeof x === "number") return Number.isFinite(x);
    if (Array.isArray(x)) return x.length <= 20000 && x.every(valid);
    if (x && typeof x === "object")
      return Object.entries(x).every(
        ([k, value]) => /^[A-Za-z0-9]+$/.test(k) && valid(value),
      );
    return typeof x === "boolean";
  }
  if (!valid(v)) throw Error();
  for (let k of Object.keys(base))
    if (
      !(k in v) ||
      typeof base[k] !== typeof v[k] ||
      Array.isArray(base[k]) !== Array.isArray(v[k])
    )
      throw Error();
  if (
    !Number.isInteger(v.depth) ||
    v.region > G.band(v) ||
    v.cap <= 0 ||
    v.water < 0 ||
    v.water > v.cap ||
    !v.queue.every(
      (q) =>
        q &&
        ["bar", "steel"].includes(q.metal) &&
        Number.isInteger(q.n) &&
        q.n > 0,
    ) ||
    !v.work.every((x) => Number.isFinite(x) && x >= 0 && x < 10)
  )
    throw Error();
  for (const k of Object.keys(base))
    if (
      Array.isArray(base[k]) &&
      base[k].length &&
      base[k].length !== v[k].length
    )
      throw Error();
  if (
    !v.tiles.every(
      (x) => x && Number.isInteger(x.kind) && x.kind >= 0 && x.kind < 5,
    ) ||
    !v.belt.every((x) => rewards[x]) ||
    !routes[v.route] ||
    !fossils[v.habitat] ||
    !v.equip.every((x) => relics[x]) ||
    !areas[v.region]
  )
    throw Error();
  return v;
}
function save() {
  if (!saving) return;
  s.at = Date.now();
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    saving = false;
    toast("Storage unavailable • export a save", 6000);
  }
  lastSave = time();
}
function resume() {
  const sec = Math.max(0, (Date.now() - s.at) / 1000);
  if (sec >= 1) {
    let old = s.depth,
      credited = G.limit(s) * 60,
      r = G.offline(s, sec);
    if (sec >= 60) {
      let minutes = Math.min(sec / 60, credited);
      report =
        caption(
          "Away " +
            Math.floor(sec / 3600) +
            "h " +
            Math.floor((sec / 60) % 60) +
            "m • " +
            Math.floor(minutes) +
            "m credited",
        ) +
        (s.parked ? note("Drills paused at gate " + s.depth) : "") +
        [
          ["Depth", old + " → " + s.depth],
          ["Blocks", r[0]],
          ["Trips", r[1]],
          ["Harvests", r[2]],
          ["Fossils", r[3]],
          ["New chests", r[4]],
          ["Delivered", r[5] + " L"],
        ]
          .map(([name, v]) => line(name, v, "line box"))
          .join("");
      if (!dialog.open) pop("away");
    }
  }
  seenTown = G.town(s);
  save();
  on();
}
let hidden = false;
function pause() {
  if (hidden) return;
  stop();
  save();
  hidden = true;
}
function wake() {
  if (!hidden) return;
  hidden = false;
  resume();
  frameTime = time();
}
window.addEventListener("pagehide", pause);
window.addEventListener("pageshow", wake);
document.addEventListener("visibilitychange", () =>
  document.hidden ? pause() : wake(),
);
dialog.addEventListener("close", () => {
  if (!dialog.open) modal = "";
});
dialog.onclick = (e) => {
  if (e.target === dialog) close();
};
document.addEventListener("click", (e) => {
  let target = e.target.closest("[data-act]");
  if (!target) return;
  enableAudio();
  run(target.dataset.act);
  if (dirty) render();
  save();
});
let clicking = false;
document.addEventListener("pointerdown", (e) => {
  clicking = !!e.target.closest("button");
});
for (let ev of ["pointerup", "pointercancel"])
  document.addEventListener(ev, () => {
    clicking = false;
  });
let carry = 0,
  lastDraw = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (hidden) return;
  const dt = frameTime ? Math.max(0, (now - frameTime) / 1000) : 0;
  frameTime = now;
  if (dt > 5) {
    resume();
    return;
  }
  carry += dt;
  if (page === "Mine" && !dialog.open && held >= 0 && now >= nextPick)
    tap(held);
  while (carry >= 0.1) {
    G.step(s, 0.1, page === "Mine" ? notifyHit : null, false, held);
    carry -= 0.1;
  }
  if (seenTown < G.town(s)) {
    seenTown = G.town(s);
    chime();
    toast(towns[seenTown - 1] + " restored!");
    on();
  }
  if ((dirty || now - lastUI > 500) && !clicking) {
    render();
    lastUI = now;
  }
  if (page === "Mine" && now - lastDraw > (s.motion ? 30 : 60)) {
    mine.draw(s, now, modal === "chest");
    lastDraw = now;
  }
  if (now > noticeTime && notice) {
    notice = "";
    $("#toast").classList.remove("show");
    if ($("#dialogMessage")) $("#dialogMessage").textContent = "";
  }
  if (now - lastSave > 4000) save();
}
try {
  let data = localStorage.getItem(key);
  if (data) {
    s = parseSave(data);
    resume();
  }
} catch (error) {
  console.warn("Local save read failed", error);
  saving = false;
  toast("Save unavailable • export before leaving", 6000);
}
render();
requestAnimationFrame(frame);
