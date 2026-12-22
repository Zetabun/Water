import * as D from "./depths.js?v=0.10.0";
import * as Depth from "./depth-ui.js?v=0.10.0";
import { chamber } from "./depth-art.js?v=0.10.0";
let expanded = false;
import * as F from "./flood.js";
import { shrine as floodUI } from "./flood-ui.js";
import { landscapeShrine, floodScene } from "./flood-art.js";
import * as S from "./sanctuary.js?v=0.10.0";
import { sanctuaryUI } from "./sanctuary-ui.js?v=0.10.0";
import { specimen as rockImage } from "./strata.js";
import * as E from "./equipment.js?v=0.10.0";
import {
  equipmentUI,
  info as gearInfo,
  trait,
  describe,
  sprite as gearSprite,
} from "./gear-ui.js?v=0.10.0";
import * as T from "./treasure.js?v=0.10.0";
import { treasureUI, lootText } from "./treasure-ui.js?v=0.10.0";
import * as W from "./world.js";
import { landscape } from "./valley.js?v=0.10.0";
import { playClip, silence, drillClip } from "./clips.js?v=0.10.0";
import * as L from "./living.js";
import * as J from "./journal.js";
import {
  areas,
  shop,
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
  raw,
} from "./data.js?v=0.10.0";
import * as G from "./game.js?v=0.10.0";
import {
  icon,
  crop,
  picture,
  atlas,
  mineScreen,
  activityArt,
} from "./art.js?v=0.10.0";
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
    : page === "Guide" || page === "Depths"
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
const helpLink = () => action("help", "?", "helpLink", "How to play • " + page);
const sceneTitle = (name) =>
  line(
    text(name + helpLink()),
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
let output;
const usesClips = () =>
  s.clips || !(window.AudioContext || window.webkitAudioContext);
function tone(f = 440, len = 0.09, v = 0.025, type = "square", end = f * 0.6) {
  if (!s.sound || document.hidden) return;
  if (usesClips()) {
    playClip(f, len);
    return;
  }
  if (!output || sfx.state !== "running") return;
  const o = sfx.createOscillator(),
    g = sfx.createGain(),
    t = sfx.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(output);
  o.start(t);
  o.stop(t + len);
}
let lastMotor = -1000,
  stuckAt = 0,
  stuckClock = -1;
function drillSound(force = false) {
  if (
    !s.sound ||
    !s.deep.drillSound ||
    document.hidden ||
    (!force && time() - lastMotor < 220)
  )
    return;
  lastMotor = time();
  if (usesClips()) return drillClip();
  if (sfx?.state !== "running") return;
  const o = sfx.createOscillator(),
    g = sfx.createGain(),
    t = sfx.currentTime;
  o.type = "triangle";
  o.frequency.setValueAtTime(156, t);
  o.frequency.exponentialRampToValueAtTime(65, t + 0.19);
  g.gain.setValueAtTime(0, t);
  for (let j = 0; j < 5; j++) {
    const a = t + 0.034 * j;
    g.gain.linearRampToValueAtTime(0.048 / (1 + j * 0.55), a + 0.003);
    g.gain.exponentialRampToValueAtTime(0.003, a + 0.032);
  }
  g.gain.linearRampToValueAtTime(0, t + 0.19);
  o.connect(g).connect(output);
  o.start(t);
  o.stop(t + 0.2);
  tone(630, 0.045, 0.011, "triangle", 123);
}
function enableAudio() {
  if (!s.sound || document.hidden) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context || usesClips()) return;
  try {
    if (sfx && stuckClock === sfx.currentTime && time() - stuckAt > 650) mute();
    if (!sfx || sfx.state === "closed") {
      try {
        if (navigator.audioSession) navigator.audioSession.type = "playback";
      } catch {}
      sfx = new Context();
      output = sfx.createGain();
      output.gain.value = 2.8;
      output.connect(sfx.destination);
      noise = null;
      const ctx = sfx;
      ctx.onstatechange = () => {
        if (ctx !== sfx) return;
        on();
        if (ctx.state === "interrupted" && !document.hidden)
          ctx.resume().catch(on);
      };
    }
    if (stuckClock !== sfx.currentTime) {
      stuckClock = sfx.currentTime;
      stuckAt = time();
    }
    if (sfx.state !== "running") {
      sfx.resume().catch(on);
      // Start a buffer synchronously inside the gesture even when resume is pending.
      const prime = sfx.createBufferSource();
      prime.buffer = sfx.createBuffer(1, 1, sfx.sampleRate);
      prime.connect(output);
      prime.start();
    }
  } catch {
    on();
  }
}
function testSound() {
  s.sound = true;
  enableAudio();
  if (usesClips()) {
    toast("Playing test chime • Check media volume");
    playClip(524, 0.65, () => toast("Audio blocked • Tap Test to retry"));
    return;
  }
  if (!output) return toast("Try Clips mode for audio");
  tone(524, 0.32, 0.07, "sine", 785);
  setTimeout(() => tone(785, 0.34, 0.07, "sine", 1046), 180);
  setTimeout(() => {
    if (s.sound && modal === "settings")
      toast(
        sfx.state === "running"
          ? "Sound on • Check media volume if quiet"
          : "Tap Test again to resume audio",
        3500,
      );
  }, 450);
}
function mute() {
  silence();
  if (output) output.disconnect();
  if (sfx && sfx.state !== "closed") sfx.close().catch(() => {});
  sfx = null;
  output = null;
  stuckClock = -1;
  try {
    if (navigator.audioSession?.type === "playback")
      navigator.audioSession.type = "auto";
  } catch {}
}
let noise;
function crunch() {
  if (!s.sound || sfx?.state !== "running") return;
  if (!noise) {
    noise = sfx.createBuffer(
      1,
      Math.ceil(sfx.sampleRate * 0.08),
      sfx.sampleRate,
    );
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  const a = sfx.createBufferSource(),
    filter = sfx.createBiquadFilter(),
    v = sfx.createGain();
  a.buffer = noise;
  filter.frequency.value = 2300;
  v.gain.value = 0.15;
  a.connect(filter).connect(v).connect(output);
  a.start();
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
  if (modal === "welcome") s.journal.intro = false;
  if (dialog.open) dialog.close();
  modal = "";
  page = to;
  expanded = false;
  tab = 0;
  sel = 0;
  cell = to === "Fossils" ? 15 : 11;
  if (page === "Guide") sel = s.region * 5;
  if (page === "Relics") sel = s.found[0] ?? 0;
  if (page === "Surface") sel = Math.min(7, Math.max(0, G.town(s) - 1));
  if (page === "Lab") sel = Math.min(3, s.lab[0]);
  if (page === "Shrine") {
    Object.assign(shrine.ui, {
      tab: 0,
      sub: 0,
      branch: 0,
      sel: 0,
      plan: F.blank(),
    });
  }
  panel.scrollTop = 0;
  on();
}
function pop(name) {
  stop();
  if (modal === "welcome") s.journal.intro = false;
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
  if (modal === "welcome") s.journal.intro = false;
  modal = "";
  dialog.close();
  on();
}
let huntTab = 0,
  huntMessage = "";
const treasure = treasureUI({
  line,
  btn,
  action,
  caption,
  bar,
  mini,
  text,
  row,
  rows,
  tabs,
});
function hunt(tab, msg = "") {
  huntTab = tab;
  huntMessage = msg;
  pop("hunt");
}
function activityFind() {
  const t = s.treasure;
  const i = T.sources.findIndex((x) => x[0] === page);
  if (i < 0 || !t.waiting[i] || page === "Mine") return "";
  return action(
    "huntTab:1",
    icon(T.sources[i][2]) + T.sources[i][1] + " • Investigate ›",
    "foundBanner",
  );
}
let gearTab = 0,
  gearView = 0,
  gearId = 0,
  gearMsg = "",
  gearOrigin = 0,
  focusBuff = "";
const locker = equipmentUI({
  action,
  btn,
  text,
  row,
  rows,
  line,
  caption,
  mini,
  tabs,
  bar,
});
function openGear(n = 0) {
  gearTab = n;
  gearView = 0;
  gearMsg = "";
  gearOrigin = 0;
  s.gear.unread = 0;
  pop("equipment");
}
function gearAction(a, i, j) {
  const e = s.gear;
  gearMsg = "";
  function result(ok, good, bad = "Not enough scrap or gems") {
    gearMsg = ok ? good : bad;
    if (ok) chime();
  }
  switch (a) {
    case "gearTab":
      openGear(i);
      return;
    case "gearBack":
      if (gearView === 2 && gearOrigin === 1) {
        gearView = 1;
        gearId = E.slot(gearId);
      } else gearView = 0;
      break;
    case "inspect":
      gearOrigin = gearView === 1 ? 1 : 0;
      gearView = 2;
      gearId = i;
      break;
    case "rack":
      gearView = 1;
      gearId = i;
      break;
    case "kitStats":
      gearView = 3;
      break;
    case "fillKit":
      gearMsg = "Equipped " + E.fill(s) + " items in " + E.kitNames[e.active];
      chime();
      break;
    case "wearKit":
      E.switchKit(s, i);
      break;
    case "autoKit":
      e.away = ((e.away + 2) % 5) - 1;
      break;
    case "autoScrap":
      e.auto = ((e.auto + 2) % 4) - 1;
      break;
    case "wear":
      E.equip(s, i);
      gearMsg =
        E.kit(s)[E.slot(i)] === i
          ? "Equipped " + E.name(i)
          : "Removed " + E.name(i);
      chime();
      break;
    case "improve":
      result(
        E.improve(s, i),
        "Upgraded • " + gearInfo(s, i),
        "Need more scrap. Harvest crops or salvage a spare.",
      );
      break;
    case "retune":
      result(E.reroll(s, i), "New trait • " + trait(s, i), "Need 2 gems");
      break;
    case "recycle":
      result(
        E.salvage(s, i),
        "Recovered " + E.scrapValue(i) + " scrap",
        "Last copy protected",
      );
      break;
    case "make":
    case "fuse":
      result(
        E.craft(s, i, a === "fuse"),
        "Crafted " + E.name(i),
        a === "fuse"
          ? "Need two identical spares and the gem cost."
          : "Check the previous design, scrap and gem costs.",
      );
      e.unread = 0;
      break;
    case "trade": {
      const [id, key, cost] = E.offers(s, j)[i];
      result(
        E.buy(s, j, i),
        id < 0
          ? id === -1
            ? "+5 workshop scrap"
            : "Golden chest saved in Maps → Loot"
          : "Bought " + E.name(id),
        j !== E.period()
          ? "The merchant just refreshed."
          : "Need " + cost + " " + labels[key],
      );
      e.unread = 0;
      break;
    }
  }
  if (!["autoScrap", "autoKit"].includes(a)) dialog.scrollTop = 0;
}

let buffsTab = 0;
const mult = (n) => Number(n.toFixed(2)) + "×";
function activeBuffs() {
  const w = s.living,
    world = s.world,
    { sky, change } = W.season(s);
  const list = [];
  function add(name, description, tag, img) {
    list.push({ name, description, tag, img });
  }
  if (s.deep.rush)
    add("Motherlode", "Double stone", clock(s.deep.rush), "stone");
  if (s.deep.over)
    add("Overdrive", "Machine output +50%", clock(s.deep.over), "gear");
  if (D.event(s) >= 0) {
    const [n, v] = D.events[D.event(s)];
    add(n, v, "Weekly", "wind");
  }
  if (s.deep.level[0])
    add(
      "Crusher",
      "Breaks extra rocks automatically",
      "Lv " + s.deep.level[0],
      "hammer",
    );
  if (s.deep.heart)
    add(
      "Mythic minerals",
      "Rock water +" + s.deep.heart + "%",
      "Permanent",
      "gem",
    );
  if (s.flood.trial >= 0)
    add(
      F.phase(s),
      F.trials[s.flood.trial][1] +
        (F.active(s, 6) && !F.challengeDone(s)
          ? " • " +
            clock(Math.max(0, F.limits[s.flood.tier] - s.flood.elapsed)) +
            " left"
          : "") +
        " • See Pearl shrine",
      F.challengeDone(s) ? "Won" : "Gate " + F.targets[s.flood.tier],
      "pearls",
    );
  for (const i of s.flood.chosen) {
    const [name, stat, , img] = F.blessings[i];
    add(
      name,
      "+" + F.bless(s, i) + (i === 7 ? " " : "% ") + stat,
      "This run",
      img,
    );
  }
  if (s.flood.mod)
    add(
      "Biome blessing",
      F.mods[s.flood.mod],
      F.mod(s, s.flood.mod) ? "Active" : "Dormant",
      "leaf",
    );
  if (F.stars(s))
    add(
      areas[s.region][0],
      "See Shrine → Records → Mastery for permanent local bonuses.",
      F.stars(s) + " ★",
      "pearls",
    );
  if (s.left > 0) {
    const [name, desc, img] = rewards[s.timed];
    add(
      name,
      desc,
      (s.parked || !G.drills(s) ? "Paused " : "") + clock(s.left),
      img,
    );
  }
  if (s.journal.bonusTime > 0)
    add(
      "Double water",
      "2× water from mined rocks",
      clock(s.journal.bonusTime),
      "water",
    );
  if (s.boost > 0)
    add("Overdrive skill", "Drill speed +100%", clock(s.boost), "drill");
  if (world.blessing > 0)
    add("Wildlife", "Drill speed +10%", clock(world.blessing), "leaf");
  if (w.event >= 0) {
    const [name, , img, desc] = L.events[w.event];
    add(name, desc, clock(w.seconds), img);
  }
  if (w.site >= 0) {
    const [name, , img, desc] = L.sites[w.site];
    add(
      name,
      desc,
      (page !== "Mine" || dialog.open ? "Paused " : "") + clock(w.remaining),
      img,
    );
  }
  if (s.holdPressure > 0)
    add("Check valve", "Holds peak pressure", clock(s.holdPressure), "valve");
  if (G.comboSpeed(s))
    add(
      "Combo",
      "Pick speed +" + G.comboSpeed(s) + "%",
      clock(s.journal.streak),
      "pick",
    );
  if (s.rested > 0)
    add(
      "Rested",
      "Drill speed +25%",
      (s.left || !G.drills(s) || s.parked ? "Paused " : "") +
        clock(s.rested * 4),
      "drill",
    );
  if (s.power > 0)
    add("Turbine", "Drill speed +25%", s.power.toFixed(1) + " power", "power");
  s.extra.forEach((n, i) => {
    if (n) add(rewards[i][0], rewards[i][1], n + " left", rewards[i][2]);
  });
  if (s.fed)
    add(
      "Irrigation",
      "Double growth for this batch",
      s.gardenOn
        ? clock((G.cropDuration(s) - s.plantTime) / G.gardenSpeed(s))
        : "Paused",
      "leaf",
    );
  if (sky && w.event !== L.RAIN)
    add(
      W.skies[sky],
      W.climate[sky],
      clock(change),
      ["", "water", "forge", "gem"][sky],
    );
  if (G.pressure(s))
    add(
      "Pressure",
      "Drill speed +" + G.pressure(s) + "%",
      pct(s) + "% full",
      "water",
    );
  if (G.rowsUnder(s))
    add(
      "Submerged",
      50 + E.bonus(s, 3) + 15 * F.has(s, 16) + "% more water in flooded rows",
      G.rowsUnder(s) + (G.rowsUnder(s) === 1 ? " row" : " rows"),
      "shell",
    );
  if (s.water >= s.cap * 0.75)
    add("Deep water", "50% more rare mineral spawns", "75%+", "gem");
  for (let i of s.equip) add(relics[i][0], relics[i][1], "Equipped", "relics");
  if (!F.active(s, 7))
    for (const i of E.kit(s))
      if (i >= 0)
        add(
          E.name(i),
          describe(s, i) +
            " • " +
            trait(s, i) +
            (E.special(i) ? " • " + E.special(i) : ""),
          "Equipped",
          i,
        );
  if (!F.active(s, 7))
    E.families.forEach((family, f) => {
      const worn = E.setBonus(E.suited(s, f)),
        permanent = Number(E.collected(s, f) === 8);
      if (worn + permanent)
        add(
          family + " set",
          "+" +
            (worn + permanent) +
            "% " +
            E.stats[E.familyStat[f]] +
            (permanent ? " • Includes +1% collection bonus" : ""),
          worn ? E.suited(s, f) + " worn" : "Collected",
          "gear",
        );
    });
  S.residents.forEach(([, stat], i) => {
    const v = S.effect(s, i);
    if (v)
      add(
        S.name(s, i),
        "+" + v + "% " + stat,
        S.team(s, i) ? "Companion" : "Bonded",
        "leaf",
      );
  });
  S.pipes.forEach(([name, , , amt, stat, img], i) => {
    if (s.san.paid[i])
      add(name + " flow", "+" + amt * s.san.paid[i] + "% " + stat, "Pool", img);
  });
  if (G.bit(s).owned)
    add(G.bit(s).name, "+25% pick and drill damage here", "Biome", "pick");
  return list;
}
const buffArt = (img) =>
  typeof img === "number" ? gearSprite(img) : icon(img);
function buffBar() {
  const list = activeBuffs(),
    w = s.world;
  paint(
    $("#buffRail"),
    list
      .slice(0, 4)
      .map(({ name, tag, img }, i) =>
        action("buffIcon:" + i, buffArt(img), "buffIcon", name + " " + tag),
      )
      .join("") +
      action(
        "buffs",
        list.length > 4 ? "+" + (list.length - 4) : "Buffs",
        "buffText",
      ),
  );
  if (s.journal.tips && s.record < 10 && !s.chestStarted)
    return paint(
      $("#statusBar"),
      action("next", "What’s next? ›", "nextLink") +
        action("waterInfo", "Water guide ›", "green") +
        action("goals", "Goals ›", "gold"),
    );
  paint(
    $("#statusBar"),
    action("next", (Depth.ready(s) ? "★ " : "") + "Next ›", "nextLink") +
      (page === "Mine" && s.record >= 50
        ? action("machines", "Chamber", "green")
        : action("buffs", list.length + " buffs", "buffText")) +
      action(
        "hunt",
        (T.ready(s) + T.waiting(s) ? "★ " : "") +
          "Maps " +
          (s.treasure.run ? "›" : T.maps(s) || s.treasure.pieces + "/5"),
        "mapLink " +
          (T.maps(s) || s.treasure.run || T.waiting(s) || T.ready(s)
            ? "gold"
            : "green"),
        "Maps, discoveries, contracts and loot",
      ) +
      action(
        "gear",
        s.gear.unread || w.newCount ? "★ Gear" : "Gear ›",
        s.gear.unread || w.newCount ? "gold" : "green",
        "Gear and loadouts",
      ),
  );
}
function buffsUI() {
  const header = tabs(["Active", "Mastery", "Stats"], buffsTab, "buffTab");
  const w = s.world;
  if (buffsTab === 1) {
    const newest = w.log[0];
    return (
      header +
      (newest != null
        ? note(
            "Latest find • " + W.drops[newest][0] + " " + W.dropText(newest, 1),
          )
        : "") +
      caption(
        "Rare parts apply automatically and survive every Great Flood. Each countdown guarantees a find even if you miss every roll.",
      ) +
      summary("Offline limit", G.limit(s) + "h / 48h") +
      mini(
        G.baseLimit(s) +
          "h base + " +
          (w.ranks[W.TIME] - w.inherited) +
          "h found" +
          (s.deep.level[4] ? " + " + s.deep.level[4] + "h Chrono" : "") +
          (F.has(s, 52)
            ? " + " + (1 + 2 * F.has(s, 58)) + "h from Pearls"
            : "") +
          (w.inherited ? " + " + w.inherited + "h carried over" : ""),
      ) +
      W.drops
        .map(([name, img, source, chance, cap], i) => {
          const rank = w.ranks[i],
            need = W.guarantee(w, i) - w.misses[i];
          return text(
            line(icon(img) + " " + name, rank + " / " + cap, "barrow gold") +
              bar(rank, cap) +
              text(
                (rank ? W.dropText(i, rank) + " • " : "") +
                  W.dropText(i, 1) +
                  " per rank",
                "gearEffect",
              ) +
              mini(
                rank === cap
                  ? "Fully upgraded"
                  : source +
                      " • 1 in " +
                      chance +
                      " • " +
                      (need === 1
                        ? "Next guaranteed"
                        : "Within " + need + " more"),
              ),
            "box gearItem",
          );
        })
        .join("") +
      caption(
        "River Town raises the base to 20h. The Harbour raises it to 40h. New clocks extend your next absence.",
      )
    );
  }
  if (buffsTab === 2)
    return (
      header +
      caption(
        "Current production including gear, weather and active bonuses.",
      ) +
      [
        ["Pick damage", G.pickPower(s) + " base"],
        ["Pick speed", "+" + G.comboSpeed(s) + "%"],
        ["Drill damage", G.drillPower(s) + " base"],
        [
          "Drill speed",
          s.parked
            ? "Parked"
            : mult(
                G.drillRate(s) *
                  (s.rested && !s.left && G.drills(s) ? 1.25 : 1),
              ),
        ],
        [
          "Water from rocks",
          mult(
            G.bonus(s) *
              (s.journal.bonusTime ? 2 : 1) *
              (s.living.event === L.RAIN ? 3 : 1),
          ),
        ],
        ["Pump", Number(G.pump(s).toFixed(2)) + " L/min"],
        ["Rare minerals", mult(G.rareMultiplier(s))],
        ["Forge speed", mult(G.forgeRate(s))],
        ["Boat speed", mult(G.boatSpeed(s))],
        [
          "Flood pick",
          "+" +
            (12 * F.has(s, 4) +
              F.trialBuff(s, 2) +
              F.trialBuff(s, 1) +
              (F.stars(s) ? 5 : 0)) +
            "%",
        ],
        [
          "Flood drills",
          "+" +
            (10 * F.has(s, 5) + F.trialBuff(s, 1) + (F.stars(s) ? 5 : 0)) +
            "% damage",
        ],
        ["Medal damage", "+" + s.journal.power * 0.5 + "%"],
        ["Cavern water", "+" + T.mastery(s) + "%"],
        ["Pick edge", "+" + W.effect(s, W.PICK) + "%"],
        ["Loadout pick", "+" + E.bonus(s, 0) + "%"],
        ["Stored overflow", fmt(s.gear.reserve) + " L"],
        ["Offline limit", G.limit(s) + "h"],
      ]
        .map(([name, v]) => line(name, text(v, "green"), "line box"))
        .join("") +
      caption(
        "Fractional damage accumulates across hits. Submerged water bonuses apply per tile.",
      )
    );
  const effects = activeBuffs().sort(
    (a, b) => Number(b.name === focusBuff) - Number(a.name === focusBuff),
  );
  return (
    header +
    (effects.length
      ? effects
          .map(({ name, description, tag, img }) =>
            text(
              line(buffArt(img) + " " + name, tag, "barrow green") +
                mini(description),
              name === focusBuff ? "box focusedBuff" : "box",
            ),
          )
          .join("")
      : caption("No active buffs. Fill the tank to 25% for faster drills.")) +
    btn("quick", "Boost belt • " + s.belt.length + " stored", "wide ghost")
  );
}
const valleyCanvas = document.createElement("canvas");
valleyCanvas.width = 224;
valleyCanvas.height = 166;
valleyCanvas.setAttribute(
  "aria-label",
  "Restoration map. Tap animals to record a sighting.",
);
const valley = landscape(valleyCanvas);
let lastValley = 0;
function drawValley() {
  valley.draw(s, G.town(s), (i, j) => G.has(s, i, j));
}
const sanctuary = sanctuaryUI({
  line,
  text,
  btn,
  action,
  bar,
  mini,
  caption,
  tabs,
  row,
  rows,
  icon,
});
let sanTab = 0,
  petId = -1,
  sanMsg = "";
function openSan(t = 0, id = -1, msg = "") {
  if (!G.town(s)) return toast("Open gate 10 to welcome the first visitor.");
  sanTab = t;
  petId = id;
  sanMsg = msg;
  pop("sanctuary");
}
function sight(i) {
  if (S.seen(s, i)) openSan(0, i);
  else if (W.spot(s, G.town(s), i)) {
    chime();
    openSan(0, i, "Recorded • +2 gems and +10% drill speed for 90s");
  } else toast(W.habitat(i));
  on();
  save();
}
function findOnMap() {
  const result = S.discover(s);
  if (!result) return;
  chime();
  if (modal === "sanctuary") openSan(0, -1, result);
  else toast(result);
  on();
  save();
}
valleyCanvas.onclick = (e) => {
  const bounds = valleyCanvas.getBoundingClientRect(),
    x = ((e.clientX - bounds.left) * 224) / bounds.width,
    y = ((e.clientY - bounds.top) * 166) / bounds.height;
  const i = valley.hit(x, y);
  enableAudio();
  if (i === 31) go("Shrine");
  else if (i === 30) findOnMap();
  else if (i >= 20) {
    openSan(1, i - 20);
    save();
  } else if (i != null) sight(i);
  else if (G.town(s) && x < 60 && y > 71 && y < 103) openSan(2);
  else if (G.town(s) >= 2 && x >= 1 && x <= 42 && y >= 102 && y <= 142) {
    openGear(3);
    save();
  } else if (G.town(s) && x > 63 && x < 100 && y > 90 && y < 133) go("River");
  else if (!G.town(s))
    toast("Fill your tank and open gate 10 to restore the spring.");
  else toast("Tap wildlife, a home, the mill or a sparkle.");
};
function wildlifeUI(n) {
  return n
    ? btn(
        "sanTab:0",
        "Friends • " + W.sightings(s) + " / 12 recorded",
        "wide mint",
      ) +
        btn("sanTab:1", "Build and improve habitats", "wide ghost") +
        btn("sanTab:3", "Sanctuary guide", "wide ghost")
    : lock("Open gate 10 to welcome wildlife.");
}
function sanctuaryStrip(n) {
  const p = S.progress(s, n),
    g = S.giftCount(s);
  return text(
    action(
      "sanTab:0",
      "♥ Lv " + p.level + (g ? " • " + g + " gifts" : " • Friends"),
      "green",
    ) +
      action("sanTab:1", "Homes") +
      action(
        "sanTab:2",
        icon("water") + S.flowCost(s) + " L/min",
        "",
        "Water distribution",
      ) +
      (s.san.find >= 0
        ? action("discover", "✦ Find", "gold")
        : action("sanTab:3", "Guide", "gold")),
    "sanStrip",
  );
}
function skyUI() {
  const { phase, sky } = W.season(s);
  return action(
    "weather",
    icon(sky === 1 ? "water" : sky === 3 ? "gem" : "leaf") +
      W.phases[phase] +
      " • " +
      (s.living.event === L.RAIN ? "Monsoon" : W.skies[sky]) +
      " ›",
    "green",
  );
}
function forecast() {
  const { phase, sky, until, change } = W.season(s);
  return (
    summary(
      W.phases[phase],
      clock(until) + " to " + W.phases[(phase + 1) % 4],
    ) +
    summary(
      s.living.event === L.RAIN ? "Monsoon" : W.skies[sky],
      clock(change),
    ) +
    caption(
      s.living.event === L.RAIN
        ? "Triple mining water replaces regular rain."
        : W.climate[sky],
    ) +
    W.skies
      .map((name, i) =>
        line(name, W.climate[i], "line box " + (sky === i ? "green" : "")),
      )
      .join("") +
    caption(
      "A day lasts 12 minutes. Weather shifts every 3 minutes. Look for different visitors at night or in rain and wind.",
    ) +
    btn("wildlife", "Wildlife journal", "mint wide")
  );
}
let sourceTitle = "",
  sourceInfo = "",
  holdTimer;
hud.addEventListener("pointerdown", (e) => {
  const index = [...hud.children].indexOf(e.target.closest("button"));
  if (index < 0 || index > 3) return;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => {
    const b = s.region;
    sourceTitle = [
      "Stone",
      b === 0 ? "Copper" : labels[raw(b)],
      "Iron bars",
      "Gems",
    ][index];
    sourceInfo = [
      "Every broken rock gives stone. Spend it on tools and drills.",
      b === 0
        ? "Mine copper from depth 11. Smelt four ore for one bar."
        : "Mine " +
          areas[b][0] +
          " for this material. It pays for tanks, tools or gate tolls.",
      "Smelt four iron ore from the Flooded Caves in the Forge. Use bars for machinery, tools and gates.",
      "Discover minerals, crack geodes and collect daily supplies. Gems unlock projects and crafting.",
    ][index];
    pop("source");
  }, 500);
});
for (const ev of ["pointerup", "pointercancel", "pointerleave"])
  hud.addEventListener(ev, () => clearTimeout(holdTimer));
