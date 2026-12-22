import * as D from "./depths.js?v=0.10.0";
import * as G from "./game.js?v=0.10.0";
import * as E from "./equipment.js?v=0.10.0";
import { areas, fmt, raw, labels, shop } from "./data.js?v=0.10.0";
import { specimen } from "./strata.js";
import { gemArt } from "./depth-art.js?v=0.10.0";
export const pages = [
  "Next",
  "Chamber",
  "Water",
  "Shafts",
  "Minerals",
  "Records",
  "Supplies",
  "Journal",
  "Awaken",
];
export const ids = [
  "next",
  "machines",
  "network",
  "shafts",
  "atlas",
  "dex",
  "daily",
  "achieve",
  "awaken",
];
const icons = [
  "book",
  "gear",
  "water",
  "drill",
  "gem",
  "crown",
  "chest",
  "notes",
  "hammer",
];
const gates = [0, 50, 100, 250, 5, 15, 10, 10, 150];
export const ui = { tab: 0, b: 0, k: 0, m: 0, c: 0, gear: 0 };
export const stockNames = {
  parts: "Parts",
  plans: "Blueprints",
  salvage: "Salvage",
  pure: "Distilled",
  energy: "Energy",
  ancient: "Ancient water",
  rubbings: "Rubbings",
};
const ways = {
  parts: "Break 150 rocks, clear an encounter or finish a fossil slab.",
  plans: "Break 600 rocks or clear a guardian.",
  salvage: "Finish 3 river trips per piece.",
  pure: "Restore the Condenser and route surface water to Distil.",
  ancient: "Defeat guardians or open a Lost Reservoir.",
  rubbings: "Finish slabs in the Fossil Workshop.",
};
export const sources = {
  parts: "go:Mine",
  plans: "go:Mine",
  salvage: "go:River",
  pure: "network",
  ancient: "go:Mine",
  rubbings: "go:Fossils",
};
export function ready(s) {
  const d = s.deep;
  return (
    s.record >= 10 &&
    (D.day() > d.last ||
      D.objectives(s).some(([, v, n], i) => v >= n && !(d.medals & (1 << i))) ||
      d.crew.some((c) => D.load(c) >= D.capacity(c)))
  );
}
export function hub(
  s,
  { btn, action, text, line, mini, bar, icon, row, rows },
) {
  const d = s.deep,
    t = ui.tab;
  const card = (title, body, tag = "") =>
    text(line(title, tag, "barrow gold") + body, "box");
  const link = (i, label = pages[i]) => btn(ids[i], label + " ›", "wide ghost");
  const items = (cost) =>
    cost
      .map((x) => {
        const [k, n, id] = x,
          has = D.amount(s, x),
          b = Math.floor(id / 10);
        return action(
          k === "mineral" ? "spec:" + id : sources[k],
          line(
            k === "mineral" ? D.names[id] : stockNames[k],
            fmt(has) + " / " + n + " ›",
            "barrow " + (has >= n ? "green" : "gold"),
          ) +
            (has < n
              ? mini(k === "mineral" ? "Mine in " + areas[b][0] : ways[k])
              : ""),
          "supply",
        );
      })
      .join("");
  const payBtn = (cost, id, name) =>
    items(cost) +
    btn(
      id,
      name,
      cost.every((x) => D.amount(s, x) >= x[1]) ? "wide mint" : "wide dim",
    );
  const selector = (arr, id, active) =>
    text(
      arr
        .map((name, i) =>
          btn(id + ":" + i, name, i === active ? "mint" : "ghost"),
        )
        .join(""),
      "depthSelect",
    );
  const zone = (b, id) =>
    text(
      btn(id + ":-1", "‹", "ghost") +
        text(areas[b][0]) +
        btn(id + ":1", "›", "ghost"),
      "zonePicker",
    );
  function next() {
    const lesson = D.lessons.filter(([n]) => n <= s.record).at(-1),
      up = D.lessons.find(([n]) => n > s.record);
    const pin = d.shop >= 0 && shop[Math.floor(d.shop / 10)]?.[d.shop % 10],
      q = pin && G.quote(s, pin);
    return (
      card(
        lesson[1],
        mini(lesson[2]) +
          btn(lesson[3], "Show me ›", "wide mint") +
          (up
            ? mini("Next • Depth " + up[0] + " · " + up[1]) +
              bar(s.record, up[0])
            : ""),
        "D." + s.depth,
      ) +
      (pin
        ? card(
            "★ " + pin[1],
            mini(q.full ? "Built" : q.reason || "Ready to buy") +
              btn("showPin", "Open upgrade", "wide mint") +
              btn("watch:-1", "Unpin", "wide ghost"),
          )
        : "") +
      text(
        pages
          .map((title, i) =>
            !i ||
            i === 8 ||
            (s.journal.tips && s.record < 50 && gates[i] > s.record + 10)
              ? ""
              : action(
                  ids[i],
                  icon(icons[i]) +
                    text(title) +
                    mini(
                      s.record < gates[i]
                        ? "D." + gates[i]
                        : i === 6 && d.last < D.day()
                          ? "★ Ready"
                          : i === 4
                            ? d.counts.filter(Boolean).length + " / 130"
                            : "Open ›",
                    ),
                  "hubTile",
                ),
          )
          .join(""),
        "hubGrid",
      ) +
      (s.record >= 150
        ? btn("gear", "Awaken equipment • Choose a design", "wide ghost")
        : "") +
      card(
        "Your field notes",
        D.lessons
          .filter(([n]) => s.record >= n)
          .reverse()
          .map(([, title, desc, act]) =>
            action(act, text(title + " ›", "green") + mini(desc), "supply"),
          )
          .join(""),
      )
    );
  }
  function machines() {
    const i = ui.m,
      n = d.level[i],
      m = D.machines[i];
    return (
      '<div id="machineArt"></div>' +
      mini("Tap a machine or choose below. Repairs survive every flood.") +
      selector(
        [
          "Crusher",
          "Condenser",
          "Resonance",
          "Excavator",
          "Chrono",
          "Reactor",
          "World",
        ],
        "machine",
        i,
      ) +
      card(
        m[0],
        mini(m[2]) +
          (s.record < m[1]
            ? mini("Reach depth " + m[1] + " to begin.")
            : n < 3
              ? payBtn(
                  D.machineCost(s, i),
                  "repair:" + i + ":" + n,
                  n ? "Upgrade to " + (n + 1) : "Restore machine",
                )
              : text("Fully restored", "green")) +
          (n >= 2
            ? mini(
                "Choose a free tuning. Drive adds 25% base output. Economy saves 30% parts on the last upgrade and 25% water for the Condenser or Reactor.",
              ) + selector(["Standard", "Drive", "Economy"], "tune", d.drive[i])
            : mini("Level 2 unlocks two tuning options.")) +
          (n
            ? mini(
                "Output ×" +
                  D.efficiency(s, i).toFixed(2) +
                  (i === 4 ? " • +" + n + "h offline" : ""),
              )
            : "") +
          (n && [1, 5].includes(i)
            ? link(2)
            : n && i === 3
              ? link(3)
              : n && i === 6
                ? mini(
                    "Output reduces ancient water costs. Each level gives +2% drill speed and rock water. Level " +
                      d.world +
                      "/10.",
                  ) +
                  (d.world < 10
                    ? payBtn(
                        [
                          ["ancient", D.worldPrice(s)],
                          ["pure", 10],
                        ],
                        "worldUp",
                        "Advance world",
                      )
                    : "")
                : ""),
        "Lv " + n + "/3",
      )
    );
  }
  function water() {
    if (!d.level[1])
      return card(
        "Distillation",
        mini(
          "Repair the Water Condenser first. Your tank and surface pool stay untouched until you select a route.",
        ) + btn("machine:1", "Visit Condenser", "wide mint"),
      );
    return (
      card(
        "Incoming water",
        mini(
          "Only new water delivered to the surface is divided. Every litre still counts towards restoration. Unused storage goes to the pool. Pick a preset, then move 5% at a time from Storage.",
        ) +
          selector(
            D.presets.map((a) => a[0]),
            "preset",
            -1,
          ) +
          D.routes
            .map((name, i) =>
              line(
                name + " " + d.flow[i] + "%",
                i === 4
                  ? fmt(s.pool) + " L"
                  : fmt(d.banks[i]) +
                      " L " +
                      btn("route:" + i + ":-5", "−", "ghost") +
                      btn("route:" + i + ":5", "+", "ghost"),
                "barrow",
              ),
            )
            .join("") +
          mini(
            "Each minute 10 L adds 12s to active crops or gift progress, or powers machinery for +15% output. Each bank holds up to 50k L. Excess stays in the pool. Distillation costs 100 L per unit. The Reactor converts 300 L from Machinery per charge.",
          ),
      ) +
      card(
        "Water stores",
        line("Distilled", fmt(d.pure)) +
          line("Ancient", fmt(d.ancient)) +
          line("Energy", fmt(d.energy)) +
          mini(
            "Distilled and ancient water fund repairs and awakening. Spend 5 energy for +50% machine output for 10 minutes.",
          ) +
          btn(
            "overdrive",
            d.over
              ? "Active • " + Math.ceil(d.over) + "s"
              : "Overdrive • 5 charges",
            "wide mint",
          ) +
          link(1),
      )
    );
  }
  function shafts() {
    const c = d.crew[ui.c],
      n = D.load(c),
      cap = D.capacity(c);
    if (!D.ownedShafts(s))
      return card(
        "Background mining",
        mini("Repair the Ancient Excavator to unlock this shaft.") +
          btn("machine:3", "View Excavator", "wide mint"),
      );
    return (
      (D.ownedShafts(s) > 1
        ? selector(["Shaft II", "Shaft III"], "crew", ui.c)
        : mini("Shaft III opens at Flood Rank 15.")) +
      zone(c.zone, "shaftZone") +
      card(
        "Stored • " + n + "/" + cap,
        bar(n, cap) +
          mini(
            fmt(c.ore) +
              " " +
              labels[raw(c.zone)] +
              " • " +
              fmt(c.water) +
              " L to surface. Collect before switching. Uses your drill strike rate, capped offline. No depth or gate credit.",
          ) +
          btn("unload", "Collect minerals, ore & water", "wide mint") +
          btn(
            "autoCrew",
            "Auto collect when full • " + (c.auto ? "On" : "Off"),
            "wide ghost",
          ),
        Math.round(100 * D.shaftRate(s, c)) + "%",
      ) +
      card(
        "Shaft upgrades",
        mini(
          "Speed adds 6 points before machine bonuses, capped at 60%. Strength adds 10% ore chance, water +50%, detection +15% crystal odds, storage +160. Targeting adds 5% chance per level to select a base mineral.",
        ) +
          selector(
            D.names.slice(10 * c.zone, 10 * c.zone + 5),
            "focusRock",
            c.focus,
          ) +
          D.crewNames
            .map((n, i) =>
              line(
                n + " " + c.levels[i] + "/3",
                c.levels[i] >= 3
                  ? "Max"
                  : btn("crewUp:" + i, D.crewPrice(c, i) + " parts", "ghost"),
                "barrow",
              ),
            )
            .join(""),
        d.parts + " parts",
      )
    );
  }
  function atlas() {
    const b = ui.b,
      id = b * 10 + ui.k,
      grade = D.grades[ui.k],
      n = d.counts[id],
      rewards =
        ui.k < 5
          ? [
              "Logged",
              "Field guide bonus",
              "Research sample",
              "+1% local damage",
              "+20% specimen stock",
              "Part every 200",
              "Field guide Pearl",
              "Crown and 25 gems",
            ]
          : [
              "Logged",
              "+1 gem",
              "+1 sample",
              "+1% local damage",
              "+20% specimen stock",
              "Part every 200",
              "1 Pearl",
              "Crown and 25 gems",
            ];
    return (
      zone(b, "atlasZone") +
      text(
        D.names
          .slice(b * 10, b * 10 + 10)
          .map((name, k) => {
            const j = b * 10 + k,
              v = d.counts[j],
              req = D.thresholds(j);
            return action(
              "spec:" + j,
              (k < 5 ? specimen(b, k) : gemArt(k, b)) +
                mini(v >= req[7] ? "♛" : v ? fmt(v) : "?"),
              "minCard " +
                (k === ui.k ? "picked " : "") +
                (v >= req[5] ? "spark" : ""),
            );
          })
          .join(""),
        "minGrid",
      ) +
      card(
        D.names[id],
        mini(
          D.rarity[grade] +
            " • " +
            fmt(d.stock[id]) +
            " in stock. Spending stock keeps mastery.",
        ) +
          mini(
            ui.k < 5
              ? "Base rock • original Field guide rewards still apply."
              : "Bonus inclusion • " +
                  [10, 5, 2.5, 0.45, 0.05][ui.k - 5] +
                  "% base chance per new rock after depth 5. Each unique Mythic adds 1% rock water.",
          ) +
          D.thresholds(id)
            .map((v, j) =>
              line(fmt(v), rewards[j], n >= v ? "barrow green" : "barrow"),
            )
            .join(""),
        fmt(n),
      ) +
      card(
        "Collection",
        mini(
          "Fourth milestones grant +1% local damage each. All ten grant another 10%. Stars pulse at the sixth milestone.",
        ) +
          btn(
            "visit:" + b,
            b <= G.band(s) ? "Mine here" : "Open gate " + G.gates[b - 1],
            "wide mint",
          ) +
          btn("guide", "Original Field guide • pins and bits", "wide ghost"),
        "+" + (D.mastery(s, b) + (D.complete(s, b) ? 10 : 0)) + "%",
      )
    );
  }

  function dex() {
    return (
      card(
        "Collections",
        link(4, "Minerals " + d.counts.filter(Boolean).length + "/130") +
          btn(
            "gear",
            "Gear " + s.gear.counts.filter(Boolean).length + "/56",
            "wide ghost",
          ) +
          btn("sanTab:0", "Wildlife • Friends", "wide ghost") +
          btn("go:Fossils", "Fossils • Workshop", "wide ghost"),
      ) +
      card(
        "Underground encounters",
        mini(
          "Tap the glowing target for three hits. Regular strikes count once, including automatic drills. First defeat adds 3 gems and a blueprint. Every win gives two parts. Aim for the gold +.",
        ) +
          D.encounters
            .map(([name, desc], i) =>
              line(name + " ×" + d.wins[i], mini(desc), "barrow"),
            )
            .join(""),
      ) +
      card(
        "Guardians",
        mini(
          "Face guardians at gate 25 and beyond, the Quarry on repeat runs, and ocean floor 2051. Each win gives ancient water, a blueprint and Rare or Epic gear. Return after a flood to fight again.",
        ) +
          D.bosses
            .map((name, i) =>
              line(
                name,
                (i === 12 ? "Ocean" : "D." + areas[i][1]) +
                  " • " +
                  d.wins[7 + i] +
                  " wins",
                "barrow",
              ),
            )
            .join(""),
      )
    );
  }
  function daily() {
    const n = (d.calendar % 28) + 1,
      [name, desc] = D.events[D.event(s)];
    return (
      card(
        name,
        mini(desc + ". Changes on Monday at 00:00 UTC."),
        "This week",
      ) +
      card(
        "Supply calendar",
        mini(
          "Claim once per UTC day. Missed days never reset your progress. Day 28 unlocks the aurora mine trim.",
        ) +
          text(
            Array.from({ length: 28 }, (_, k) =>
              action(
                "dayInfo:" + (k + 1),
                k + 1,
                k + 1 === n ? "today" : k + 1 < n ? "green" : "",
              ),
            ).join(""),
            "calendar",
          ) +
          mini("Day " + n + " • " + D.giftName(n)) +
          btn(
            "supplyGift",
            d.last < D.day()
              ? "Collect day " + n
              : "Next supply at midnight UTC",
            "wide mint",
          ) +
          btn("hunt", "Daily contracts and maps", "wide ghost"),
      )
    );
  }
  function journal() {
    return D.objectives(s)
      .map(([name, v, n], i) =>
        card(
          name,
          bar(v, n) +
            mini(fmt(v) + " / " + fmt(n)) +
            (d.medals & (1 << i)
              ? text("Claimed", "green")
              : btn(
                  "feat:" + i,
                  "Claim 10 gems & 5 parts",
                  v >= n ? "wide mint" : "wide dim",
                )),
        ),
      )
      .join("");
  }
  function awaken() {
    const i = ui.gear,
      n = d.stars[i];
    return card(
      E.name(i),
      text("★".repeat(n) + "☆".repeat(5 - n), "gold") +
        mini(
          "Each star adds 2% to the slot stat while worn. Requires a level 5 design and one spare per star. Your equipped copy stays safe.",
        ) +
        (E.slot(i) === 1
          ? mini(
              "Drill stars • 1 adds 15% damage, 2 doubles every tenth hit, 3 blasts every 50 strikes, 4 doubles blast targets and 5 adds a mini drill every 5s.",
            )
          : mini(
              "At three stars • " +
                [
                  "+4 points to pick crit chance",
                  "",
                  "Pump an extra 0.3% of capacity per minute",
                  "+5% rock water",
                  "One extra bar every 12 smelts",
                  "+20% inclusion odds",
                  "+1 note per trip",
                  "+20% rested credit above the offline cap",
                ][E.slot(i)] +
                ". At five stars gain another 5% slot bonus.",
            )) +
        mini(
          "Level " +
            s.gear.levels[i] +
            "/5 • Spares " +
            Math.max(0, s.gear.counts[i] - 1),
        ) +
        (n < 5
          ? payBtn(D.awakeningCost(s, i), "starUp", "Awaken • Use one spare")
          : text("Fully awakened", "green")) +
        btn("gear", "Return to gear", "wide ghost"),
    );
  }
  return text(
    line(
      t ? btn("next", "‹ Next", "ghost") : btn("go:Mine", "‹ Mine", "ghost"),
      t ? pages[t] : "Ancient Depths",
      "line box",
    ) +
      (t ? btn("go:Mine", "Return to mine", "wide ghost") : "") +
      (s.record < gates[t]
        ? card(
            pages[t],
            mini(
              "Reach depth " +
                gates[t] +
                " to open this chapter. Earlier progress is saved.",
            ) +
              bar(s.record, gates[t]) +
              link(0),
          )
        : [next, machines, water, shafts, atlas, dex, daily, journal, awaken][
            t
          ]()),
    "depthPage",
  );
}
export function handle(s, a, i, j, { go, toast, chime, reset }) {
  const d = s.deep,
    t = ids.indexOf(a);
  function show(t) {
    ui.tab = t;
    if (t === 4 && a !== "spec") {
      ui.b = s.region;
      ui.k = 0;
    }
    if (t === 8) ui.gear = i;
    go("Depths");
  }
  function result(ok, msg = "Upgraded") {
    if (ok) {
      chime();
      toast(msg);
    } else toast("Check the requirements above");
  }
  if (t >= 0) {
    show(t);
    return true;
  }
  const c = d.crew[ui.c];
  switch (a) {
    case "spec":
      ui.b = Math.floor(i / 10);
      ui.k = i % 10;
      if (ui.tab !== 4 || !document.querySelector(".minGrid")) show(4);
      break;
    case "atlasZone":
      ui.b = (ui.b + i + 13) % 13;
      break;
    case "machine":
      ui.m = i;
      if (ui.tab !== 1) show(1);
      break;
    case "repair":
      result(D.build(s, i, j), "Machine restored • Lv " + d.level[i]);
      break;
    case "tune":
      D.tune(s, ui.m, i);
      break;
    case "preset":
      d.flow = D.presets[i].slice(1);
      break;
    case "route":
      if (d.flow[4] >= j && d.flow[i] + j >= 0) {
        d.flow[i] += j;
        d.flow[4] -= j;
      } else toast("Reduce another line first");
      break;
    case "overdrive":
      if (!d.over && d.energy >= 5) {
        d.energy -= 5;
        d.over = 600;
        chime();
      } else toast("Needs 5 charges and an idle engine");
      break;
    case "worldUp":
      result(D.world(s));
      break;
    case "crew":
      ui.c = i;
      break;
    case "crewUp":
      result(D.crewUpgrade(s, ui.c, i));
      break;
    case "shaftZone":
      if (D.load(c)) toast("Collect the hold first");
      else {
        const count = areas.findIndex((a) => a[1] > s.record) + 1;
        c.zone = (c.zone + i + count) % count;
      }
      break;
    case "unload":
      result(D.collect(s, c, G.send), "Hold collected");
      break;
    case "autoCrew":
      c.auto = 1 - c.auto;
      break;
    case "focusRock":
      c.focus = i;
      break;
    case "dayInfo":
      toast("Day " + i + " • " + D.giftName(i));
      break;
    case "supplyGift":
      if (d.last < D.day())
        result(D.gift(s, E.grant), D.giftName(((d.calendar - 1) % 28) + 1));
      else toast("Come back after midnight UTC");
      break;
    case "feat": {
      const [, v, n] = D.objectives(s)[i];
      if (v >= n && !(d.medals & (1 << i))) {
        d.medals |= 1 << i;
        s.gems += 10;
        d.parts += 5;
        chime();
      } else toast("Keep progressing");
      break;
    }
    case "starUp":
      result(D.awaken(s, ui.gear), "Awakened!");
      break;
    case "wish":
      d.wish = d.wish === i ? -1 : i;
      toast(d.wish < 0 ? "Wishlist cleared" : "Target • " + E.name(i));
      break;
    default:
      return false;
  }
  return true;
}
