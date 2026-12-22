import * as F from "./flood.js";
import { chance } from "./equipment.js?v=0.10.0";
import * as T from "./treasure.js?v=0.10.0";
import { raw, labels, rewards, fmt, clock } from "./data.js?v=0.10.0";
import { icon } from "./art.js?v=0.10.0";
import { chestRegion, chestOptions } from "./game.js?v=0.10.0";
const svg = (w, h, inside) =>
  `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${inside}</svg>`;
const rect = (x, y, w, h, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const ink = "#170f2d",
  ice = "#67e8fb",
  gold = "#ffe770";
const crystals = ["#ff737a", "#40e2ff", "#c491ff", "#ffdc50"];
const names = ["Ruby", "Ice", "Violet", "Sun"];
const hues = ["#b394ff", "#46cbff", "#ff9261", "#f0b4fb", "#ffdc50", "#53efba"];
function pixelGem(i) {
  const v = crystals[i],
    base = ["#98395d", "#1767ab", "#7139aa", "#c1741b"][i];
  return svg(
    16,
    16,
    `<path fill="${base}" d="M2 5h2V3h8v2h2v5h-2v2h-2v2H6v-2H4v-2H2z"/>
 <path fill="${v}" d="M2 5h2V3h8v2h2v3h-4v3H9v2H7v-2H6V8H2z"/>` +
      rect(4, 4, 4, 2, "#fffadc") +
      rect(3, 6, 2, 2, "#fffadc") +
      rect(10, 6, 3, 2, base) +
      [
        rect(7, 7, 2, 2, ink),
        rect(6, 7, 4, 1, ink),
        rect(7, 6, 1, 4, ink) + rect(6, 7, 3, 1, ink),
        rect(6, 7, 1, 2, ink) + rect(9, 7, 1, 2, ink),
      ][i],
  );
}
function chest(k) {
  const c = T.chestColors[k],
    b = ["#814332", "#536896", "#b06424", "#6c3dae", "#128982"][k];
  return svg(
    36,
    26,
    [
      rect(5, 21, 26, 3, ink),
      rect(3, 6, 30, 16, ink),
      rect(5, 3, 26, 4, ink),
      rect(5, 7, 26, 5, b),
      rect(7, 5, 22, 3, c),
      rect(5, 14, 26, 6, b),
      rect(7, 15, 22, 2, c),
      ...[6, 26].map(
        (x) =>
          rect(x, 6, 4, 15, c) +
          rect(x + 1, 7, 1, 3, "#ffffcc") +
          rect(x + 1, 16, 2, 2, ink),
      ),
      rect(14, 10, 8, 8, ink),
      rect(15, 11, 6, 6, gold),
      rect(17, 12, 2, 3, ink),
      rect(10, 5, 6, 1, "white"),
      rect(22, 8, 3, 1, c),
      ...[0, 29, 2].map(
        (x, i) =>
          rect(x, [7, 2, 18][i], 5, 1, c) + rect(x + 2, [5, 0, 16][i], 1, 5, c),
      ),
    ].join(""),
  );
}
function landscape(id) {
  const hue = hues[id],
    shade = ["#533280", "#144686", "#923142", "#694684", "#925523", "#226475"][
      id
    ];
  let art = rect(0, 0, 156, 35, "#130f2a");
  for (let j = 0; j < 39; j++) {
    const x = j * 4,
      h = 3 + ((j * 17 + id * 5) % 10);
    art +=
      rect(x, 0, 4, h, shade) +
      rect(x, 0, 4, h - 3, "#302344") +
      rect(x, 31 - h / 3, 4, 6 + h / 3, shade);
    if (j % 3 === 0) art += rect(x + 1, h, 1, 3, hue);
  }
  for (const x of [8, 17, 40, 104, 121, 143]) {
    const h = 6 + ((id * 11 + x) % 10);
    art +=
      rect(x, 30 - h, 6, h, shade) +
      rect(x + 1, 28 - h, 4, h, hue) +
      rect(x + 1, 27 - h, 2, h, "#ffffff");
  }
  for (let j = 0; j < 23; j++)
    art += rect((j * 73) % 156, 27 + ((j * 11) % 8), 5, 1, hue);
  for (let j = 0; j < 5; j++)
    art +=
      rect(53 + 4 * j, 21 - j * 3, 50 - 8 * j, 7, shade) +
      rect(55 + 4 * j, 21 - j * 3, 46 - 8 * j, 2, hue);
  art +=
    rect(62, 18, 32, 11, ink) +
    rect(66, 14, 24, 7, ink) +
    rect(71, 11, 14, 6, ink);
  for (let j = 0; j < 5; j++)
    art += rect(71 - j * 2, 25 + j * 2, 14 + j * 4, 1, hue);
  art +=
    rect(61, 15, 2, 5, "#ff7553") +
    rect(93, 15, 2, 5, "#ff7553") +
    rect(61, 17, 2, 2, gold) +
    rect(93, 17, 2, 2, gold);
  return svg(156, 35, art);
}
const caveArt = T.caves.map((_, i) => landscape(i));
function pipe(v, wet) {
  let art = "";
  for (const [w, col] of [
    [7, "#11122a"],
    [5, wet ? "#259bfc" : "#a19abe"],
    [2, wet ? "#7dfffa" : "#d4c7db"],
  ]) {
    const p = (16 - w) >> 1;
    if (v & 1) art += rect(p, 0, w, 9, col);
    if (v & 2) art += rect(7, p, 9, w, col);
    if (v & 4) art += rect(p, 7, w, 9, col);
    if (v & 8) art += rect(0, p, 9, w, col);
    art += rect(p, p, w, w, col);
  }
  return svg(16, 16, art);
}
const positions = Array.from({ length: 9 }, (_, i) => i);
const seals = [
  "leaf",
  "gem",
  "water",
  "pick",
  "gems",
  "samples",
  "bone",
  "sail",
];
function tile(r, i, wet) {
  const n = r.a[i];
  switch (r.id) {
    case 0:
      return n < 0 ? ["", "Cleared", "empty"] : [pixelGem(n), names[n]];
    case 1:
      return i >= 5 * (r.depth + 1)
        ? ["≈", "Flooded", "flooded"]
        : n === 1
          ? [icon("valve"), "Drain", "lit"]
          : n === 2
            ? [chest(2), "Treasure", "lit"]
            : n === 3
              ? [pixelGem(2), "Optional gem"]
              : ["", "Dry", "empty"];
    case 2:
      return n
        ? [
            svg(
              16,
              16,
              '<path fill="#f34b34" d="M3 8h2V5h2V2h2v4h2v2h2v5h-2v1H5v-1H3z"/>' +
                rect(6, 9, 4, 5, gold) +
                rect(7, 7, 2, 3, gold),
            ),
            "Vent",
            "lava",
          ]
        : ["", "Splash", "cool"];
    case 3:
      return !n
        ? ["✓", "Matched", "empty"]
        : r.flip.includes(i)
          ? [icon(seals[n - 1]), seals[n - 1], "lit"]
          : ["?", "Hidden seal", "seal"];
    case 4:
      return n
        ? [pixelGem(3), "Gold", "lit"]
        : [icon("stone"), "Stone", "rock"];
    case 5:
      return [
        pipe(n, wet.has(i)),
        "Rotate pipe",
        "pipe" + (i === 0 ? " start" : i === 15 ? " exit" : ""),
      ];
  }
}
export function lootText(s, k) {
  const [g, m, f] = T.chestLoot[k];
  return [
    g && "+" + g + (g === 1 ? " gem" : " gems"),
    m && "+" + m + " map piece" + (m === 1 ? "" : "s"),
    f && "+" + f + " relic fragment" + (f === 1 ? "" : "s"),
    (s.opened + 1) % 10 === 0 && "+3 gems every tenth chest",
  ]
    .filter(Boolean)
    .join(" • ");
}
export function treasureUI({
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
}) {
  const flag = (n) => (n ? " " + n : "");
  function hub(s, tab, msg) {
    const t = s.treasure;
    return (
      tabs(
        [
          "Maps",
          "Finds" + flag(T.waiting(s)),
          "Daily" + flag(T.ready(s)),
          "Loot" + flag(T.chestCount(s)),
        ],
        tab,
        "huntTab",
      ) +
      (msg ? text(msg, "payout") : "") +
      [maps, finds, daily, loot][tab](s)
    );
  }
  function maps(s) {
    const t = s.treasure,
      r = t.run,
      count = T.maps(s);
    return (
      text(
        line(
          "Maps ready • " + count,
          (t.pieces % 5) + " / 5 pieces",
          "barrow gold",
        ) + bar(t.pieces % 5, 5),
        "box",
      ) +
      (r
        ? btn(
            "delve",
            r.finished ? "Collect cavern reward" : "Resume " + T.caves[r.id][0],
            "mint wide",
          )
        : caption(
            T.tutorial(s)
              ? "Your first map is free. Choose a cavern. Earn the next map with 5 pieces from Finds, Daily and Loot."
              : count
                ? "Spend one map to enter either cavern. Close to pause. Your mine keeps working."
                : t.first
                  ? "Your first map is free after five drill breaks. Build the crank drill in Mine → Drills."
                  : "Five pieces make one map. Earn them from Daily, Finds, rare minerals and Iron or better chests.",
          )) +
      (r
        ? ""
        : t.offers
            .map((id) => {
              const [name, goal, desc, , , k, , n, label] = T.caves[id];
              return text(
                '<div class="cavePan">' +
                  caveArt[id] +
                  "</div>" +
                  line(
                    name,
                    t.clears[id] ? "✓ " + t.clears[id] : "New",
                    "barrow gold",
                  ) +
                  mini(goal + " • " + desc) +
                  line(
                    T.chestNames[k] + " chest<br>+" + n + " " + label,
                    btn(
                      "enter:" + id,
                      count ? "Enter" : "Locked",
                      count ? "mint" : "dim",
                    ),
                  ),
                "caveCard",
              );
            })
            .join("")) +
      text(
        line("Caverns cleared", T.mastery(s) + " / 6", "barrow green") +
          mini(
            "Every win gives one gear drop. First clear of each cavern adds 1% water from rocks forever. Current bonus +" +
              T.mastery(s) +
              "%. Losing returns one piece.",
          ) +
          T.caves
            .map(([name], i) =>
              line(name, t.clears[i] ? "✓ " + t.clears[i] : "—", "barrow"),
            )
            .join(""),
        "box",
      ) +
      caption(
        "Rare minerals have a 1 in 35 chance to drop a piece. " +
          t.rare +
          " / 5 today. Maps and unfinished caverns survive the Great Flood.",
      )
    );
  }
  function finds(s) {
    const t = s.treasure;
    return (
      caption(
        "Discoveries wait here until you investigate. Each pays one map piece plus your choice of salvage.",
      ) +
      T.sources
        .map((_, i) => [i, t.waiting[i]])
        .sort((a, b) => b[1] - a[1] || Number(b[0] === 1) - Number(a[0] === 1))
        .map(([i, found]) => {
          const [page, title, img, unit, , choice, , v, label] = T.sources[i];
          const n = T.searchOdds(s, i);
          const lock = [
            "",
            s.sent < 60 && "Restore the Spring",
            s.sent < 210 && "Restore the Meadow",
            s.record < 50 || s.sent < 510
              ? "Restore Pond and open Gate 50"
              : "",
            s.depth <= 25 && "Open Gate 25",
            s.sent < 210 && "Restore the Meadow",
          ][i];
          if (!found && lock)
            return row(img, title, lock, btn("go:" + page, "View", "ghost"));
          const remaining = Math.max(
            1,
            (i === 0 && !t.firstFind ? 85 : 2 * n) - t.misses[i],
          );
          if (found && i === 1) {
            const w = t.wreck;
            return text(
              line(icon(img) + " Shipwreck", "+1 piece", "barrow gold") +
                mini(
                  "Find the strongbox in 3 dives for a Golden chest. Numbers show distance in horizontal and vertical steps. Miss it and keep an Iron chest.",
                ) +
                text(
                  positions
                    .map((i) =>
                      action(
                        "probe:" + i,
                        w.probes.includes(i) ? T.distance(w.cache, i) : "?",
                        w.probes.includes(i) ? "charted" : "",
                        "Dive " + (i + 1),
                      ),
                    )
                    .join(""),
                  "sonar",
                ) +
                line(
                  3 -
                    w.probes.length +
                    (w.probes.length === 2 ? " dive left" : " dives left"),
                  w.probes.length
                    ? "Find the chest"
                    : btn("salvage:1:0", "Take 12 notes instead", "ghost"),
                ),
              "cache",
            );
          }
          return found
            ? text(
                line(icon(img) + " " + title, "+1 piece", "barrow gold") +
                  mini(
                    choice +
                      " or take a mystery chest. Both options include the piece.",
                  ) +
                  btn(
                    "salvage:" + i + ":0",
                    "+" + v + " " + label,
                    "wide mint",
                  ) +
                  btn(
                    "salvage:" + i + ":1",
                    "Iron chest • 25% Golden",
                    "wide ghost",
                  ),
                "cache",
              )
            : row(
                img,
                title,
                page +
                  " • 1 in " +
                  n +
                  " " +
                  unit +
                  "<br>Guaranteed within " +
                  remaining +
                  " more",
                btn("go:" + page, "Visit", "ghost"),
              );
        })
        .join("") +
      caption(
        "Rocks, voyages, crops, slabs and bars count while away. The trader visits after the Meadow opens. Each activity holds one find at a time.",
      )
    );
  }
  function daily(s) {
    const t = s.treasure,
      m = Math.max(1, Math.ceil(((t.day + 1) * 86400000 - Date.now()) / 60000));
    return (
      line(
        "Daily contracts",
        Math.floor(m / 60) + "h " + (m % 60) + "m left",
        "barrow box gold",
      ) +
      caption(
        "Each pays one map piece. Finish all three for a Golden chest. Completed jobs pay automatically at midnight UTC.",
      ) +
      t.jobs
        .map((q, i) => {
          const [name, page, , , help] = T.jobs[q.id],
            n = T.done(s, q);
          return text(
            line(name, n + " / " + q.goal, "barrow") +
              bar(n, q.goal) +
              mini(help) +
              (q.paid
                ? text("✓ Piece collected", "green")
                : n >= q.goal
                  ? btn("cash:" + i, "Claim piece", "mint wide")
                  : line(
                      btn("go:" + page, page, "ghost"),
                      t.swapped ? "" : btn("swap:" + i, "Reroll", "ghost"),
                    )),
            "box",
          );
        })
        .join("") +
      mini(
        t.swapped
          ? "Reroll used"
          : "One reroll per day. The replacement starts at zero.",
      ) +
      text(
        line("Weekly rewards", t.weekly + " earned", "barrow gold") +
          T.milestones
            .map(([n, k]) =>
              line(
                n + " jobs",
                (t.weekly >= n ? "✓ " : "") +
                  (k < 0 ? "Full map" : T.chestNames[k] + " chest"),
                "barrow " + (t.weekly >= n ? "green" : ""),
              ),
            )
            .join("") +
          mini(
            "Delivered automatically. Resets Monday at midnight UTC. Offline work counts up to your limit.",
          ),
        "box",
      )
    );
  }
  function loot(s) {
    const t = s.treasure,
      count = T.chestCount(s);
    return (
      (count
        ? btn(
            "chest",
            "Open " + T.chestNames[T.tier(s)] + " chest",
            "wide mint",
          )
        : "") +
      text(
        line(
          "Drift Chests",
          s.chests.length + " / " + F.chestCap(s),
          "barrow gold",
        ) +
          mini(
            !s.chestStarted
              ? "Let your drills break five rocks for the first chest."
              : s.chests.length >= F.chestCap(s)
                ? "Full • open one to restart the timer"
                : "One every 20 minutes • next in " + clock(1200 - s.chestTime),
          ) +
          line("Reward chests", T.bonusCount(s) + " saved") +
          mini("Reward chests open first and never take a Drift slot."),
        "box",
      ) +
      T.chestNames
        .map((name, i) =>
          text(
            '<div class="lootArt">' +
              chest(i) +
              "</div>" +
              text(
                '<b style="color:' +
                  T.chestColors[i] +
                  '">' +
                  name +
                  " • " +
                  [60 - T.ironBoost(s), 25 + T.ironBoost(s), 10, 4, 1][i] +
                  "%</b>" +
                  mini(
                    lootText({ ...s, opened: 0 }, i) || "Supplies or a boost",
                  ),
                "fill",
              ) +
              text("×" + (t.bonus[i] + t.tiers.filter((x) => x === i).length)),
            "lootTier",
          ),
        )
        .join("") +
      caption(
        "Every chest includes a choice of supplies or a boost. Higher tiers add everything listed. Golden or better within " +
          (10 - t.dry) +
          " Drift Chests. Legendary within " +
          (80 - t.luck) +
          ".",
      ) +
      btn("boosts", "Boost belt • " + s.belt.length + " / 3", "wide ghost") +
      (count > 1
        ? btn(
            "bulk",
            "Take supplies from " + Math.min(100, count) + " chests",
            "wide ghost",
          )
        : "")
    );
  }

  function openChest(s) {
    const k = T.tier(s),
      b = chestRegion(s),
      extras = lootText(s, k);
    return (
      '<div class="lootHero" style="--hue:' +
      T.chestColors[k] +
      '">' +
      chest(k) +
      "<b>" +
      T.chestNames[k] +
      (T.bonusCount(s) ? " reward" : " Drift") +
      " Chest</b></div>" +
      (extras ? text("Included • " + extras, "payout") : "") +
      caption("Choose one reward") +
      rows(
        chestOptions(s).map((i) => {
          const [n, d, img] =
            i < 0
              ? ["Supplies", "+" + (b ? 4 : 12) + " " + labels[raw(b)], raw(b)]
              : rewards[i];
          return row(img, n, d, btn("take:" + i, "Take"));
        }),
      ) +
      mini(
        chance(s, k) +
          "% chance of bonus equipment" +
          (k === 4 ? " • Epic or better" : "") +
          ". Boosts go to your belt. Activate them in Activities.",
      ) +
      btn("huntTab:3", "Chest odds & quick open", "wide ghost")
    );
  }
  function cavern(s) {
    const r = s.treasure.run,
      { id, score, finished, left } = r,
      [name, goal, desc, target, , k, , n, label] = T.caves[id];
    if (finished)
      return (
        '<div class="cavePan">' +
        caveArt[id] +
        "</div>" +
        text(T.won(r) ? "Cavern cleared!" : "Expedition ended", "payout") +
        caption(
          T.won(r)
            ? (T.expert(r) ? "★ Upgraded! " : "") +
                T.chestNames[T.prize(r)] +
                " chest and +" +
                n +
                " " +
                label +
                (r.bonus ? " • +" + r.bonus + " gems" : "") +
                (!s.treasure.clears[id]
                  ? " • First clear adds 1% water forever"
                  : "")
            : "Recover one map piece and reveal two new routes.",
        ) +
        btn("settle", "Collect rewards", "mint wide")
      );
    const wet = id === 5 ? T.connected(r.a) : null;
    const grid = r.a
      .map((v, i) => {
        const [content, alt, style = ""] = tile(r, i, wet);
        return action(
          "digCell:" + i,
          content,
          style + (r.hit.includes(i) ? " struck" : ""),
          alt + " " + (i + 1),
        );
      })
      .join("");
    return (
      line(goal, score + " / " + target, "barrow gold") +
      bar(score, target) +
      text(desc, "caveHelp") +
      text(
        "★ " +
          T.challenges[id] +
          " → " +
          T.chestNames[k + 1] +
          (id === 1 ? " • " + r.bonus + "/3" : ""),
        "caveChallenge",
      ) +
      '<div class="caveGrid ' +
      (r.a.length === 16 ? "four" : "") +
      '" style="--hue:' +
      hues[id] +
      '">' +
      grid +
      "</div>" +
      line(
        id === 4
          ? clock(left) + " left"
          : left + (left === 1 ? " move" : " moves"),
        r.extra
          ? "Water used"
          : btn(
              "fuel",
              "+" +
                (id === 4 ? "10s" : "2 moves") +
                " • " +
                fmt(T.waterCost(s)) +
                " L",
              s.water >= T.waterCost(s) ? "mint" : "dim",
            ),
        "barrow box",
      ) +
      mini(
        "Spend 10% of tank capacity once for extra time or moves. The star goal upgrades your chest. Close to pause while your mine keeps working.",
      ) +
      btn("huntTab:0", "Back to maps", "ghost wide")
    );
  }
  return { hub, cavern, openChest };
}