hud.oncontextmenu = (e) => e.preventDefault();
function resources() {
  buffBar();
  const items = [
    ["stone", s.stone],
    ["copper", s.copper],
    ["steel", s.steel],
    ["gems", s.gems],
  ];
  if (s.region >= 3) items[1] = [raw(s.region), s[raw(s.region)]];
  paint(
    hud,
    items
      .map(([k, n]) =>
        action(
          "bag",
          (s.region && k === raw(s.region) ? rockImage(s.region, 2) : icon(k)) +
            fmt(n),
          "resource " + (n > 9999 ? "long" : ""),
          labels[k] + " " + fmt(n),
        ),
      )
      .join("") + action("settings", icon("settings"), "resource", "Settings"),
  );
  paint(
    nav,
    names
      .filter((n, i) => !s.journal.tips || s.record >= [0, 25, 0, 50, 50][i])
      .map((n) =>
        action(
          "go:" + n,
          icon(n.toLowerCase()) + n,
          (n === parent() ? "on " : "") +
            ((n === "Mine" && G.atGate(s)) ||
            (n === "Surface" && (s.earned || S.giftCount(s)))
              ? "dot"
              : ""),
        ),
      )
      .join(""),
  );
}
function waterSteps() {
  const high = G.threshold(s) * 100;
  return [
    [25, "Pressure spins drills 10% faster."],
    [
      50,
      "The bottom row floods. Wet rocks there give " +
        (50 + E.bonus(s, 3) + 15 * F.has(s, 16)) +
        "% more water.",
    ],
    [
      high,
      "A second row floods. Keep breaking submerged rocks to grow shells.",
    ],
    [75, "New rocks are 50% more likely to hold a rare mineral."],
    [100, "Drills run 25% faster. A full tank lets you open a surveyed gate."],
  ];
}
const pct = (s) => Math.floor((100 * s.water) / s.cap);
function nextWater() {
  const high = G.threshold(s) * 100;
  if (s.water === s.cap)
    return s.record < 10
      ? "Overflow saved for gate 10"
      : s.powerOn && s.u.turbine
        ? "Overflow → power & surface"
        : "Overflow → surface";
  if (pct(s) < 25) return "25% → faster drills";
  if (pct(s) < 50) return "50% → flood bottom row";
  if (pct(s) < high) return high + "% → flood row 2";
  if (pct(s) < 75) return "75% → more rare rocks";
  return "Rare ×" + Number(G.rareMultiplier(s).toFixed(2)) + " • Full → +25%";
}
function waterGuide() {
  const n = G.town(s),
    rows = G.rowsUnder(s);
  return (
    text(
      line(
        icon("water") + " " + fmt(s.water) + " / " + fmt(s.cap) + " L",
        pct(s) + "%",
      ) +
        waterBar() +
        line(
          "Drill speed +" + G.pressure(s) + "%",
          rows + " flooded " + (rows === 1 ? "row" : "rows"),
        ),
      "box",
    ) +
    caption(
      "Blue cracks fill the tank. Keep water here for pressure, or send it up to restore the valley.",
    ) +
    waterSteps()
      .map(([p, msg]) =>
        text(
          text(p + "%", p <= pct(s) ? "green" : "gold") + text(msg, "fill"),
          "step " + (p <= pct(s) ? "met" : ""),
        ),
      )
      .join("") +
    text(
      icon("shell") +
        " Break " +
        G.shellTarget(s) +
        " rocks in the same underwater spot to grow a shell. Lower the water below it to collect ore.",
      "copy",
    ) +
    (s.record < 10
      ? note(
          "Finish depth 10 with 100 L. The gate sends 60 L plus overflow to restart the spring. That powers a permanent drill.",
        )
      : note(
          "Extra water " +
            (s.u.turbine && s.powerOn
              ? "charges the turbine first, then "
              : "") +
            "flows to the surface. " +
            (n < 8
              ? fmt(s.sent) +
                " / " +
                fmt(thresholds[n]) +
                " L toward " +
                towns[n] +
                (s.sent >= thresholds[n] ? ". Open a deeper gate." : "")
              : "All districts restored!"),
        )) +
    btn(
      s.record < 10 ? "depth" : "release",
      s.record < 10 ? "Check gate progress" : "Preview a release",
      "wide mint",
    ) +
    btn("surfaceGuide", "Surface districts & irrigation", "wide ghost") +
    btn("close", "Back", "wide ghost")
  );
}
function waterBar() {
  return text(
    '<i style="width:' +
      pct(s) +
      '%"></i>' +
      [25, 50, G.threshold(s) * 100]
        .map((p) => '<b style="left:' + p + '%"></b>')
        .join(""),
    "progress waterBar",
  );
}
function releasePreview() {
  const lvl = Math.round(amount * s.cap),
    { after, shells, ore, litres } = G.previewDrain(s, lvl);
  const rows = G.rowsUnder;
  const n = G.town(s),
    next = G.town(after);
  return (
    caption(
      "Choose how much to KEEP. Sent litres permanently unlock districts and refill your spendable pool.",
    ) +
    text(
      [0.7, 0.4, 0.1]
        .map((x) =>
          btn("amount:" + x, x * 100 + "%", amount === x ? "mint" : "ghost"),
        )
        .join(""),
      "center copy",
    ) +
    [
      ["Tank", fmt(s.water) + " → " + fmt(after.water) + " L"],
      ["Drill speed", "+" + G.pressure(s) + "% → +" + G.pressure(after) + "%"],
      ["Flooded rows", rows(s) + " → " + rows(after)],
      [
        "Rare chance",
        mult(G.rareMultiplier(s)) + " → " + mult(G.rareMultiplier(after)),
      ],
      ["Shells collected", shells],
      ["Loot", "+" + ore + " " + labels[raw(s.region)]],
      ["Sent to surface", "+" + fmt(litres) + " L"],
      ["Pool after release", fmt(after.pool) + " L"],
    ]
      .map(([a, b]) => line(a, b, "line box"))
      .join("") +
    (after.holdPressure > 0
      ? mini(
          "Check valve holds pressure for " +
            Math.ceil(after.holdPressure) +
            "s.",
        )
      : "") +
    (next > n
      ? note("Restores " + towns.slice(n, next).join(" and ") + "!")
      : n < 8
        ? caption(
            towns[n] +
              " • " +
              fmt(after.sent) +
              " / " +
              fmt(thresholds[n]) +
              " L",
          )
        : "") +
    (F.active(s, 5) && !F.challengeDone(s)
      ? mini(
          "Conservationist • " +
            (3 - s.flood.used) +
            " manual releases left. Gates are free.",
        )
      : "") +
    (!G.canRelease(s)
      ? btn("go:Shrine", "Trial settings", "wide ghost")
      : litres > 0
        ? (G.canGate(s)
            ? note(
                "Your gate is ready. Releasing now means you’ll need to refill first.",
              ) + btn("depth", "Open gate instead", "wide ghost")
            : "") + btn("drain", "Send " + fmt(litres) + " L", "mint wide")
        : note("Choose a lower level or collect more water.")) +
    btn("waterInfo", "How water works", "wide ghost")
  );
}
let lesson = null;
function coach() {
  const j = s.journal;
  if (!j.tips || dialog.open || page !== "Mine") {
    lesson = null;
    return;
  }
  if (lesson && lesson.until > time()) return;
  lesson = null;
  const high = G.threshold(s) * 100;
  const hints = [
    [
      8,
      s.stone >= 8 && !s.u.tip && !s.floods,
      "Hardened tip ready",
      "Tap 8 stone in Tools to hit harder",
      "tab:0",
    ],
    [
      9,
      s.u.crank,
      "Your drill works while away",
      "Five drill breaks earn a Drift Chest",
      "quick",
    ],
    [
      4,
      s.chests.length,
      "Free Drift Chest!",
      "Open it to choose your first reward",
      "chest",
    ],
    [
      11,
      T.tutorial(s) && s.opened > 0,
      "Free treasure map",
      "Tap Maps for a hidden cavern",
      "hunt",
    ],
    [
      5,
      s.tiles.some((t) => t.geode),
      "Giant geode!",
      "Break all 4 purple crystals for loot",
      "journal:2",
    ],
    [
      6,
      s.tiles.some((t) => t.golden),
      "Golden rock!",
      "Mine it for 5 extra stone and a gem",
      "journal:2",
    ],
    [
      7,
      j.combo >= 5,
      "Combo • faster pick",
      "Break a rock every 4s to keep it",
      "journal:2",
    ],
    [
      10,
      s.shells.some(Boolean),
      "Shell ready",
      s.record < 10
        ? "Gate 10 harvests it for you"
        : "Release below its row to collect loot",
      s.record < 10 ? "depth" : "release",
    ],
  ];
  const levels = [
    [
      25,
      "Pressure • drills +10%",
      "Keep at least " + fmt(s.cap / 4) + " L for faster drills",
    ],
    [
      50,
      "Bottom row flooded",
      "Wet rocks below give " +
        (50 + E.bonus(s, 3) + 15 * F.has(s, 16)) +
        "% more water",
    ],
    [
      high,
      "Second row flooded",
      "Break " + G.shellTarget(s) + " rocks in one wet spot for a shell",
    ],
    [
      100,
      "Full tank • drills +25%",
      s.record < 10
        ? "Finish depth 10 to restore the spring"
        : "Overflow feeds the surface",
    ],
  ];
  let tip;
  levels.forEach(([p, name, desc], i) => {
    if (pct(s) >= p && !(j.coach & (1 << i))) {
      j.coach |= 1 << i;
      tip = [i, true, name, desc, "waterInfo"];
    }
  });
  tip ??= hints.find(([id, on]) => on && !(j.coach & (1 << id)));
  if (tip) {
    j.coach |= 1 << tip[0];
    lesson = { parts: tip.slice(2), until: time() + 3750 };
    tone(670, 0.13, 0.02, "sine", 1040);
  }
}
function goal() {
  const j = s.journal,
    a = areas[G.band(s)],
    tank = G.tank(s);
  if (s.region !== G.band(s))
    return [
      "Return to depth " + s.depth,
      "Earlier floors give loot but no survey progress",
      "depth",
    ];
  if (G.canGate(s))
    return [
      "Open gate " + s.depth,
      "Send " + fmt(s.cap * 0.6 + s.shards) + " L to the surface",
      "depth",
    ];
  if (!s.total)
    return [
      "Hold the glowing crack",
      "Fill the tank to restore the spring",
      "waterInfo",
    ];
  if (s.record < 10 && s.total < 5 && j.tips)
    return [
      "Water found! Keep mining",
      "25 L will speed up your first drill",
      "waterInfo",
    ];
  if (!s.u.tip && s.stone < 30 && !s.floods && !s.u.crank)
    return [
      "Upgrade your pick",
      Math.min(8, s.stone) + " / 8 stone • Tools",
      "tab:0",
    ];
  if (!s.u.crank && !G.atGate(s))
    return [
      "Build a crank drill",
      Math.min(30, s.stone) +
        "/30 stone • " +
        Math.min(10, Math.floor(s.water)) +
        "/10 L",
      "tab:1",
    ];
  if (!s.chestStarted && s.u.crank)
    return [
      "Earn a free chest",
      s.drillBreaks + " / 5 automatic breaks",
      "quick",
    ];
  if (!s.opened && s.chests.length)
    return ["Open the Drift Chest", "Choose free supplies or a boost", "chest"];
  if (tank.cap > s.cap)
    return [
      "Expand to " + fmt(tank.cap) + " L",
      fmt(s[tank.res]) + " / " + fmt(tank.cost) + " " + labels[tank.res],
      "tab:2",
    ];
  if (G.atGate(s)) {
    const need = G.gateNeeds(s).find((x) => !x[1]);
    return [
      "Prepare gate " + s.depth,
      need?.[0] || "View requirements",
      "depth",
    ];
  }
  if (
    j.tips &&
    s.record < 10 &&
    s.water < s.cap &&
    s.water >= 0.5 * s.cap &&
    !s.shells.some(Boolean)
  )
    return [
      "Grow a shell underwater",
      "Break " + G.shellTarget(s) + " rocks in one flooded spot",
      "waterInfo",
    ];
  if (s.depth > 50 && s.grade === 1 && !s.queue.length)
    return [
      "Forge iron tools",
      G.gradeCost(s, 1) + " iron bars • Triple base damage",
      "go:Forge",
    ];
  if (s.depth > 25 && s.grade === 0 && !s.queue.length)
    return [
      "Forge copper tools",
      s.bar >= G.gradeCost(s, 0)
        ? "Forge → Tools • Triple base damage"
        : "Smelt " +
          4 * G.gradeCost(s, 0) +
          " copper ore into " +
          G.gradeCost(s, 0) +
          " bars",
      "go:Forge",
    ];
  if (Number.isFinite(a[1]))
    return [
      "Reach gate " + a[1],
      "Depth " + s.depth + " • " + s.done + " / " + G.quota(s) + " breaks",
      "depth",
    ];
  return [
    "Dive deeper",
    "Depth " + s.depth + " • " + s.done + " / " + G.quota(s) + " breaks",
    "depth",
  ];
}
function tracker() {
  coach();
  const [name, sub, id] = lesson && !G.canGate(s) ? lesson.parts : goal(),
    ready =
      J.quests(s).some((q) => q?.ready) || J.medals(s).some((m) => m.ready);
  return text(
    action(
      id,
      "<strong>" + name + "</strong><small>" + sub + "</small>",
      "mission fill",
    ) +
      action(
        "goals",
        (ready ? "★ " : "") + "Goals ›",
        "ledger " + (ready ? "gold" : "green"),
      ),
    "ribbon",
  );
}
let journalTab = 0;
function goalsUI() {
  const j = s.journal,
    qs = J.quests(s),
    list = J.medals(s),
    ready = list.reduce((n, m) => n + m.ready, 0);
  const header = tabs(["Quests", "Medals", "Tips"], journalTab, "journal");
  if (journalTab === 2)
    return (
      header +
      line("Guided tips", toggler("toggle:tips", j.tips), "line box") +
      btn("welcome", "Replay introduction", "wide ghost") +
      btn("waterInfo", "Water & pressure", "wide mint") +
      [
        [
          "Chains",
          "Break touching blue seams or matching ore by hand to clear up to five rocks.",
        ],
        [
          "Combos",
          "Keep breaking by hand within four seconds. Each five breaks adds 5% pick speed, up to 30%.",
        ],
        ["Golden rocks", "Mine a gold tile for 5 extra stone and a gem."],
        [
          "Giant geodes",
          "Break all four violet crystal tiles for 3 gems and a fragment.",
        ],
        [
          "Water bursts",
          "Pressurised seams can spray extra water into the tank.",
        ],
        [
          "Drift Chest",
          "After five drill breaks, choose a reward. Tap the chest by the shop tabs to use stored boosts.",
        ],
        [
          "Maps",
          "Open Maps below your resources. The first map comes with your first Drift Chest. Five pieces buy another trip. A star by Maps means finds or contracts are waiting.",
        ],
        [
          "Hidden caverns",
          "Pick one of two routes. The first clear of each adds 1% to water from rocks. Spend 10% of tank capacity for extra moves. Leaving pauses the challenge.",
        ],
        [
          "Finds and Daily",
          "Choose salvage from background discoveries or earn a map piece per contract. All three jobs earn a Golden chest. Stored reward chests open before Drift Chests.",
        ],
        [
          "Surface",
          "Record animals and feed them at the spring. Each district uses lifetime deliveries. Spend the pool on homes and boosts without losing progress.",
        ],
        [
          "Forge",
          "After gate 25, queue four ore per bar and spend bars on tools.",
        ],
        [
          "Lab & relics",
          "After gate 50, spend samples on research and equip relics for passive bonuses.",
        ],
        [
          "Great Flood",
          "After gate 100, visit the Pearl shrine to preview permanent upgrades before resetting your shaft.",
        ],
      ]
        .map(([a, b]) => text(text(a, "gold") + mini(b), "box"))
        .join("")
    );
  if (journalTab === 1)
    return (
      header +
      caption(
        list.reduce((n, m) => n + m.rank, 0) +
          " / " +
          list.length * 8 +
          " medals • Each gives +0.5% forever",
      ) +
      text(
        Object.entries(J.perks)
          .map(([k, v]) => line(v, "+" + j[k] / 2 + "%"))
          .join(""),
        "box",
      ) +
      (ready ? btn("medals", "Claim " + ready + " medals", "mint wide") : "") +
      list
        .sort((a, b) => b.ready - a.ready)
        .map((m) =>
          text(
            line(m.name, m.rank + " / 8") +
              mini(
                J.perks[m.stat] +
                  " • " +
                  (m.next ? fmt(m.value) + " / " + fmt(m.next) : "Complete"),
              ) +
              bar(m.value, m.next || 1),
            "box " + (m.ready ? "gold" : ""),
          ),
        )
        .join("")
    );
  return (
    header +
    qs
      .map((q, i) =>
        q
          ? text(
              line(
                ["Short task", "Valley", "Collection"][i],
                fmt(Math.min(q.value, q.target)) + " / " + fmt(q.target),
                "barrow green",
              ) +
                bar(q.value, q.target) +
                text(q.name, "questTitle") +
                mini(q.detail) +
                line(
                  text(q.reward, "gold"),
                  q.ready
                    ? btn("claim:" + i, "Claim", "mint")
                    : btn(
                        i === 2 ? "guide" : i ? "depth" : "close",
                        i === 2 ? "Book" : i ? "Gate" : "Mine",
                        "ghost",
                      ),
                ),
              "box quest",
            )
          : "",
      )
      .join("") +
    btn(
      "journal:1",
      ready ? "Claim medals • " + ready + " ready" : "See all medals",
      "wide ghost",
    )
  );
}
const unlocks = {
  10: [
    "The spring is flowing!",
    "Your permanent drill and boat are running. Record the finch on Surface, feed it with 10 L and collect its gifts while you mine.",
    "Visit the spring",
    "go:Surface",
    "River",
  ],
  25: [
    "Forge unlocked",
    "Queue 4 ore for each bar. Make 8 copper bars for stronger tools, or spend 6 on the next tank.",
    "Visit the forge",
    "go:Forge",
    "Forge",
  ],
  50: [
    "Research & relics",
    "Spend samples in the Lab. Equip Brass Float for earlier flooding. Dig fossils at the pond. Tap Chamber above the mine to restore the Ancient Crusher.",
    "Research a skill",
    "go:Lab",
    "Lab",
  ],
  150: [
    "Resonance and stars",
    "Open a level 5 item in Gear. Spend a spare, minerals and water to awaken it. The Resonance Engine helps you find rare inclusions.",
    "Inspect gear",
    "gear",
    "Forge",
  ],
  250: [
    "A second shaft",
    "Build the Excavator to mine a second biome while you work elsewhere. Pick a destination, then collect the hold or switch on automation.",
    "Inspect shafts",
    "shafts",
    "Forge",
  ],
  400: [
    "Time recovered",
    "The Chrono Engine extends offline time and speeds up river and garden work.",
    "Open chamber",
    "machine:4",
    "Forge",
  ],
  600: [
    "Power from water",
    "The Reactor turns incoming water into charges for machine overdrive.",
    "Open reactor",
    "machine:5",
    "Forge",
  ],
  100: [
    "The Great Flood",
    "Your Condenser is available in Chamber. You earned 3 Pearls. Keep digging for more, or plan a Great Flood. Try Crank drill and Copper tools to speed up your next shaft. The valley stays restored.",
    "See the shrine",
    "go:Shrine",
    "Prestige",
  ],
};
let unlocked = 0;

let livingTab = 0;

function livingBadge() {
  const w = s.living;
  const pending = w.pending >= 0,
    active = w.site >= 0;
  const site = L.sites[pending ? w.pending : w.site],
    event = L.events[w.event];
  let top = event ? event[0] + "  " + clock(w.seconds) : "";
  let bottom = pending
    ? "Explore • " + site[0] + " ›"
    : active
      ? (w.marks.length
          ? (w.site === L.VAULT ? "Seals " : "Crystals ") +
            (6 - w.marks.length) +
            "/6"
          : site[0]) +
        "  " +
        clock(w.remaining)
      : "";
  if (!top && !bottom) return "";
  return action(
    "living",
    (top ? text(top, "green") : "") + (bottom ? text(bottom, "gold") : ""),
    "pulse",
  );
}
function livingUI() {
  const w = s.living,
    site = L.sites[w.pending >= 0 ? w.pending : w.site],
    event = L.events[w.event];
  let body = tabs(["Now", "Finds", "Events"], livingTab, "livingTab");
  if (livingTab === 1)
    return (
      body +
      caption(
        w.found.filter(Boolean).length +
          " / 5 explored • " +
          (L.collection(s)
            ? "+5% water unlocked"
            : "Find all five for +5% water forever"),
      ) +
      rows(
        L.sites.map(([name, sec, img, desc], i) =>
          row(
            img,
            name,
            desc,
            text("×" + w.found[i], w.found[i] ? "green" : "sub"),
          ),
        ),
      ) +
      caption(
        "Discoveries wait for you. Their timers only run on the mining board.",
      )
    );
  if (livingTab === 2)
    return (
      body +
      caption(
        "After the first event, a new one starts every 5–12 minutes of play. Timers pause while away.",
      ) +
      rows(
        L.events.map(([name, sec, img, desc], i) =>
          row(
            img,
            name + " • " + clock(sec),
            desc,
            text("×" + w.seen[i], w.event === i ? "green" : "sub"),
          ),
        ),
      )
    );
  if (site) {
    body += text(
      line(
        icon(site[2]) + " " + site[0],
        w.pending >= 0 ? "Found!" : clock(w.remaining),
        "barrow gold",
      ) +
        text(site[3], "copy") +
        (w.pending >= 0
          ? btn(
              "explore",
              w.pending === L.RUINS
                ? "Recover loot"
                : "Explore now" + (site[1] ? " • " + clock(site[1]) : ""),
              "wide mint",
            )
          : bar(w.remaining, site[1]) +
            caption(
              (w.marks.length ? w.marks.length + " left • " : "") +
                "Paused until you return to the mine",
            )),
      "box findCard",
    );
  } else
    body += text(
      line("Next discovery", w.blocks + " breaks", "barrow gold") +
        mini(
          "Mine by hand or let your drills dig. Every find waits for you to explore it.",
        ) +
        btn(
          "livingTab:1",
          "View finds • " + w.found.filter(Boolean).length + "/5",
          "wide ghost",
        ),
      "box",
    );
  if (event)
    body += text(
      line(icon(event[2]) + " " + event[0], clock(w.seconds), "barrow green") +
        bar(w.seconds, event[1]) +
        text(event[3], "copy"),
      "box",
    );
  else
    body += text(
      line(
        "Next event",
        s.total ? clock(w.next) : "Start mining",
        "barrow green",
      ) +
        mini(
          "Events start automatically while you play. They pause while away.",
        ) +
        btn("livingTab:2", "See all events", "wide ghost"),
      "box",
    );
  return (
    body +
    line("Rare mineral chance", mult(G.rareMultiplier(s)), "box line") +
    btn("go:Mine", "Return to mine", "wide ghost")
  );
}

const rangeText = (b) => {
  const { start, end } = G.floorInfo(s, b);
  return "Depth " + start + (isFinite(end) ? "–" + end : "+");
};
function bitCard(b) {
  const { name, owned, key, cost } = G.bit(s, b);
  return text(
    line(
      rockImage(b, 2) + " " + name,
      owned ? "Fitted" : "Optional",
      "barrow gold",
    ) +
      mini(
        "+25% pick and drill damage in " +
          areas[b][0] +
          ". Permanent, including after floods.",
      ) +
      (owned
        ? ""
        : mini("Have " + fmt(s[key]) + " " + labels[key]) +
          btn(
            "fit:" + b,
            "Fit • " + cost + " " + labels[key],
            "wide " + (s[key] >= cost ? "mint" : "ghost"),
          )),
    "box",
  );
}
function shaftInfo(b) {
  const { layer, floor, count } = G.floorInfo(s, b);
  const key = raw(b);
  const hint =
    b === 0
      ? "Spend stone on picks and drills. A full tank at gate 10 starts the valley."
      : b === 1
        ? "Save 12 copper ore for gate 25. The forge opens on the other side."
        : b === 2
          ? "Smelt 4 copper per bar. Copper tools triple base damage. Save 6 bars for the tank and 10 for gate 50."
          : b === 3
            ? "Smelt iron for your tank and gate. Install the pump with 8 copper bars. Revisit Copper Hollow if needed."
            : b === 4
              ? "Iron tools triple base damage again. Fit the turbine in Drills before gate 100."
              : b === 12
                ? "Use atlas gold for the final tool temper. After gate 2000 the ocean has no bottom."
                : "Use " +
                  labels[key] +
                  " for the tank, gate and Forge → Tools. Each temper adds 4 base damage.";
  return text(
    line(G.layerNames[layer] + " layer", rangeText(b), "barrow green") +
      mini(
        "Floor " +
          floor +
          (isFinite(count) ? " of " + count : "") +
          " • New rocks " +
          G.hardness(b, 0, layer) +
          "–" +
          G.hardness(b, 4, layer) +
          " HP. Pick " +
          G.pickPower(s) +
          " • Drill " +
          G.drillPower(s) +
          " base.",
      ) +
      text(
        [0, 1, 2, 3, 4]
          .map((k) =>
            action(
              "mineral:" + (5 * b + k),
              rockImage(b, k),
              "",
              "Inspect " + minerals[b * 5 + k],
            ),
          )
          .join(""),
        "samples",
      ) +
      mini(minerals[5 * b + 2] + " yields " + labels[key] + ". " + hint) +
      mini(
        "Clear the survey bar to descend. Deeper layers harden new rocks by up to 10%." +
          (b ? " Look for a gold + on rich ore for an extra unit." : ""),
      ),
    "box",
  );
}
function mineUI() {
  let a = areas[s.region],
    b = G.band(s),
    at = G.atGate(s);
  const { floor, count } = G.floorInfo(s);
  const highlight =
    s.region !== b
      ? "Return"
      : at
        ? "Gate " + s.depth
        : "Floor " + floor + (isFinite(count) ? "/" + count : "");
  paint(
    title,
    text(
      action("depth", a[0], "biomeTitle", "Biome and gate requirements") +
        action("guide", icon("book"), "", "Mineral field guide") +
        action("depth", highlight, "green floorNum", "Biome floor and gate"),
      "line",
    ) +
      bar(s.done, G.quota(s)) +
      (s.deep.target >= 0 && s.deep.zone === s.region
        ? action(
            "dex",
            D.encounterName(s.deep.target) + " • " + s.deep.hp + " HP • Tap +",
            "enemyTitle",
          )
        : tracker()),
  );
  paint(
    over,
    livingBadge() +
      (T.chestCount(s)
        ? action("chest", icon("chest"), "floatChest new", "Open Drift Chest")
        : "") +
      (s.depth >= 15 ? action("abilities", "Skill", "floating") : ""),
  );
  const n = s.shells.reduce((a, b) => a + b, 0);
  const gate = G.canGate(s);
  paint(
    meter,
    text(
      action("waterInfo", icon("water"), "inlineInfo", "Water guide") +
        action(
          "waterInfo",
          line(fmt(s.water) + " / " + fmt(s.cap) + " L", pct(s) + "%") +
            waterBar(),
          "fill",
        ) +
        action(
          s.record >= 10 ? "release" : "waterInfo",
          icon("shell") + n,
          "inline",
        ) +
        btn(
          gate ? "depth" : s.record < 10 ? "waterInfo" : "release",
          gate ? "Gate" : s.record < 10 ? "Water?" : "Release",
          "mint",
        ),
      "meter",
    ) +
      action(
        "waterInfo",
        line("Drills +" + G.pressure(s) + "%", nextWater() + " ›"),
        "waterStatus wide",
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
  if (tab === 0 && s.region > 0 && !G.bit(s).owned) {
    const { key, cost, name } = G.bit(s);
    arr.push(
      row(
        rockImage(s.region, 2),
        name,
        "Permanent +25% damage here • " + cost + " " + labels[key],
        btn("localBit:" + s.region, "Inspect", "ghost"),
      ),
    );
  }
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
    if (s.journal.tips && s.record < 10 && it[6] > s.depth + 2) continue;
    const q = G.quote(s, it);
    let txt = it[1] + (it[7] && q.lv ? " " + q.lv : "");
    const part = { tip: 0, belt: 1, tray: 2 }[it[0]];
    if (part != null && s.world.ranks[part]) txt += " ★";
    let control = q.full
      ? text("Built", "green")
      : s.depth < it[6]
        ? action("depth", "D." + it[6], "price dim")
        : price("buy:" + i, q.res, q.cost, !q.reason);
    const watch = 10 * tab + i;
    const pinned = s.deep.shop === watch;
    const compare =
      it[7] && !q.full ? " • Lv " + q.lv + " → " + (q.lv + 1) : "";
    arr.push(
      row(
        action(
          "watch:" + watch,
          icon(it[3]) + (pinned ? "★" : ""),
          "watch",
          pinned ? "Unpin " + it[1] : "Pin " + it[1],
        ),
        txt,
        it[2] + compare,
        control,
      ),
    );
  }
  const quick =
    (s.journal.tips && s.record < 10 && s.living.pending < 0
      ? ""
      : action("living", "Events", "eventsLink", "Discoveries and events")) +
    action("quick", icon("chest"), "end", "Activities and boosts");
  return (
    tabs(["Tools", "Drills", "Water"], tab, "tab", quick) +
    (expanded
      ? mini(
          "Tap an upgrade icon to pin it in Next. Hold a resource above to learn where to get it.",
        )
      : "") +
    rows(arr) +
    (tab === 0 && (!s.region || G.bit(s).owned) ? bitCard(s.region) : "") +
    btn("depth", "Biome, ore & gate requirements", "wide ghost") +
    btn("help", "How to play", "wide ghost")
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
      line(
        "4 ore per bar",
        G.forgeRate(s) !== 1 ? mult(G.forgeRate(s)) + " speed" : "3s base time",
      ),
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
                G.gradeCost(s, i),
                s.grade === i && (i ? s.steel : s.bar) >= G.gradeCost(s, i),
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
      (G.has(s, 4, 0) || F.has(s, 29)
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
  return (
    scene +
    info +
    tabs(["Smelt", "Tools", "Queue"]) +
    (unlocked && tab === 1
      ? mini(
          "Tool grades affect every biome this run. Local bits are permanent and optional.",
        )
      : "") +
    body +
    (unlocked && tab === 1 ? bitCard(s.region) : "")
  );
}
const districtGates = [10, 0, 0, 0, 0, 150, 250, 400];
const districtPerks = [
  "Permanent drill and river boat",
  "Gardens, merchant and Meadow orders",
  "Hatchery and survey pier",
  "Longer overdrive or faster forge",
  "20h base offline time and auto smelting",
  "Extra water or faster breeding",
  "Harbour for 40h base offline time",
  "Trade port and observatory",
];
function surfaceGuide() {
  const n = G.town(s);
  return (
    text(
      "Lifetime deliveries • " +
        fmt(s.sent) +
        " L" +
        mini(
          "Water sent through mine gates, releases and overflow permanently restores surface districts. Spending water never rolls back a district.",
        ),
      "box",
    ) +
    text(
      "Irrigation pool • " +
        fmt(s.pool) +
        " L" +
        mini(
          "The same deliveries fill this spendable pool. Use 25 L for faster garden growth or a Meadow order. A survey pier uses 75 L per sample.",
        ),
      "box",
    ) +
    text(
      "Underground regions" +
        mini(
          "Finish the survey, fill the mine tank and pay the gate cost to reach a deeper region. Later districts also require a gate.",
        ),
      "box",
    ) +
    towns
      .map((name, i) =>
        text(
          line(
            (i < n ? "✓ " : "") + name,
            fmt(thresholds[i]) +
              " L" +
              (districtGates[i] ? " • Gate " + districtGates[i] : ""),
          ) + mini(districtPerks[i]),
          "box " + (i === n ? "green" : ""),
        ),
      )
      .join("") +
    btn("go:Surface", "Visit surface", "wide mint")
  );
}
function surfaceUI() {
  let n = G.town(s),
    gate = thresholds[n],
    pr = projects[sel];
  const map = '<div id="valley"></div>';
  const lockDepth = districtGates[n],
    needed = gate ? Math.max(0, Math.ceil(gate - s.sent)) : 0;
  const info = text(
    line(
      "Lifetime delivered",
      fmt(s.sent) + (gate ? " / " + fmt(gate) : "") + " L",
    ) +
      bar(s.sent, gate || s.sent) +
      line(
        n === 8 ? "Valley restored" : towns[n],
        (needed ? fmt(needed) + " L left" : "") +
          (lockDepth > s.record
            ? (needed ? " + " : "") + "Gate " + lockDepth
            : ""),
        "barrow gold",
      ) +
      mini(
        n < 8
          ? districtPerks[n]
          : "Keep sending water for irrigation, orders and research.",
      ) +
      line(
        "Spendable pool • " + fmt(s.pool) + " L",
        action("surfaceGuide", "Water guide ›", "green"),
      ) +
      (n >= 2
        ? action(
            "merchant",
            icon("crate") + " Travelling merchant ›",
            "marketLink",
          )
        : ""),
    "box districtInfo",
  );
  let body = "";
  if (tab === 3) body = wildlifeUI(n);
  else if (!n) body = lock("Open gate 10 to restore the Spring.");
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
        "Rank " +
          s.floods +
          " • " +
          s.pearls +
          " P" +
          (s.earned ? " +" + F.summary(s).total : ""),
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
    line(
      text((n ? towns[n - 1] : "Dry valley") + helpLink()),
      skyUI(),
      "line box",
    ) +
    map +
    (n ? sanctuaryStrip(n) : "") +
    info +
    tabs(["Projects", "Irrigation", "Activities", "Wildlife"]) +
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

function nextBoatPart() {
  const part = boatParts[s.parts];
  if (!part) return "Boat complete • Spend Notes at the travelling merchant.";
  const [name, cost] = part,
    missing = cost - s.notes;
  const lock =
    s.parts === 2 && G.town(s) < 3
      ? "Restore the Pond"
      : s.parts === 3 && G.town(s) < 5
        ? "Restore River Town"
        : "";
  return (
    name +
    " • " +
    cost +
    " Notes" +
    (lock
      ? " • " + lock
      : missing > 0
        ? " • " + missing + " more"
        : " • Ready to fit")
  );
}
function expeditionHelp() {
  return (
    text(
      text("Notes pay for permanent boat upgrades.", "green") +
        mini(
          "Every route earns Notes, even while you mine or play elsewhere. They carry over after a Great Flood.",
        ) +
        mini(
          s.parts
            ? "Fit each part in order on the Boat tab."
            : "Spend your first 6 Notes on the Lantern for a bonus gem when you hit all three buoys.",
        ) +
        mini(nextBoatPart()) +
        btn("tab:1", "Boat upgrades • " + fmt(s.notes) + " Notes", "wide mint"),
      "box",
    ) +
    text(
      text("Which route should I take?", "gold") +
        mini(
          "Main channel earns Notes fastest. Mud banks adds relic salvage. Crystal narrows adds Lab samples after gate 50.",
        ) +
        mini(
          "Autopilot repeats your route, even offline up to your cap. Switching routes restarts the timer.",
        ) +
        mini(
          "Each gold » skips 20 seconds. Hit all three in one trip for 1 extra Note.",
        ),
      "box",
    ) +
    text(
      text("Other ways to spend Notes", "gold") +
        mini(
          "The travelling merchant offers gear for Notes at the Meadow. Some wildlife requests also cost 2 Notes.",
        ) +
        (s.sent >= 210
          ? btn("merchant", "Visit merchant", "wide ghost")
          : mini("Send 210 L to restore the Meadow.")),
      "box",
    ) +
    btn("close", "Back to expeditions", "wide ghost")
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
        Math.round(sec / 60) +
          " min • " +
          notes * (s.parts >= 3 ? 2 : 1) +
          " Notes" +
          ["", " + " + (s.parts >= 4 ? 2 : 1) + " salvage", " + 1 sample"][i],
        btn(
          "sail:" + i,
          i === 2 && s.record < 50
            ? "Gate 50"
            : i === s.route && s.sailing
              ? "Sailing"
              : "Sail",
          s.route === i && s.sailing ? "mint" : "",
        ),
      ),
    ),
  );
  if (tab === 1)
    body = rows(
      boatParts.map(([a, n], j) =>
        row(
          ["power", "sail", "notes", "pier"][j],
          a,
          [
            "All 3 buoys add 1 gem",
            "+20% boat speed",
            "Double route Notes • Pond",
            "Double bank salvage • River Town",
          ][j],
          s.parts > j
            ? text("Fitted", "green")
            : price("boat:" + j, "notes", n, s.parts === j && s.notes >= n),
        ),
      ),
    );
  if (tab === 2)
    body = rows([
      row("notes", "Survey log", s.trips + " trips • " + s.notes + " notes"),
      row(
        "crate",
        "Mud bank salvage",
        s.salvage + " stored • 3 per relic fragment",
      ),
      row(
        "gear",
        "Machine salvage",
        fmt(s.deep.salvage) + " stored • 1 every 3 trips on any route",
      ),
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
    (tab === 0 ? map : "") +
    text(
      line(icon("notes") + " Willow Fork", s.charts + "/6 charted") +
        bar(s.sailing ? s.boat / duration : s.charts / 6) +
        line(
          s.sailing
            ? routes[s.route][0] +
                " • " +
                clock((duration - s.boat) / G.boatSpeed(s))
            : "Docked",
          "Autopilot " + toggler("toggle:autoBoat", s.autoBoat),
        ),
      "box",
    ) +
    (G.town(s)
      ? text(
          line(
            icon("notes") + " " + fmt(s.notes) + " Notes",
            btn("notesHelp", "What are Notes?", "ghost"),
            "barrow gold",
          ) +
            mini(
              s.parts < 4
                ? "Spend Notes on the Boat tab. " + nextBoatPart()
                : nextBoatPart(),
            ),
          "box",
        )
      : "") +
    tabs(["Map", "Boat", "Finds"]) +
    (G.town(s)
      ? (tab === 0
          ? caption(
              "Tap » to skip 20s • " +
                s.buoys +
                "/3 for +1 Note" +
                (s.parts ? " and a gem" : ""),
            )
          : tab === 1
            ? caption("Fit parts in order. Upgrades survive floods.")
            : "") +
        body +
        (tab === 0
          ? caption(
              "Base rewards per trip. Switching routes restarts the timer.",
            )
          : tab === 1 && s.sent >= 210
            ? btn("merchant", "Spend Notes on gear ›", "wide ghost")
            : "")
      : lock("Restore the Spring at gate 10."))
  );
}
const flowerIcon = ["flower", "leaf", "tree", "lily", "leaf", "flower", "lily"];
const cropColors = [
  "#70baff",
  "#75ef9d",
  "#ffe365",
  "#b99aff",
  "#5ae6d6",
  "#ffd9ad",
  "#ff81bc",
];
const gardenRewards = ["+2 scrap", " +4 boat notes", "+2 rubbings", "+1 gem"];
function gardenResult() {
  const g = s.garden;
  return (
    "+1 scrap" +
    (g.last < 0
      ? ""
      : " • " +
        flowers[g.last + 3] +
        " +" +
        g.matched +
        (g.bonus ? " • " + gardenRewards[g.last] : ""))
  );
}
function gardenUI() {
  const id = G.hybrid(s),
    net = G.irrigated(s),
    connected = net.has(2) && net.has(7),
    ready = G.ripe(s),
    on = s.gardenOn;
  const stage = ready
    ? "Ripe"
    : !on
      ? "Empty"
      : s.plantTime / G.cropDuration(s) < 0.2
        ? "Seeded"
        : s.plantTime / G.cropDuration(s) < 0.55
          ? "Sprouting"
          : s.plantTime / G.cropDuration(s) < 0.85
            ? "Growing"
            : "Budding";
  const title = sceneTitle("Water gardens");
  if (G.town(s) < 2)
    return (
      title +
      '<div id="gardenBox"></div>' +
      lock("Restore Meadow • send 210 L to the surface.")
    );
  const beds = text(
    s.plants
      .map((f, j) =>
        action(
          "bed:" + j,
          '<span style="color:' +
            cropColors[f] +
            '">' +
            (j ? "B" : "A") +
            " • " +
            flowers[f] +
            "</span>" +
            mini(
              ready
                ? "Tap to harvest"
                : !on
                  ? "Choose seeds"
                  : (net.has(j ? 7 : 2) ? "Connected" : "Dry pipe") + " ›",
            ),
          "bedLink",
        ),
      )
      .join(""),
    "bedLinks",
  );
  const controls = text(
    line(
      stage +
        (on && !ready
          ? " • " + clock((G.cropDuration(s) - s.plantTime) / G.gardenSpeed(s))
          : ""),
      ready
        ? btn("collect", "Harvest both", "mint")
        : !on
          ? btn("plant", "Plant both", "mint")
          : action("gardenHelp", "How to grow ›", "green"),
    ) +
      bar(on ? s.plantTime : 0, G.cropDuration(s)) +
      line(
        s.fed ? "Irrigated • 2×" : "Free spring",
        "Auto harvest " + toggler("toggle:autoPlant", s.autoPlant),
      ) +
      mini(
        ready
          ? "Tap a ripe bed to harvest both."
          : !on
            ? "Choose seeds for A and B. Plant both to start."
            : s.autoPlant
              ? "Both beds harvest and replant automatically. Tap a bed to tend it."
              : "When ripe, tap either bed to collect both crops.",
      ) +
      (s.harvest
        ? mini(
            "Harvests " +
              fmt(s.harvest) +
              (s.garden.last === -2 ? "" : " • Last " + gardenResult()),
          )
        : ""),
    "box cropStatus",
  );
  const pair =
    id < 0
      ? "Choose a pair in Nursery"
      : flowers[id + 3] + " • " + (s.breeds[id] % 3) + " / 3";
  let body = text(
    line(
      connected ? "Both linked" : "Connect both beds",
      btn("gardenHelp", "Guide", "ghost"),
    ) +
      mini(
        "Tap pipes to rotate. Blue channels must reach A and B for a hybrid. " +
          (!net.has(7) && net.has(11) && s.channels[11] === 12
            ? "Rotate the pipe below B once."
            : ""),
      ) +
      line("Hybrid", pair) +
      mini(
        "Every harvest gives 1 workshop scrap. Matching pairs also advance the hybrid.",
      ),
    "box",
  );
  if (tab === 1)
    body =
      caption("Tap a bed to select its seed.") +
      beds +
      btn("gardenHelp", "Seed and harvest guide", "wide ghost");
  if (tab === 2)
    body =
      rows([
        row(
          "water",
          "Irrigate next crop",
          "25 L from pool • half the time<br>" + fmt(s.pool) + " L left",
          toggler("toggle:irrigate", s.irrigate),
        ),
        ...pairs.map(([a, b], i) =>
          row(
            flowerIcon[i + 3],
            flowers[i + 3],
            flowers[a] +
              " + " +
              flowers[b] +
              "<br>Every 3 matches • " +
              gardenRewards[i],
            text(
              s.breeds[i] >= 3 ? "✓ " + s.breeds[i] : s.breeds[i] + "/3",
              "green",
            ),
          ),
        ),
      ]) +
      caption(
        "Three matches unlock the hybrid as a seed. Sun reed opens at 6 harvests. Mist lily also improves large water drops.",
      );
  return (
    title +
    '<div id="gardenBox"></div>' +
    controls +
    (tab === 1 ? "" : beds) +
    tabs(["Pipes", "Seeds", "Nursery"]) +
    body
  );
}
function gardenHelp() {
  return (
    caption(
      "Both beds share one timer. They start with Bluebell and River mint in the Meadow.",
    ) +
    [
      [
        "1 • Plant",
        "Tap bed A or B to choose a reusable seed. Changing seed restarts both beds. Soil shows new seeds, shoots, leaves, buds and finally open flowers.",
      ],
      [
        "2 • Grow",
        "Free spring water grows every crop in 10 minutes. Nursery irrigation spends 25 L from the surface pool at planting for 5 minutes. Research makes both faster. Tend each bed once to trim another 10%.",
      ],
      [
        "3 • Harvest",
        "With auto harvest on, both flowers are collected and replanted immediately, even offline. Switch it off to pick ripe blooms yourself. Each harvest yields 1 scrap for Gear and can drop equipment.",
      ],
      [
        "4 • Breed",
        "Tap a pipe to rotate it. Connect both beds to the blue inlet at harvest for a hybrid match. The nursery lists combinations and payouts. Unconnected beds still grow.",
      ],
    ]
      .map(([a, b]) => text(a + mini(b), "box"))
      .join("") +
    btn("close", "Back to garden", "mint wide")
  );
}
let bed = 0,
  pendingSeed = -1;
function seedPicker() {
  const growing = s.gardenOn;
  return (
    caption(
      (growing ? "Growing " : "Selected ") +
        flowers[s.plants[bed]] +
        " • " +
        (bed ? "B" : "A"),
    ) +
    (growing
      ? btn(
          "tend",
          s.garden.tended & (1 << bed)
            ? "Already tended"
            : "Tend • save 10% of grow time",
          "wide " + (s.garden.tended & (1 << bed) ? "ghost" : "mint"),
        )
      : "") +
    (pendingSeed >= 0
      ? text(
          "Plant " +
            flowers[pendingSeed] +
            "?" +
            mini(
              "This restarts the shared timer for both beds. Current irrigation carries over.",
            ) +
            btn("confirmSeed", "Restart and plant", "wide mint") +
            btn("cancelSeed", "Keep growing", "wide ghost"),
          "cache",
        )
      : mini("Seeds are reusable. Change one bed at a time.") +
        rows(
          flowers.map((name, i) =>
            row(
              flowerIcon[i],
              '<span style="color:' + cropColors[i] + '">' + name + "</span>",
              G.seedOpen(s, i)
                ? "Available"
                : i === 2
                  ? "Reach 6 harvests"
                  : "Breed in Nursery",
              btn(
                "seed:" + i,
                s.plants[bed] === i
                  ? "Selected"
                  : G.seedOpen(s, i)
                    ? "Choose"
                    : "Locked",
                s.plants[bed] === i ? "mint" : "ghost",
              ),
            ),
          ),
        ))
  );
}
function pickCrop() {
  if (!G.collect(s)) return;
  lastCrop = s.harvest;
  chime();
  toast("Picked both • " + gardenResult(), 3000);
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
        clock((900 - s.digTime) / G.digRate(s)),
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
const shrine = floodUI({
  line,
  text,
  btn,
  action,
  bar,
  mini,
  caption,
  tabs,
  icon,
  sceneTitle,
});
function shrineUI() {
  return shrine.draw(s);
}
const templeCanvas = document.createElement("canvas");
templeCanvas.width = 224;
templeCanvas.height = 80;
let ceremony = null,
  lastShrine = 0;
function animateShrine(now) {
  const box = $("#floodTemple");
  if (box) {
    if (!box.contains(templeCanvas)) box.append(templeCanvas);
    landscapeShrine(
      templeCanvas.getContext("2d"),
      s.floods,
      s.motion ? now / 1000 : 0,
    );
  }
  if (modal !== "ceremony" || !ceremony) return;
  const elapsed = (now - ceremony.start) / 1000;
  const stage =
    elapsed < 1.6
      ? 0
      : elapsed < 3.8
        ? 1
        : elapsed < 5.7
          ? 2
          : elapsed < 7.6
            ? 3
            : 4;
  if (stage !== ceremony.stage) {
    ceremony.stage = stage;
    if (stage === 4) {
      chime();
      pop("floodResult");
      return;
    }
    tone(
      [140, 180, 330, 520][stage],
      0.8,
      0.045,
      "sine",
      [70, 400, 660, 1040][stage],
    );
    $("#floodPhase").textContent = [
      "Drills retract",
      "Water fills the shaft",
      "Pearls rise to the surface",
      "The shrine awakens",
    ][stage];
  }
  floodScene($("#floodFilm").getContext("2d"), s.floods, elapsed, ceremony);
}
function shrineAction(a, i) {
  const ui = shrine.ui,
    p = ui.plan;
  switch (a) {
    case "shTab":
      ui.tab = i;
      panel.scrollTop = 0;
      break;
    case "shSub":
      ui.sub = i;
      panel.scrollTop = 0;
      break;
    case "branch":
      ui.branch = i;
      ui.sel = 10 * i;
      break;
    case "node":
      ui.sel = i;
      break;
    case "planNode":
      if (
        F.canAdd(s, p.cart, i) &&
        F.spending(p) + F.cost(i) <= F.summary(s).total + s.pearls
      ) {
        p.cart.push(i);
        chime();
      } else toast("More Pearls needed");
      break;
    case "buyNode":
      if (!p.cart.length && F.purchase(s, i)) {
        chime();
        toast("Unlocked " + F.nodes[i][0]);
      }
      break;
    case "undo":
      p.cart.pop();
      p.camp = -1;
      break;
    case "clearTree":
      p.cart = [];
      p.camp = -1;
      break;
    case "bless":
      if (p.chosen.includes(i)) p.chosen = p.chosen.filter((k) => k !== i);
      else if (F.slots(s.floods + 1) === 1) p.chosen = [i];
      else if (p.chosen.length < F.slots(s.floods + 1)) p.chosen.push(i);
      else toast("Deselect a blessing first");
      break;
    case "redraw":
      if (F.reroll(s)) {
        p.chosen = p.chosen.filter((k) => F.offers(s).includes(k));
        chime();
      }
      break;
    case "lockBless":
      F.pin(s, s.flood.pin === i ? -1 : i);
      break;
    case "camp":
      p.camp = [1, 51, 101][i];
      break;
    case "modifier":
      p.mod = i;
      break;
    case "trial":
      p.trial = i;
      p.tier = 0;
      break;
    case "difficulty":
      if (F.allowed(s, p.trial, i)) p.tier = i;
      else toast("Win " + F.tiers[i - 1] + " first");
      break;
    case "masterAuto":
      s.flood.auto = 1 - s.flood.auto;
      break;
    case "quitTrial":
      pop("quitTrial");
      break;
    case "abandon":
      close();
      if (G.abandon(s)) toast("Trial ended • Shaft progress kept");
      break;
    case "editPlan":
      close();
      ui.tab = 2;
      panel.scrollTop = 0;
      break;
    case "flood": {
      if (modal !== "review" || !F.validPlan(s, p)) {
        toast("Review your choices before flooding");
        break;
      }
      const previous = {
        tiles: s.tiles,
        region: s.region,
        layer: G.floorInfo(s).layer,
      };
      const result = G.flood(s, p);
      if (!result) break;
      save();
      go("Mine");
      ceremony = {
        ...previous,
        result,
        start: time(),
        stage: -1,
        gear: s.floods >= 5 ? E.name(s.gear.log[0][0]) : "",
      };
      lastGear = s.gear.total;
      if (s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        pop("ceremony");
        animateShrine(time());
      } else {
        chime();
        pop("floodResult");
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
function guideUI() {
  const b = Math.floor(sel / 5),
    n = s.marks[sel] || 0,
    req = [1, 10, 50, 100, 500, 1000, 10000],
    next = req.find((x) => x > n) || 10000;
  if (tab === 1)
    return (
      sceneTitle("Field guide") +
      btn("atlas", "All 130 minerals & mastery ›", "wide mint") +
      tabs(["Minerals", "Fossils", "Biomes"]) +
      picture("Fossils", 381, 682) +
      btn("go:Fossils", "Visit the workshop", "wide")
    );
  if (tab === 2)
    return (
      sceneTitle("Field guide") +
      btn("atlas", "All 130 minerals & mastery ›", "wide mint") +
      tabs(["Minerals", "Fossils", "Biomes"]) +
      rows(
        areas.map(([name], j) =>
          row(
            rockImage(j, 2),
            name,
            rangeText(j) +
              "<br>" +
              labels[raw(j)] +
              " • " +
              (s.claimed[j]
                ? "Surveyed"
                : j <= G.band(s)
                  ? "Open"
                  : "Gate " + G.gates[j - 1]),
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
  const specimen = (i) => rockImage(Math.floor(i / 5), i % 5);
  const spread = picture(
    "Minerals",
    272,
    453,
    '<span class="specimen">' + specimen(sel) + "</span>",
  );
  return (
    sceneTitle("Field guide") +
    btn("atlas", "All 130 minerals & mastery ›", "wide mint") +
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
        mini(
          rangeText(b) +
            " • " +
            G.hardness(b, sel % 5, 0) +
            (G.hardness(b, sel % 5, 0) === G.hardness(b, sel % 5, 2)
              ? ""
              : "–" + G.hardness(b, sel % 5, 2)) +
            " HP • " +
            (sel % 5 === 2 && b
              ? "Drops " + labels[raw(b)] + ". Gold + gives one extra."
              : sel % 5 === 4
                ? "Rare • Chance of gems and map pieces."
                : "Stone and collection rewards."),
        ) +
        mini(
          "Pin to guide drills. Find the first four minerals for 3 samples.",
        ) +
        line("Mined", fmt(n) + " / " + fmt(next)) +
        bar(n, next),
      "box",
    ) +
    btn("visit:" + b, b === s.region ? "Back to mine" : "Travel here", "wide") +
    req
      .map((r, j) =>
        line(
          (n >= r ? "✓ " : "• ") + fmt(r),
          rewards[j],
          "line box " + (n >= r ? "green" : r === next ? "gold" : ""),
        ),
      )
      .join("") +
    bitCard(b)
  );
}
const machineArt = document.createElement("canvas");
machineArt.width = 224;
machineArt.height = 94;
machineArt.onclick = (e) => {
  const r = machineArt.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 224) / r.width,
    y = ((e.clientY - r.top) * 94) / r.height;
  run(
    "machine:" +
      (y < 46
        ? Math.floor(x / 56)
        : 4 + Math.min(2, Math.max(0, Math.floor((x - 28) / 56)))),
  );
};
let lastMachine = 0;
const views = {
  Depths: () =>
    Depth.hub(s, { btn, action, text, line, mini, bar, icon, row, rows }),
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
// Start loading the garden sprite sheet as soon as its district opens.
let gardenSheet;
const board = document.createElement("canvas");
board.width = 887;
function render() {
  if (!dialog.open && s.journal.intro && page === "Mine" && saving)
    pop("welcome");
  resources();
  play.hidden = page !== "Mine";
  $("#drawer").hidden = page !== "Mine";
  $("#drawer").textContent = expanded ? "▼ Back to mine" : "▲ Expand upgrades";
  $("#drawer").setAttribute("aria-expanded", String(expanded));
  $("#app").classList.toggle("expanded", expanded && page === "Mine");
  $("#app").classList.toggle("aurora", !!s.deep.skin);
  paint(panel, activityFind() + views[page]());
  const artBox = $("#machineArt");
  if (artBox && !artBox.contains(machineArt)) artBox.append(machineArt);
  const target = page === "Mine" && s.journal.tips ? goal()[2] : "";
  for (const el of panel.querySelectorAll(".focusStep"))
    el.classList.remove("focusStep");
  if (target.startsWith("tab:")) {
    const focus =
      +target.slice(4) === tab ? (tab === 2 ? "tank" : "buy:0") : target;
    panel
      .querySelector('[data-act="' + focus + '"]')
      ?.classList.add("focusStep");
  }
  if (page === "Surface") {
    const box = $("#valley");
    if (!box.contains(valleyCanvas)) box.append(valleyCanvas);
    drawValley();
  }
  if (!gardenSheet && G.town(s) >= 2) {
    gardenSheet = atlas("Gardens");
    gardenSheet.addEventListener("load", on, { once: true });
  }
  const garden = page === "Gardens";
  if (garden || page === "Fossils") {
    const h = garden ? 824 : 776;
    if (board.height !== h) board.height = h;
    const target = garden ? $("#gardenBox") : $("#fossilBox");
    target.className = "scene";
    if (!target.contains(board)) target.append(board);
    target.classList.toggle("artLoading", !atlas(page).complete);
    activityArt(board, s, page, cell);
  }
  if (
    dialog.open &&
    modal !== "backup" &&
    modal !== "load" &&
    modal !== "nickname"
  )
    showDialog();
  if ($("#floodTemple")) animateShrine(time());
  $("#app").classList.toggle("quiet", !s.motion);
  dirty = false;
}

function showDialog() {
  let h = "",
    body = "",
    t = G.tank(s),
    a = areas[G.band(s)];
  const pair = (n, v) => line(n, text(v, "green"), "line box");
  if (modal === "source") {
    h = sourceTitle;
    body =
      caption(sourceInfo) +
      btn("bag", "Open inventory", "wide mint") +
      btn("close", "Close", "wide ghost");
  } else if (modal === "localBit") {
    h = areas[s.region][0];
    body =
      shaftInfo(s.region) +
      bitCard(s.region) +
      btn("depth", "Check gate costs", "wide ghost");
  } else if (modal === "sanctuary") {
    h = "Sanctuary";
    body = sanctuary(s, G.town(s), sanTab, petId, sanMsg);
  } else if (modal === "nickname") {
    h = "Name your friend";
    body =
      caption(
        W.species[petId][0] +
          " • Up to 14 letters, numbers, spaces or hyphens. Clear to reset.",
      ) +
      '<input id="petName" aria-label="Companion name" maxlength="14" value="' +
      String.fromCharCode(...s.san.names[petId]) +
      '">' +
      btn("keepName", "Save name", "wide mint") +
      btn("pet:" + petId, "Cancel", "wide ghost");
  } else if (modal === "seedPicker") {
    h = "Choose seeds";
    body = seedPicker();
  } else if (modal === "gardenHelp") {
    h = "Growing flowers";
    body = gardenHelp();
  } else if (modal === "surfaceGuide") {
    h = "Water and districts";
    body = surfaceGuide();
  } else if (modal === "equipment") {
    h = "Equipment";
    body = locker(s, gearTab, gearView, gearId, gearMsg);
  } else if (modal === "hunt") {
    h = "Treasure maps";
    body = text(treasure.hub(s, huntTab, huntMessage), "treasureHub");
  } else if (modal === "cavern") {
    h = T.caves[s.treasure.run.id][0];
    body = treasure.cavern(s);
  } else if (modal === "confirmBulk") {
    h = "Open stored chests?";
    body =
      caption(
        "Take supplies and all tier bonuses from " +
          Math.min(100, T.chestCount(s)) +
          " chests. This skips the option to choose boosts.",
      ) +
      btn("takeAll", "Take supplies", "wide mint") +
      btn("huntTab:3", "Go back", "wide ghost");
  } else if (modal === "buffs") {
    h = "Buffs & equipment";
    body = buffsUI();
  } else if (modal === "weather") {
    h = "Valley forecast";
    body = forecast();
  } else if (modal === "living") {
    h = "Living water";
    body = livingUI();
  } else if (modal === "welcome") {
    const old = s.total > 0;
    h = old ? "Water & pressure" : "Bring back the spring";
    body =
      picture(
        "Surface",
        260,
        330,
        "",
        s.record < 10 ? "filter:sepia(.95) brightness(.75)" : "",
      ) +
      text(
        old
          ? "Your shaft is safe. Here’s what the water does."
          : "The valley has dried up. Hold the glowing blue crack to fill the tank below the mine.",
        "introLine",
      ) +
      text(
        icon("water") +
          " Keep water for faster drills. At 50%, submerged rocks yield " +
          (50 + E.bonus(s, 3) + 15 * F.has(s, 16)) +
          "% more water.",
        "copy",
      ) +
      text(
        icon("surface") +
          " " +
          (s.record < 10
            ? "Finish depth 10 with 100 L. Send 60 L through the gate to restore the spring and power a permanent drill."
            : "Release water to harvest shells and restore the surface. Save a full tank for your next gate."),
        "copy",
      ) +
      mini(
        "Tap Next for your current goal. Expand upgrades to browse the whole list. Tap a buff beside the mine to inspect it.",
      ) +
      btn(
        "begin",
        old ? "See water levels" : "Show me where to mine",
        "wide mint",
      ) +
      btn("skip", "Skip guided tips", "wide ghost");
  } else if (modal === "unlock") {
    const [name, detail, cta, id, img] = unlocks[unlocked];
    h = name;
    body =
      picture(img, img === "Prestige" ? 408 : 268, 395) +
      caption(detail) +
      btn(id, cta, "wide mint") +
      btn("close", "Continue", "wide ghost");
  } else if (modal === "notesHelp") {
    h = "Expeditions & Notes";
    body = expeditionHelp();
  } else if (modal === "waterInfo") {
    h = "Your reservoir";
    body = waterGuide();
  } else if (modal === "goals") {
    h = "Goals & rewards";
    body = goalsUI();
  } else if (modal === "bag") {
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
      (G.band(s) >= 4 && F.next(s)
        ? text(
            line(
              "Gate " + a[1] + " reward",
              "+" + F.next(s).value + " Pearls",
              "barrow gold",
            ) +
              mini(
                (s.earned ? F.summary(s).total + " ready to bank. " : "") +
                  "Claim by starting a new shaft at the Pearl shrine. Your valley stays restored.",
              ) +
              (s.record >= 100
                ? btn("go:Shrine", "Preview Great Flood", "wide ghost")
                : ""),
            "box",
          )
        : "") +
      (G.mapped(s)
        ? mini(
            "Known floors • 5× base survey credit. Shorter mapped surveys also speed up guaranteed water and ore.",
          )
        : "") +
      (s.region !== G.band(s)
        ? note(
            "Visiting " +
              areas[s.region][0] +
              ". Return to the current shaft to advance.",
          ) + btn("visit:" + G.band(s), "Return to shaft", "wide mint")
        : "") +
      (s.record < 10
        ? note(
            "Mine through depth 10 and fill the tank. Sending 60 L restores the spring and starts a permanent drill.",
          )
        : "") +
      (can
        ? caption(
            "Keep " +
              fmt(s.cap * 0.4) +
              " L • Collect " +
              G.exposed(s, s.cap * 0.4) +
              " shells" +
              (s.shards ? " • Include " + fmt(s.shards) + " L overflow" : ""),
          )
        : "") +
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
        ? btn(
            "gate",
            "Open • Send " + fmt(s.cap * 0.6 + s.shards) + " L",
            "wide mint",
          )
        : btn("close", "Keep mining", "wide ghost")) +
      shaftInfo(G.band(s)) +
      bitCard(G.band(s)) +
      btn("guide", "Field guide & travel", "wide ghost");
  } else if (modal === "release") {
    h = "Release water";
    body = s.record < 10 ? waterGuide() : releasePreview();
  } else if (modal === "settings") {
    h = "Aquifer";
    body =
      caption("Water Miner • 0.10.1 • Local save") +
      btn("welcome", "Replay onboarding", "wide mint") +
      btn("next", "Field notes & next unlock", "wide ghost") +
      btn("goals", "Goals, medals & tips", "wide ghost") +
      btn("living", "Discoveries & events", "wide ghost") +
      line(
        "Sound",
        text(
          btn("soundTest", "Test", "ghost") + toggler("toggle:sound", s.sound),
          "center",
        ),
        "box line",
      ) +
      pair("Drill sound", toggler("motor", s.deep.drillSound)) +
      mini(
        "Uses the main Sound switch. Tap after unlocking your phone to resume audio.",
      ) +
      (window.AudioContext || window.webkitAudioContext
        ? line(
            "Use audio clips",
            toggler("toggle:clips", !!s.clips),
            "box line",
          ) + mini("If you hear nothing, try clips and tap Test.")
        : "") +
      ["motion", "haptic", "autoHold", "awayBoost"]
        .map((k, j) =>
          pair(
            ["Motion", "Vibration", "Tap to keep mining", "Use boosts away"][j],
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
    const topics = [
      [
        "Mine",
        "Mining and floors",
        "Hold and slide across rocks. Start with cyan seams for water, then spend 8 stone on a tip. A drill costs 30 stone and 10 L. Fill the survey bar to descend. The top counter shows your floor inside this biome. Tap the title for gate costs, local ore and a permanent bit.",
      ],
      [
        "Water",
        "Water and pressure",
        "A quarter tank speeds drills. At half, wet rocks in the flooded row give extra water. At three quarters a second row floods and rare minerals are more likely. Fill the tank and finish the survey to open a gate. Releasing water below shells collects them.",
      ],
      [
        "Guide",
        "Minerals and travel",
        "The book beside your floor lists five minerals per biome. Pin one to focus drills. Mining milestones pay rewards and the first four finds grant 3 samples. Return to older regions for materials. Only your deepest region advances the survey.",
      ],
      [
        "Tools",
        "Tools, drills and skills",
        "Tools improve manual hits. Drills work while you are away. Use the Water tab for tank capacity, pumps and shell upgrades. Tap Skill from depth 15 for timed abilities. A local bit adds 25% damage to both pick and drills in one biome.",
      ],
      [
        "Forge",
        "Forge and gates",
        "After gate 25, queue four ore per bar. Copper and iron tool grades triple base damage in sequence. Below gate 100, spend local materials and gems on deeper tools. Gate 75 needs a pump, gate 100 a turbine. Tap the biome name to check before spending.",
      ],
      [
        "Surface",
        "Surface restoration",
        "Gate 10 delivers water for a permanent drill. Lifetime deliveries unlock districts. Spend the separate pool safely on irrigation, homes and optional boosts. The first project per district is free. Meadow orders turn 25 L into a bundle every two minutes for more projects.",
      ],
      [
        "Friends",
        "Sanctuary and companions",
        "On Surface tap a yellow !, then feed a friend for 10 L. Hearts mean requests, parcels mean gifts. Use Friends to revisit recorded animals any time. Homes speed gifts. Activate a Friendly animal at Lv 2 for its bonus. Tap a sparkle for loot.",
      ],
      [
        "River",
        "River expeditions",
        "Your boat repeats trips from the Spring. Tap buoys to save time. Notes buy boat upgrades and equipment. Choose the banks for relic salvage or the deeper route for samples. Changing routes resets voyage progress.",
      ],
      [
        "Gardens",
        "Water gardens",
        "Meadow grows two beds together. Pick seeds by tapping a bed. Blue pipes to both beds enable hybrid breeding. Each harvest gives scrap for gear. Auto harvest replants even offline. Turn it off to pick ripe flowers yourself.",
      ],
      [
        "Fossils",
        "Fossil workshop",
        "Restore Pond and open gate 50. Excavate the slab or wait 15 minutes for an automatic dig. Spend rubbings on clues. Complete a skeleton for a permanent exhibit bonus. Three duplicates fill a missing piece.",
      ],
      [
        "Lab",
        "Research",
        "Open gate 50. Spend samples on a branch in order. Each node shows the permanent benefit before you buy. Earn more samples from mineral collections, the survey pier and expeditions.",
      ],
      [
        "Relics",
        "Relics and sets",
        "After gate 50, equip relics for passive bonuses. Collect fragments from rare minerals, geodes and salvage. Craft with 10 fragments, then improve your relics. Find all three in a set and equip two for extra water.",
      ],
      [
        "Gear",
        "Gear and merchant",
        "Your first chest or gate 10 grants a pick. Open Gear to equip, craft from scrap, salvage spares or choose an away loadout. Collect sets for bonuses. Trade opens at Meadow, with new stock every six hours. Mastery parts apply automatically.",
      ],
      [
        "Maps",
        "Maps, daily jobs and chests",
        "Five map pieces buy a cavern trip. Win for gear and a chest. Each first clear adds 1% water. Check Finds for discoveries and Daily for contracts. Tap the chest beside shop tabs for stored boosts. Six Drift Chests can wait, plus separate reward chests.",
      ],
      [
        "Events",
        "Events, buffs and goals",
        "Tap an icon under your resources for its timer and effect. In Mine, tap Events for underground discoveries and random bonuses. Start a site when ready. Goals pay milestone rewards and medals add permanent stats.",
      ],
      [
        "Shrine",
        "Great Flood",
        "Open gate 100 for 3 Pearls, or gate 150 if you started at depth 101. One flood earns one rank. Plan upgrades in Tree, then choose blessings and challenges in Next run. Review before committing. Records shows the next rank and biome mastery. Your shaft, ordinary tools and ore reset. Your sanctuary, gear, local bits, research and collections carry over.",
      ],
      [
        "Depths",
        "Ancient Depths",
        "Tap Next for your next unlock, mineral mastery, supply calendar and journal. At depth 50 the Chamber opens. Parts come from encounters, fossil digs and mining. Every third voyage gives salvage. Restore the Condenser and split incoming water to fund advanced machines. Floods preserve restored machines, water stores, field notes and awakened gear.",
      ],
      [
        "Away",
        "Offline progress and saves",
        "Drills and background activities run up to your offline limit. Drills park at a funded gate after 20 minutes. Check Buffs → Mastery for your cap. Settings lets you export a save before moving devices.",
      ],
    ];
    body = text(
      topics
        .sort((a, b) => Number(b[0] === page) - Number(a[0] === page))
        .map(
          ([id, title, tip]) =>
            "<details " +
            (id === page ? "open" : "") +
            "><summary>" +
            title +
            "</summary>" +
            mini(tip) +
            "</details>",
        )
        .join(""),
      "manual",
    );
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
      btn("next", "Ancient Depths • What’s next?", "wide mint") +
      (s.record >= 50
        ? btn("machines", "Machinery & water network", "wide ghost")
        : "") +
      btn("hunt", "Maps • Finds • Daily contracts", "wide mint") +
      rows(
        [
          row(
            "chest",
            "Drift Chest" +
              (T.bonusCount(s) ? " + " + T.bonusCount(s) + " rewards" : ""),
            s.chests.length +
              "/" +
              F.chestCap(s) +
              " • " +
              (!s.chestStarted
                ? "Build a drill"
                : s.chests.length >= F.chestCap(s)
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
            "Rank " +
              s.floods +
              " • " +
              s.pearls +
              " P" +
              (s.earned ? " +" + F.summary(s).total : ""),
            btn("go:Shrine", "Visit"),
          ),
        ].filter(
          (_, i) => !s.journal.tips || s.record >= [0, 10, 25, 50, 100][i],
        ),
      ) +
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
            s.depth < 15
              ? "D.15"
              : s.blast > 0
                ? clock(s.blast / G.skillRate(s, 54))
                : "Aim",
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
            s.depth < 35
              ? "D.35"
              : s.hydro
                ? clock(s.hydro / G.skillRate(s, 56))
                : "Fire",
          ),
        ),
        row(
          "drill",
          "Overdrive",
          "Double speed • 3 power",
          btn(
            "boost",
            s.depth < 75 ? "D.75" : s.boost ? clock(s.boost) : "Start",
          ),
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
    h = "Chests • " + T.chestCount(s) + " stored";
    body = treasure.openChest(s);
  } else if (modal === "boosts") {
    h = "Boost belt";
    body = beltUI() + btn("close", "Back to mine", "wide ghost");
  } else if (modal === "review") {
    h = "The Great Flood";
    body = shrine.review(s);
  } else if (modal === "quitTrial") {
    h = "Abandon challenge?";
    body =
      caption(
        "Remove the restriction immediately. Keep the shaft and its rewards, but forfeit this challenge’s bonus and medal.",
      ) +
      btn("close", "Keep trying", "wide mint") +
      btn("abandon", "Abandon challenge", "wide danger");
  } else if (modal === "ceremony") {
    h = "The Great Flood";
    body =
      '<canvas width="224" height="190" id="floodFilm" aria-hidden="true"></canvas><div id="floodPhase" class="center gold"></div>' +
      btn("skipFlood", "Skip ceremony", "wide ghost");
  } else if (modal === "floodResult") {
    const earned = ceremony.result,
      milestone = F.milestones.find(([k]) => k === s.floods);
    h = "Flood Rank " + s.floods;
    body =
      '<div id="floodTemple"></div>' +
      text(
        (milestone
          ? text(milestone[1], "gold") + mini(milestone[2])
          : "A new shaft") +
          line("+" + earned[1] + " Pearls", s.pearls + " saved") +
          mini(
            (earned[7]
              ? F.trials[earned[5]][0] + " • " + F.tiers[earned[6]] + " won<br>"
              : "") +
              (ceremony.gear ? "Gear • " + ceremony.gear + "<br>" : "") +
              "Start at depth " +
              s.flood.start +
              " • " +
              F.phase(s),
          ) +
          mini(s.flood.chosen.map((i) => F.blessings[i][0]).join(" + ")),
        "box",
      ) +
      btn("close", "Start mining", "wide mint") +
      btn("go:Shrine", "Visit shrine", "wide ghost");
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
  if (e.crystal >= 7) {
    if (
      e.crystal >= 8 &&
      s.motion &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      canvas.animate(
        [{ filter: "brightness(1.65) saturate(1.6)" }, { filter: "none" }],
        320,
      );
    const n = D.names[s.region * 10 + e.crystal];
    tone(800 + 100 * e.crystal, 0.25, 0.035, "sine", 1800);
    if (e.crystal >= 8 || s.deep.counts[s.region * 10 + e.crystal] === 1)
      toast(D.rarity[D.grades[e.crystal]] + " • " + n + "! See Minerals", 2900);
  }
  if (e.ancient) {
    chime();
    toast("Ancient seam • +1 Pearl at your next flood", 3200);
  } else if (e.quake) toast("Seismic mining • Board damaged");
  if (e.crit) tone(295, 0.12, 0.052, "sawtooth", 49);
  if (e.burst) tone(235, 0.26, 0.042, "sine", 1350);
  if (e.cascade)
    setTimeout(
      () => tone(280 + e.cascade * 110, 0.14, 0.03, "triangle", 650),
      e.cascade * 75,
    );
  if (e.broken && e.manual && !e.cascade) crunch();
  if (
    e.crit &&
    s.motion &&
    e.manual &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches
  )
    canvas.animate(
      [
        { transform: "translateY(2px)" },
        { transform: "translateX(-2px)" },
        { transform: "none" },
      ],
      120,
    );
  if (e.manual && !e.cascade) {
    tone(
      e.broken ? 395 + Math.min(8, Math.floor(s.journal.combo / 5)) * 24 : 285,
      0.1,
      0.058,
      "triangle",
      e.broken ? 170 : 125,
    );
    if (s.haptic && navigator.vibrate && e.crit) navigator.vibrate(15);
  } else if (page === "Mine" && !e.cascade && !e.manual && !e.blast)
    drillSound();
  if (e.litres && page === "Mine" && !e.cascade)
    setTimeout(() => tone(495, 0.11, 0.029, "sine", 825), 160);
  if (
    e.broken &&
    page === "Mine" &&
    (e.golden || e.geode || e.burst || e.chain)
  ) {
    if (!e.cascade || e.geode || e.golden)
      toast(
        e.geode
          ? "Geode! +3 gems • +1 fragment"
          : e.golden
            ? "Gold! +5 stone • +1 gem"
            : e.burst
              ? "Water burst! +" + fmt(e.litres) + " L"
              : "Chain ×" + (e.chain + 1),
        1300,
      );
    chime();
  } else if (e.broken && s.total === 1 && s.journal.tips)
    toast("Water collected! Tap the tank to learn why.", 2600);
  else if (e.broken && e.kind === 4 && page === "Mine") {
    toast(minerals[e.id] + " found!", 1250);
    chime();
  } else if (e.up && page === "Mine") {
    const { floor, layer } = G.floorInfo(s);
    toast(
      G.layerNames[layer] + " layer • Floor " + floor + " • Depth " + s.depth,
      1200,
    );
    chime();
  }
  if (e.prize) {
    chime();
    toast(
      e.prize === 6
        ? "Vault opened! +6 gems • +2 fragments"
        : "+1 gem • " + s.living.marks.length + " left",
      1200,
    );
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
        G.strike(s, j, false, (e) => notifyHit({ ...e, blast: true }), 1e5);
    tone(110, 0.38, 0.045, "triangle", 20);
    stop();
    return;
  }
  if (
    time() < nextPick &&
    !(s.living.site === L.VAULT && s.living.marks.includes(i))
  )
    return;
  const rock = s.tiles[i];
  const enemy = s.deep.target;
  const pending = s.living.pending;
  G.strike(s, i, true, notifyHit);
  if (enemy >= 0 && s.deep.target < 0) {
    chime();
    toast(
      D.encounterName(enemy) +
        " cleared • " +
        (enemy < 7
          ? D.encounters[enemy][1]
          : "Ancient water, gear and a blueprint"),
      3000,
    );
  }
  if (pending < 0 && s.living.pending >= 0) {
    chime();
    toast("Discovery! " + L.sites[s.living.pending][0] + " • Tap Events", 3200);
  }
  nextPick = time() + 600 / (1 + G.comboSpeed(s) / 100);
  if (rock !== s.tiles[i] && (held >= 0 || autopick) && !G.atGate(s)) {
    let best = -1,
      max = -Infinity;
    s.tiles.forEach((v, k) => {
      let dist =
        Math.abs((i % 8) - (k % 8)) +
        Math.abs(Math.floor(i / 8) - Math.floor(k / 8));
      let value =
        (v.geode ? 14 : 0) +
        (v.golden ? 16 : 0) +
        (rock.water && v.water ? 5 : 0) +
        (rock.kind === v.kind ? 2 : 0) -
        dist;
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
// Only the mining surface owns a hold. Menus can still scroll and save codes
// keep native text selection. The pick itself uses Pointer Events.
for (const name of [
  "touchstart",
  "touchmove",
  "contextmenu",
  "selectstart",
  "dragstart",
]) {
  canvas.addEventListener(
    name,
    (e) => {
      if (e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
}
document.addEventListener("touchend", enableAudio, {
  capture: true,
  passive: true,
});
canvas.onpointerdown = (e) => {
  if (e.cancelable) e.preventDefault();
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
    enableAudio();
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
      run("bed:" + (cell === 2 ? 0 : 1));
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
  lesson = null;
  const [a, arg, val] = str.split(":"),
    i = +arg,
    j = +val;
  on();
  tone(395, 0.055, 0.012, "square", 435);
  if (Depth.handle(s, a, i, j, { go, toast, chime })) return;
  if (a === "drawer") {
    stop();
    expanded = !expanded;
    panel.scrollTop = 0;
    return;
  }
  if (a === "watch") {
    s.deep.shop = s.deep.shop === i ? -1 : i;
    return toast(s.deep.shop < 0 ? "Unpinned" : "Pinned in Next");
  }
  if (a === "showPin") {
    go("Mine");
    tab = Math.floor(s.deep.shop / 10);
    expanded = true;
    requestAnimationFrame(() =>
      panel
        .querySelector('[data-act="watch:' + s.deep.shop + '"]')
        ?.scrollIntoView({ block: "center" }),
    );
    return;
  }
  if (page === "Shrine" && shrineAction(a, i)) return;
  if (
    modal === "equipment" &&
    [
      "gearTab",
      "gearBack",
      "inspect",
      "rack",
      "kitStats",
      "fillKit",
      "wearKit",
      "autoKit",
      "autoScrap",
      "wear",
      "improve",
      "retune",
      "recycle",
      "make",
      "fuse",
      "trade",
    ].includes(a)
  )
    return gearAction(a, i, j);
  if (a === "go") {
    go(arg);
    return;
  }
  if (
    [
      "waterInfo",
      "welcome",
      "settings",
      "help",
      "review",
      "bag",
      "depth",
      "control",
      "quick",
      "abilities",
      "boosts",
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
    case "hunt":
      hunt(0);
      break;
    case "huntTab":
      hunt(i);
      break;
    case "probe": {
      const msg = T.dive(s, i);
      if (msg) {
        chime();
        hunt(1, "Shipwreck • " + msg);
      } else tone(590, 0.23, 0.021, "sine", 720);
      break;
    }
    case "salvage": {
      const msg = T.investigate(s, i, j);
      if (msg) {
        chime();
        hunt(1, T.sources[i][1] + " • " + msg);
      }
      break;
    }
    case "cash": {
      const msg = T.claim(s, i);
      if (msg) {
        chime();
        hunt(2, msg);
      }
      break;
    }
    case "swap":
      if (T.reroll(s, i)) hunt(2, "New contract • progress starts now");
      break;
    case "enter":
      if (!T.begin(s, i)) return hunt(0, "Collect five map pieces to enter.");
      chime();
      pop("cavern");
      break;
    case "delve":
      if (s.treasure.run) pop("cavern");
      break;
    case "digCell": {
      const r = s.treasure.run,
        score = r?.score;
      if (!T.dig(s, i)) return;
      if (r.finished) {
        if (T.won(r)) chime();
        dialog.scrollTop = 0;
      } else if (r.score > score) {
        tone(480 + Math.min(17, r.score) * 28, 0.11, 0.025, "triangle", 1100);
        if (s.haptic) navigator.vibrate?.(12);
      } else if (r.id === 4) tone(150, 0.12, 0.03, "sawtooth", 70);
      break;
    }
    case "fuel":
      if (!T.refuel(s))
        return toast("Need " + fmt(T.waterCost(s)) + " L in the mine tank");
      chime();
      break;
    case "settle": {
      const completed = s.treasure.run,
        msg = T.settle(s);
      if (msg) {
        chime();
        hunt(
          0,
          msg +
            (T.won(completed)
              ? " • Gear found! " + E.name(s.gear.log[0][0])
              : ""),
        );
      }
      break;
    }
    case "bulk":
      pop("confirmBulk");
      break;
    case "takeAll": {
      const count = Math.min(100, T.chestCount(s));
      const stats = snapshot(),
        total = s.gear.total;
      for (let x = 0; x < count; x++) if (!G.take(s, -1)) break;
      chime();
      hunt(
        3,
        count +
          " chests opened • " +
          (s.gear.total - total) +
          " gear drops • " +
          changes(stats).join(" • "),
      );
      break;
    }
    case "begin":
    case "skip":
      s.journal.intro = false;
      s.journal.tips = a === "begin";
      if (s.total > 50) s.journal.coach |= 1023;
      go("Mine");
      if (a === "begin" && s.total) pop("waterInfo");
      break;
    case "buffIcon":
    case "buffs":
      focusBuff = a === "buffIcon" ? activeBuffs()[i]?.name : "";
      buffsTab = 0;
      pop("buffs");
      break;
    case "gear":
      openGear();
      break;
    case "merchant":
      openGear(3);
      break;
    case "master":
      buffsTab = 1;
      s.world.newCount = 0;
      pop("buffs");
      break;
    case "buffTab":
      buffsTab = i;
      if (i === 1) s.world.newCount = 0;
      dialog.scrollTop = 0;
      break;
    case "weather":
      pop("weather");
      break;
    case "wildlife":
      go("Surface");
      if (G.town(s)) openSan();
      break;
    case "sanTab":
      openSan(i);
      break;
    case "house":
      openSan(1, i);
      break;
    case "pet":
      openSan(0, i);
      break;
    case "petName":
      petId = i;
      pop("nickname");
      break;
    case "keepName":
      if (!S.rename(s, petId, $("#petName").value))
        return toast("Use letters A-Z, numbers, spaces or hyphens.");
      openSan(0, petId, "Saved");
      break;
    case "discover":
      findOnMap();
      break;
    case "allGifts": {
      const result = S.collectAll(s);
      if (result) {
        chime();
        openSan(0, -1, result);
      }
      break;
    }
    case "petSkill": {
      const ok = S.skill(s, i, G);
      if (ok) chime();
      openSan(
        0,
        i,
        ok
          ? S.skills[i]
          : s.san.charge[i] < S.recharge
            ? "Still charging"
            : i === 6
              ? "Launch a boat first"
              : "Rested credit is full",
      );
      break;
    }
    case "gift": {
      const result = S.collect(s, i);
      if (result) {
        chime();
        openSan(0, i, "Collected • " + result);
      }
      break;
    }
    case "job":
    case "feed": {
      const old = S.rank(s, i);
      if (S.give(s, i, a === "job")) {
        chime();
        openSan(
          0,
          i,
          (S.rank(s, i) > old ? S.stages[old] + "! " : "") +
            (a === "job"
              ? "Request complete • +2 scrap"
              : "Fed " + S.name(s, i)),
        );
      } else
        openSan(
          0,
          i,
          a === "job"
            ? "Check the timer and materials below."
            : "Need 10 L and a ready snack timer.",
        );
      break;
    }
    case "team":
      if (!S.toggle(s, G.town(s), i))
        openSan(0, i, "Need a free slot • Unlock at Lv 2, 10 and 20.");
      else
        openSan(
          0,
          i,
          S.team(s, i) ? "Added • " + S.name(s, i) : "Companion removed",
        );
      break;
    case "buildHome": {
      const done = S.build(s, G.town(s), i);
      if (done) chime();
      openSan(
        1,
        i,
        done
          ? S.homes[i][0] + " level " + s.san.homes[i]
          : "Check your pool and material totals.",
      );
      break;
    }
    case "flow":
      if (S.setFlow(s, G.town(s), i, j)) sanMsg = "";
      break;
    case "spot":
      sight(i);
      break;
    case "goals":
      journalTab = 0;
      pop("goals");
      break;
    case "journal":
      journalTab = i;
      if (!dialog.open) pop("goals");
      dialog.scrollTop = 0;
      break;
    case "claim": {
      const reward = J.claim(s, i);
      if (reward) {
        chime();
        toast("Earned " + reward);
        journalTab = 0;
      }
      break;
    }
    case "medals": {
      const n = J.claimMedals(s);
      if (n) {
        chime();
        toast("★ " + n + " permanent bonuses");
        dialog.scrollTop = 0;
      }
      break;
    }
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
    case "living":
      livingTab = 0;
      pop("living");
      break;
    case "livingTab":
      livingTab = i;
      dialog.scrollTop = 0;
      break;
    case "explore": {
      const id = s.living.pending,
        complete = L.collection(s);
      if (!L.explore(s, G.random)) return;
      go("Mine");
      chime();
      toast(
        (id === L.RUINS
          ? "+3 fragments • +1 sample"
          : id === L.CAVERN
            ? "Mine the violet crystals"
            : id === L.VAULT
              ? "Tap all six gold seals"
              : L.sites[id][0] + " is flowing!") +
          (!complete && L.collection(s) ? " • +5% water forever" : ""),
        2800,
      );
      break;
    }
    case "motor":
      s.deep.drillSound = 1 - s.deep.drillSound;
      if (s.deep.drillSound) drillSound(true);
      break;
    case "soundTest":
      testSound();
      break;
    case "toggle":
      if (arg === "clips") {
        mute();
        s.clips = !s.clips;
        if (s.sound) testSound();
        break;
      }
      if (arg === "sound") {
        if (s.sound) {
          s.sound = false;
          mute();
        } else testSound();
        break;
      }
      if (arg === "tips") {
        s.journal.tips = !s.journal.tips;
        break;
      }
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
      let prev = G.town(s),
        first = s.record < s.depth,
        depth = s.depth;
      G.gate(s);
      close();
      go("Mine");
      save();
      chime();
      toast(
        G.town(s) > prev
          ? towns[prev] + " restored!"
          : F.challengeDone(s) && depth === F.targets[s.flood.tier]
            ? "Challenge won! Flood to collect the medal."
            : depth >= 100
              ? "Gate " +
                depth +
                " • " +
                F.summary(s).total +
                " Pearls ready at the shrine"
              : areas[s.region][0],
      );
      if (s.depth === 11 && first) {
        go("Surface");
        tab = 2;
        toast("Spring restored • permanent drill!");
      }
      if (first && s.journal.tips && unlocks[depth]) {
        unlocked = depth;
        pop("unlock");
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
      if (!G.canRelease(s))
        return toast("No releases left • Gates still drain freely");
      const shells = G.release(s, l);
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
        n = G.gradeCost(s, i);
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
    case "notesHelp":
      pop("notesHelp");
      break;
    case "steer": {
      const third = s.buoys === 2;
      if (G.steer(s)) {
        chime();
        toast(
          third
            ? "All buoys • +1 Note" + (s.parts ? " and +1 gem" : "")
            : "20 seconds faster!",
        );
      }
      break;
    }
    case "sail":
      if (!G.town(s)) return toast("Restore the Spring at gate 10");
      if (i === 2 && s.record < 50)
        return toast("Open gate 50 to reach Crystal narrows");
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
      toast(boatParts[i][0] + " fitted • " + boatParts[i][2]);
      break;
    }
    case "rotate": {
      const m = s.channels[cell];
      if (m <= 0) return toast("Select a channel first");
      s.channels[cell] = ((m << 1) & 15) | (m >> 3);
      tone(580, 0.09, 0.04, "sine", 820);
      break;
    }
    case "bed":
      if (G.ripe(s)) {
        pickCrop();
        break;
      }
      bed = i;
      pendingSeed = -1;
      cell = bed ? 7 : 2;
      pop("seedPicker");
      break;
    case "seed":
      if (!G.seedOpen(s, i)) return toast("See Nursery for unlocks");
      if (s.plants[bed] === i) {
        close();
        break;
      }
      if (s.gardenOn) {
        pendingSeed = i;
        dialog.scrollTop = 0;
        break;
      }
      s.plants[bed] = i;
      close();
      toast("Selected " + flowers[i] + " • Tap Plant both");
      break;
    case "confirmSeed":
      if (G.plant(s, bed, pendingSeed)) {
        chime();
        close();
        toast("Planted " + flowers[pendingSeed] + " • Both beds restart");
      } else {
        close();
        toast("Harvest both before planting.");
      }
      break;
    case "cancelSeed":
      close();
      break;
    case "tend":
      if (G.tend(s, bed)) {
        close();
        chime();
        toast("Tended " + flowers[s.plants[bed]] + " • Saved 10%");
      } else if (G.ripe(s)) {
        close();
        pickCrop();
      } else toast("Tend once per bed each crop");
      break;
    case "plant":
      if (G.plant(s, 0, s.plants[0])) {
        chime();
        toast("Planted both beds");
      }
      break;
    case "collect":
      pickCrop();
      break;
    case "gardenHelp":
      pop("gardenHelp");
      break;
    case "surfaceGuide":
      pop("surfaceGuide");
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
    case "skipFlood":
      if (modal === "ceremony") {
        chime();
        pop("floodResult");
        animateShrine(time());
      }
      break;
    case "pin":
      s.pin = sel === s.pin ? -1 : sel;
      break;
    case "localBit":
      pop("localBit");
      break;
    case "mineral":
      go("Guide");
      sel = i;
      break;
    case "fit": {
      const { cost, key, name } = G.bit(s, i);
      if (!G.fit(s, i)) return toast("Need " + cost + " " + labels[key]);
      chime();
      toast(name + " fitted • Permanent +25% damage here");
      break;
    }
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
      if (!T.chestCount(s))
        return toast(
          s.chestStarted
            ? "Next in " + clock(1200 - s.chestTime)
            : "Let a drill break five rocks",
        );
      tone(
        450 + 100 * T.tier(s),
        0.22,
        0.02,
        "triangle",
        900 + 180 * T.tier(s),
      );
      pop("chest");
      break;
    case "take": {
      const total = s.gear.total,
        extra = lootText(s, T.tier(s)),
        b = G.chestRegion(s);
      if (!G.take(s, i)) return toast("Belt full • use a boost first");
      chime();
      let msg =
        (i < 0
          ? "+" + (b ? 4 : 12) + " " + labels[raw(b)]
          : rewards[i][0] + " in your belt") + (extra ? " • " + extra : "");
      if (s.gear.total > total) {
        const [id, , status] = s.gear.log[0];
        msg +=
          " • " +
          (status === 2
            ? "Salvaged +" + E.scrapValue(id) + " scrap"
            : E.tiers[E.tier(id)] + " " + E.name(id));
        lastGear = s.gear.total;
      }
      if (i < 0) {
        close();
        toast(msg, 3800);
      } else {
        pop("boosts");
        toast(msg, 3000);
      }
      break;
    }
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
      if (s.boost) return toast("Overdrive active • " + clock(s.boost));
      if (s.depth < 75 || s.power < 3) return toast("Need 3 stored power");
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
  const dataSave = W.migrate(L.migrate(J.migrate(JSON.parse(data))));
  const v = E.migrate(T.migrate(dataSave, Math.min(Date.now(), dataSave.at))),
    base = G.fresh();
  S.migrate(v);
  F.migrate(v);
  D.migrate(v);
  v.bits ??= 0;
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
  if (
    !valid(v) ||
    !F.valid(v) ||
    !D.valid(v) ||
    !L.valid(v.living) ||
    !W.valid(v.world) ||
    !T.valid(v) ||
    !S.valid(v, G.town(v)) ||
    !Number.isInteger(v.bits) ||
    v.bits < 0 ||
    v.bits >= 8192 ||
    !E.valid(v)
  )
    throw Error();
  for (let k of Object.keys(base))
    if (
      !(k in v) ||
      typeof base[k] !== typeof v[k] ||
      Array.isArray(base[k]) !== Array.isArray(v[k])
    )
      throw Error();
  if (
    Object.entries(base.journal).some(
      ([k, x]) => typeof x !== typeof v.journal[k],
    ) ||
    !Array.isArray(v.journal.ranks) ||
    v.journal.ranks.length !== J.tracks.length ||
    !v.journal.ranks.every((x) => Number.isInteger(x) && x >= 0 && x <= 8) ||
    !Number.isInteger(v.journal.job) ||
    v.journal.job < 0 ||
    !Number.isInteger(v.journal.collections) ||
    v.journal.collections < 0 ||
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

function snapshot() {
  const stats = {};
  for (const key of new Set([
    "stone",
    "copper",
    "iron",
    "bar",
    "steel",
    "gems",
    "samples",
    "fragments",
    "bundles",
    "notes",
    "rubbings",
    ...areas.map((_, i) => raw(i)),
  ]))
    stats[key] = s[key] || 0;
  stats.pieces = s.treasure.pieces;
  stats.scrap = s.gear.scrap;
  stats.bonusChests = T.bonusCount(s);
  return stats;
}
function changes(before) {
  const after = snapshot();
  return Object.keys(before)
    .filter((k) => after[k] > before[k])
    .map(
      (k) =>
        "+" +
        fmt(after[k] - before[k]) +
        " " +
        (labels[k] ||
          (k === "scrap"
            ? "scrap"
            : k === "bonusChests"
              ? "reward chests"
              : "map pieces")),
    );
}
function awayReport(sec, span, r, old, stats, ranks, limit) {
  const elapsed = (n) =>
    Math.floor(n / 3600) + "h " + Math.floor((n / 60) % 60) + "m";
  const t = s.treasure;
  const loot = s.world.ranks
    .map((n, i) =>
      n > ranks[i] ? W.drops[i][0] + " • " + W.dropText(i, n - ranks[i]) : "",
    )
    .filter(Boolean);
  const stock = changes(stats);
  const next = [
    S.giftCount(s) &&
      btn(
        "sanTab:0",
        "Sanctuary • " + S.giftCount(s) + " gifts saved",
        "wide mint",
      ),
    T.waiting(s) &&
      btn(
        "huntTab:1",
        "Investigate finds • " + T.waiting(s) + " waiting",
        "wide mint",
      ),
    T.ready(s) &&
      btn("huntTab:2", "Claim contracts • " + T.ready(s), "wide mint"),
    (t.run || T.maps(s)) &&
      btn(
        t.run ? "delve" : "hunt",
        t.run
          ? "Resume cavern"
          : "Explore • " + T.maps(s) + (T.maps(s) === 1 ? " map" : " maps"),
        "wide mint",
      ),
    T.chestCount(s) &&
      btn(
        "chest",
        "Open " +
          T.chestNames[T.tier(s)] +
          " chest • " +
          T.chestCount(s) +
          " saved",
        "wide",
      ),
  ]
    .filter(Boolean)
    .join("");
  return (
    text(
      line("Away " + elapsed(sec), elapsed(span) + " credited", "barrow gold") +
        bar(span, limit) +
        mini(
          "Production saved with the " +
            E.kitNames[s.gear.away < 0 ? s.gear.active : s.gear.away] +
            " loadout." +
            (sec > span + 1
              ? " Offline limit reached." +
                (s.world.ranks[W.TIME] === 8
                  ? ""
                  : " Find Tide clocks on river trips to extend it.")
              : ""),
        ),
      "box",
    ) +
    (loot.length ? text(loot.join("<br>"), "payout") : "") +
    (T.waiting(s)
      ? text(
          T.sources
            .filter((_, i) => t.waiting[i])
            .map((x) => x[1])
            .join(" • "),
          "green center copy",
        )
      : "") +
    (next ? text(next, "returnLinks") : "") +
    (stock.length
      ? text("Supplies gained" + text(stock.join(" • "), "copy"), "box gold")
      : "") +
    (s.parked ? note("Drills parked • open gate " + s.depth) : "") +
    text(
      [
        ["Depth", old + " → " + s.depth],
        ["Blocks", fmt(r[0])],
        ["Trips", r[1]],
        ["Harvests", r[2]],
        ["Fossils", r[3]],
        ["New Drift Chests", r[4]],
        ["Delivered", fmt(r[5]) + " L"],
      ]
        .map(([name, v]) => line(name, v, "barrow"))
        .join(""),
      "box",
    )
  );
}

function resume() {
  const prevTrial = s.flood.trial,
    prevWin = F.challengeDone(s),
    prevSeam = s.flood.seam;
  const sec = Math.max(0, (Date.now() - s.at) / 1000);
  if (sec >= 1) {
    const prevWins = s.deep.wins.reduce((a, b) => a + b),
      prevGear = s.gear.total,
      prevHarvest = s.harvest,
      oldRanks = [...s.world.ranks],
      old = s.depth,
      stats = snapshot(),
      limit = G.limit(s) * 3600,
      r = G.offline(s, sec);
    if (sec >= 60) {
      report = awayReport(
        sec,
        Math.min(sec, limit),
        r,
        old,
        stats,
        oldRanks,
        limit,
      );
      if (prevTrial === 6 && s.flood.trial === -1)
        report =
          text("Speedrunner timed out • Shaft progress kept", "payout") +
          report;
      if (!prevWin && F.challengeDone(s))
        report =
          btn("go:Shrine", "Challenge won • Review flood", "wide mint") +
          report;
      if (!prevSeam && s.flood.seam)
        report =
          text("Ancient seam • +1 Pearl at your next flood", "payout") + report;
      const wins = s.deep.wins.reduce((a, b) => a + b) - prevWins;
      if (wins)
        report =
          text("Encounters won • " + wins + " • Loot collected", "payout") +
          report;
      if (D.ownedShafts(s))
        report =
          btn(
            "shafts",
            "Background shafts • " +
              s.deep.crew.reduce((n, c) => n + D.load(c), 0) +
              " stored",
            "wide ghost",
          ) + report;
      if (s.harvest > prevHarvest)
        report =
          text(
            "Garden • " +
              (s.harvest - prevHarvest) +
              " harvests • +" +
              (s.harvest - prevHarvest) +
              " base scrap",
            "payout",
          ) + report;
      if (s.gear.total > prevGear)
        report =
          btn(
            "gear",
            "Gear found • " + (s.gear.total - prevGear) + " • View",
            "wide mint",
          ) +
          mini(gearInfo(s, s.gear.log[0][0])) +
          report;
      if (!dialog.open || ["hunt", "cavern", "chest", "away"].includes(modal))
        pop("away");
    }
  }
  lastGear = s.gear.total;
  lastCrop = s.harvest;
  trackHunt();
  seenTown = G.town(s);
  lastDrop = s.world.newCount;
  save();
  on();
}
let hidden = false;
function pause() {
  if (hidden) return;
  stop();
  save();
  hidden = true;
  // Discard interrupted iOS audio graphs. Rebuild on the first trusted gesture.
  mute();
}
function wake() {
  if (!hidden) return;
  hidden = false;
  if (s.sound) enableAudio();
  resume();
  frameTime = time();
}
window.addEventListener("pagehide", pause);
window.addEventListener("pageshow", wake);
document.addEventListener("visibilitychange", () =>
  document.hidden ? pause() : wake(),
);
dialog.addEventListener("close", () => {
  if (!dialog.open && modal === "welcome") s.journal.intro = false;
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
  clicking = !!e.target.closest("button, #valley");
});
for (let ev of ["pointerup", "pointercancel"])
  document.addEventListener(ev, () => {
    clicking = false;
  });
let prevPieces = 0,
  prevFinds = 0,
  prevMaps = 0;
let lastGear = 0,
  lastCrop = 0;
function trackHunt() {
  prevPieces = s.treasure.pieces;
  prevFinds = T.waiting(s);
  prevMaps = T.maps(s);
}
let lastDrop = 0;
let carry = 0,
  lastDraw = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (hidden) return;
  if (page === "Depths" && machineArt.isConnected && now - lastMachine > 70) {
    chamber(
      machineArt.getContext("2d"),
      s,
      s.motion ? now / 1000 : 0,
      Depth.ui.m,
    );
    lastMachine = now;
  }
  const dt = frameTime ? Math.max(0, (now - frameTime) / 1000) : 0;
  frameTime = now;
  if (dt > 5) {
    resume();
    return;
  }
  if (T.dayAt(Date.now()) > s.treasure.day) {
    T.sync(s);
    on();
  }
  carry += dt;
  if (page === "Mine" && !dialog.open && held >= 0 && now >= nextPick)
    tap(held);
  while (carry >= 0.1) {
    if (modal === "cavern" && dialog.open) T.tick(s, 0.1);
    const w = s.living,
      oldEvent = w.event,
      oldFind = w.pending,
      oldSite = w.site;
    const enemy = s.deep.target;
    const trial = s.flood.trial,
      won = F.challengeDone(s);
    G.step(
      s,
      0.1,
      page === "Mine" && !expanded && !dialog.open ? notifyHit : null,
      false,
      held,
      page === "Mine" && !expanded && !dialog.open,
    );
    if (enemy >= 0 && s.deep.target < 0 && !dialog.open) {
      chime();
      toast(D.encounterName(enemy) + " cleared • Rewards collected");
    }
    if (trial === 6 && s.flood.trial < 0)
      toast("Time up • Trial ended, progress kept");
    else if (!won && F.challengeDone(s)) {
      chime();
      toast("Challenge won! Flood to claim your reward");
    }
    if (w.event !== oldEvent && w.event >= 0) {
      on();
      chime();
      toast(L.events[w.event][0] + " • " + L.events[w.event][3], 3600);
    } else if (w.pending >= 0 && oldFind < 0) {
      on();
      chime();
      toast("Discovery! " + L.sites[w.pending][0] + " • Tap Events", 3100);
    } else if (oldSite >= 0 && w.site < 0) {
      on();
      if (
        oldSite === L.VAULT &&
        w.remaining === 0 &&
        w.marks.length === 0 &&
        noticeTime < time()
      )
        toast("Vault closed • Gems kept");
    }
    carry -= 0.1;
  }
  if (seenTown < G.town(s)) {
    seenTown = G.town(s);
    chime();
    toast(towns[seenTown - 1] + " restored!");
    on();
  }
  if (!dialog.open) {
    if (T.waiting(s) > prevFinds) {
      chime();
      toast("Discovery! Open Maps → Finds", 2800);
    } else if (T.maps(s) > prevMaps) {
      chime();
      toast("Map ready! Tap Maps to explore a cavern.", 3200);
    } else if (s.treasure.pieces > prevPieces && noticeTime < now)
      toast("Map piece found • " + (s.treasure.pieces % 5) + " / 5");
  }
  trackHunt();
  if (s.harvest > lastCrop && page === "Gardens" && !dialog.open) {
    chime();
    toast("Harvested • " + gardenResult(), 3100);
  }
  lastCrop = s.harvest;
  if (s.gear.total > lastGear) {
    const [id, origin, status] = s.gear.log[0];
    if (status !== 2 && origin !== 8 && origin !== 9) {
      const tier = E.tier(id);
      tone(500 + tier * 100, 0.24, 0.03, "triangle", 960 + tier * 125);
      if (!dialog.open) {
        toast(E.tiers[tier] + " • " + gearInfo(s, id) + " • Open Gear", 3400);
        if (s.motion)
          $("#toast").animate(
            [
              {
                transform: "translateX(-50%) scale(.88)",
                filter: "brightness(2)",
              },
              {
                transform: "translateX(-50%) scale(1)",
                filter: "brightness(1)",
              },
            ],
            { duration: 350 },
          );
      }
      on();
    }
  }
  lastGear = s.gear.total;
  if (s.world.newCount > lastDrop) {
    const i = s.world.log[0];
    chime();
    toast("Rare find! " + W.drops[i][0] + " • " + W.dropText(i, 1), 3400);
    on();
  }
  lastDrop = s.world.newCount;
  if (page === "Surface" && s.motion && !dialog.open && now - lastValley > 75) {
    drawValley();
    lastValley = now;
  }
  if (
    (page === "Shrine" || modal === "ceremony" || modal === "floodResult") &&
    now - lastShrine > 40
  ) {
    animateShrine(now);
    lastShrine = now;
  }
  if ((dirty || now - lastUI > 500) && !clicking) {
    render();
    lastUI = now;
  }
  if (page === "Mine" && !expanded && now - lastDraw > (s.motion ? 30 : 60)) {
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
