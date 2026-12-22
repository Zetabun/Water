import * as E from "./equipment.js?v=0.10.0";
import { fmt, labels } from "./data.js?v=0.10.0";

// Each silhouette uses a common metal, shadow, wood and rarity palette.
const motifs = [
  [
    "  **+     ",
    "   **++   ",
    "     +**  ",
    "    o +** ",
    "   o   -**",
    "  o     +*",
    " o       -",
    "o         ",
  ],
  [
    " ***+***+ ",
    " +++-+++- ",
    "  **+***  ",
    " +++-+++- ",
    "  **+**+  ",
    "   +++-   ",
    "    +*    ",
    "    -     ",
  ],
  [
    "   *+++++ ",
    "    +     ",
    "  **+*    ",
    " **+++-   ",
    " +----+++ ",
    " ++**+  + ",
    " ++**+  b ",
    " +++++    ",
  ],
  [
    "  +*****  ",
    " +*+++++- ",
    " +*bbbbb- ",
    " +*b..bb- ",
    " +*bbbbb- ",
    " +*bbbbb- ",
    "  +++++-  ",
    "  -    -  ",
  ],
  [
    "   ++     ",
    " +*++**+  ",
    "  ++--+   ",
    " ++-bb-++ ",
    " ++-bb-++ ",
    "  ++--+   ",
    " +*++**+  ",
    "   ++     ",
  ],
  [
    "    ++    ",
    "   +  +   ",
    "  +****+  ",
    " ++++++++ ",
    "  +bbbb+  ",
    "  +b**b+  ",
    "  +bbbb+  ",
    " ++++++++ ",
  ],
  [
    "   ***+   ",
    "  *+++++  ",
    " *+---b-+ ",
    " *+--bb-+ ",
    " *+-b*--+ ",
    " +--**--+ ",
    "  ++++++  ",
    "   ++++   ",
  ],
  [
    "   oooo   ",
    "  +****+  ",
    " +*----++ ",
    " +*-b--++ ",
    " +*-bbb++ ",
    " +------ +",
    "  ++++++  ",
    "   oooo   ",
  ],
];
export function sprite(i, empty = false) {
  const k = E.tier(i),
    c = empty ? "#9890b6" : E.colors[k],
    palette = {
      "*": "#fffae0",
      "+": c,
      "-": "#433459",
      o: "#c38151",
      b: "#48dbeb",
      ".": "#effffd",
    };
  let art = "";
  motifs[E.slot(i)].forEach((line, y) =>
    [...line].forEach((p, x) => {
      if (p !== " ")
        art +=
          '<rect x="' +
          (x + 1) +
          '" y="' +
          (y + 2) +
          '" width="1" height="1" fill="' +
          palette[p] +
          '"/>';
    }),
  );
  if (!empty && k >= 2)
    art += '<path fill="' + c + '" d="M10 0h1v3h-1zM9 1h3v1H9z"/>';
  return (
    '<svg class="gearIcon" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' +
    art +
    "</svg>"
  );
}
const grade = (i) =>
  '<span style="color:' +
  E.colors[E.tier(i)] +
  '">' +
  E.tiers[E.tier(i)] +
  "</span>";
export const describe = (s, i) =>
  "+" + E.stat(s, i) + "% " + E.stats[E.slot(i)];
export const trait = (s, i) => "+1% " + E.stats[E.traits[s.gear.traits[i]]];
export const perks = (s, i) =>
  [describe(s, i), trait(s, i), E.special(i)].filter(Boolean).join(" • ");
export const info = (s, i) => E.name(i) + " • " + describe(s, i);
export const arrival = (a) =>
  E.source[a[1]] + " • " + ["Spare", "New", "Recycled"][a[2]];
export function equipmentUI({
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
}) {
  const kit = (s, j) => E.kit(s)[j];
  function worn(s) {
    const e = s.gear,
      items = E.kit(s),
      available = items.map((id, j) => (id < 0 ? E.best(s, j) : -1));
    return (
      text(
        E.kitNames
          .map((n, i) =>
            btn("wearKit:" + i, n, e.active === i ? "mint" : "ghost"),
          )
          .join(""),
        "kitTabs",
      ) +
      text(
        items
          .map((id, j) =>
            action(
              "rack:" + j,
              sprite(id < 0 ? j * 7 : id, id < 0) +
                text(E.slots[j]) +
                text(
                  id < 0
                    ? available[j] >= 0
                      ? "Ready"
                      : "Empty"
                    : "+" + E.stat(s, id) + "%",
                  available[j] >= 0 ? "gold" : id < 0 ? "subtle" : "green",
                ),
              "kitSlot" + (id < 0 ? " vacant" : ""),
            ),
          )
          .join(""),
        "kitGrid",
      ) +
      (available.some((id) => id >= 0)
        ? btn("fillKit", "Fill empty slots by main stat", "wide mint")
        : "") +
      caption(
        "Tap a slot to compare, equip or craft. Changes save to the selected loadout.",
      ) +
      line(
        "Away loadout",
        btn("autoKit", e.away === -1 ? "Current" : E.kitNames[e.away], "ghost"),
        "box barrow",
      ) +
      mini(
        "Tap to cycle. Your selected kit returns when you come back. Gear and loadouts survive floods.",
      ) +
      btn("kitStats", "See loadout effects", "mint wide") +
      btn(
        "master",
        (s.world.newCount ? "★ " : "") + "Mastery • permanent upgrades",
        "wide ghost",
      ) +
      text("Recent finds", "sectionTitle") +
      (e.log.length
        ? rows(
            e.log.map((a) =>
              row(
                sprite(a[0]),
                E.name(a[0]),
                grade(a[0]) + " • " + arrival(a),
                btn("inspect:" + a[0], "View", "ghost"),
              ),
            ),
          )
        : caption("Your first Drift Chest unlocks a free pickaxe."))
    );
  }
  function rack(s, j) {
    const ids = E.families.map((_, n) => j * 7 + n);
    ids.sort(
      (a, b) =>
        Number(!!s.gear.counts[b]) - Number(!!s.gear.counts[a]) ||
        E.tier(b) - E.tier(a),
    );
    return (
      caption(E.slots[j] + " • " + E.stats[j]) +
      mini(
        "Find gear from " +
          E.routes(j * 7) +
          ". Pick a design to see its recipe.",
      ) +
      rows(
        ids.map((i) =>
          row(
            sprite(i),
            E.name(i),
            grade(i) + " • " + describe(s, i),
            btn(
              "inspect:" + i,
              i === kit(s, j) ? "Worn" : s.gear.counts[i] ? "View" : "Craft",
              i === kit(s, j) ? "mint" : s.gear.counts[i] ? "" : "ghost",
            ),
          ),
        ),
      )
    );
  }
  function item(s, i) {
    const e = s.gear,
      j = E.slot(i),
      current = kit(s, j),
      count = e.counts[i],
      lv = e.levels[i],
      fee = E.fees[lv],
      u = E.unlock(s, i);
    const isActive = current === i;
    const preview = {
      ...s,
      gear: { ...e, kits: e.kits.map((k) => k.slice()) },
    };
    if (count && !isActive) E.equip(preview, i);
    const changes = E.stats.flatMap((label, k) => {
      const delta = E.bonus(preview, k) - E.bonus(s, k);
      return delta ? [(delta > 0 ? "+" : "") + delta + "% " + label] : [];
    });
    const header =
      text(
        text(
          sprite(i) + (s.deep.stars[i] ? mini("★" + s.deep.stars[i]) : ""),
          s.deep.stars[i] ? "starItem" : "",
        ) +
          text(
            grade(i) +
              " " +
              E.slots[j] +
              "<br><strong>" +
              E.name(i) +
              "</strong>" +
              mini(
                E.families[i % 7] +
                  " set • " +
                  (count
                    ? "Lv " + lv + " / 5 • " + count + " owned"
                    : "Blueprint"),
              ),
          ),
        "itemHead",
      ) +
      text(
        text(describe(s, i), "green") +
          (s.deep.stars[i]
            ? mini(
                "Awakened • +" +
                  (2 * s.deep.stars[i] +
                    (s.deep.stars[i] === 5 && j !== 1 ? 5 : 0)) +
                  "% slot stat",
              )
            : "") +
          btn(
            "wish:" + i,
            s.deep.wish === i
              ? "★ Wished • " + s.deep.wishCount + "/100"
              : "☆ Wish for this design",
            "wide ghost",
          ) +
          mini(
            "Guaranteed within 100 random gear drops. One target at a time.",
          ) +
          (s.record >= 150 && count
            ? btn(
                "awaken:" + i,
                "Awaken • " + s.deep.stars[i] + "/5",
                "wide mint",
              )
            : "") +
          (count
            ? mini("Trait • " + trait(s, i))
            : mini("Craft to reveal the +1% trait.")) +
          (E.special(i) ? text(E.special(i), "gold copy") : ""),
        "box",
      ) +
      (isActive
        ? mini("Equipped in " + E.kitNames[e.active])
        : mini(
            "Now wearing • " +
              (current < 0 ? "Empty" : info(s, current)) +
              (count
                ? "<br>Swap • " +
                  (changes.join(", ") || "Same stats") +
                  (current >= 0 && E.special(current)
                    ? "<br>Replaces the power of " + E.name(current) + "."
                    : "")
                : ""),
          ));
    if (!count) {
      const alt = E.tier(i) === 5;
      const needs =
        u.prev < 0
          ? ""
          : E.name(u.prev) + (alt ? " or " + E.name(u.prev + 1) : "");
      return (
        header +
        text("Craft this design", "sectionTitle") +
        mini(
          u.known
            ? "Crafting keeps all earlier designs."
            : "First collect " + needs + ".",
        ) +
        (!u.known
          ? btn("inspect:" + u.prev, "View " + E.name(u.prev), "wide ghost")
          : "") +
        btn("go:Gardens", "Harvest for scrap ›", "wide ghost") +
        btn("atlas", "Mineral rewards for gems ›", "wide ghost") +
        btn(
          "make:" + i,
          "Craft • " + u.scrap + " scrap + " + u.gems + " gems",
          "mint wide",
        ) +
        (u.prev < 0
          ? ""
          : mini(
              "Or fuse two spare copies of " +
                needs +
                ". The original stays safe.",
            ) +
            btn(
              "fuse:" + i,
              "Fuse spares + " + u.gems + " gems",
              "wide ghost",
            )) +
        mini("Found in " + E.routes(i) + ".")
      );
    }
    return (
      header +
      btn(
        "wear:" + i,
        isActive ? "Unequip" : "Equip in " + E.kitNames[e.active],
        "wide mint",
      ) +
      (fee
        ? btn("improve:" + i, "Upgrade +1% • " + fee + " scrap", "wide")
        : caption("Maximum level")) +
      btn("retune:" + i, "Reroll trait • 2 gems", "wide ghost") +
      mini(
        "Rerolls replace the trait with a different bonus. Upgrades and traits apply in every loadout.",
      ) +
      (count > 1
        ? btn(
            "recycle:" + i,
            "Salvage spare • +" + E.scrapValue(i) + " scrap",
            "wide ghost",
          ) +
          mini(
            "Fusing two spares crafts a higher tier. Salvage uses one spare.",
          )
        : mini("Your final copy is always protected.")) +
      btn("rack:" + j, "All " + E.slots[j] + " designs", "wide ghost")
    );
  }
  function bench(s) {
    const e = s.gear;
    return (
      line(
        "Auto salvage",
        btn("autoScrap", e.auto < 0 ? "Off" : "≤ " + E.tiers[e.auto], "ghost"),
        "box barrow",
      ) +
      mini(
        "Tap to cycle. Duplicate drops at or below this rarity turn into scrap. Purchases are kept. Keep spares to fuse them.",
      ) +
      caption(
        "Use scrap from harvests and spare gear to upgrade or craft. A higher tier requires the previous design.",
      ) +
      rows(
        E.slots.map((n, j) =>
          row(
            sprite(j * 7 + 2),
            n,
            E.families.reduce(
              (x, _, k) => x + Math.max(0, e.counts[j * 7 + k] - 1),
              0,
            ) + " spares",
            btn("rack:" + j, "Designs"),
          ),
        ),
      ) +
      text("How drops work", "sectionTitle") +
      mini(
        "A cavern win guarantees one item. Drift and reward chests roll " +
          [0, 1, 2, 3, 4].map((k) => E.chance(s, k) + "%").join(", ") +
          " from Wooden to Legendary. Gold rocks roll 1 in 150, geodes 1 in 30, trips 1 in 48, crops 1 in 24, slabs 1 in 16 and bars 1 in 300.",
      ) +
      mini(
        "Base rarity odds • 53% Common, 27% Uncommon, 14% Rare, 4.8% Epic, 1.1% Legendary and 0.1% Mythic. Guaranteed Rare or better within " +
          (10 - e.dry) +
          " drops and Legendary or better within " +
          (60 - e.luck) +
          ".",
      )
    );
  }
  function book(s) {
    const e = s.gear;
    return (
      caption("Collection • " + e.counts.filter(Boolean).length + " / 56") +
      mini(
        "Wear 3 matching pieces for +3% or 5 for +5%. Collect all eight in a set to keep another +1% permanently, even when unequipped.",
      ) +
      E.families
        .map((n, f) => {
          const count = E.collected(s, f),
            worn = E.suited(s, f);
          return text(
            line(n, count + " / 8", "barrow gold") +
              mini(
                E.stats[E.familyStat[f]] +
                  " • " +
                  worn +
                  " worn • +" +
                  (E.setBonus(worn) + Number(count === 8)) +
                  "%",
              ) +
              text(
                E.slots
                  .map((slot, j) =>
                    action(
                      "inspect:" + (j * 7 + f),
                      sprite(j * 7 + f),
                      e.counts[j * 7 + f] ? "owned" : "silhouette",
                      n + " " + slot,
                    ),
                  )
                  .join(""),
                "gearShelf",
              ),
            "box",
          );
        })
        .join("")
    );
  }
  function trader(s) {
    const n = E.period(),
      m = Math.ceil(((n + 1) * E.cycle - Date.now()) / 60000);
    if (s.sent < 210)
      return (
        caption(
          "The merchant visits the Meadow. Send " +
            fmt(Math.ceil(210 - s.sent)) +
            " L more to the surface.",
        ) + btn("go:Surface", "View valley", "wide mint")
      );
    return (
      line(
        "Meadow market",
        Math.floor(m / 60) + "h " + (m % 60) + "m",
        "box barrow gold",
      ) +
      mini(
        "Fresh stock every six hours. One of each per visit. Tap an item to preview it before buying.",
      ) +
      E.offers(s, n)
        .map(([id, key, price], j) => {
          const sold = s.gear.shop === n && s.gear.sold & (1 << j);
          return text(
            line(
              id < 0
                ? id === -1
                  ? "5 workshop scrap"
                  : "Golden chest"
                : action(
                    "inspect:" + id,
                    sprite(id) + E.name(id) + " ›",
                    "tradeItem",
                  ),
              sold
                ? text("Sold", "green")
                : btn(
                    "trade:" + j + ":" + n,
                    price + " " + labels[key],
                    s[key] >= price ? "mint" : "dim",
                  ),
            ) +
              mini(
                (id < 0
                  ? id === -1
                    ? "Upgrade or craft gear"
                    : "Open in Maps → Loot"
                  : grade(id) +
                    " • " +
                    describe(s, id) +
                    (s.gear.counts[id] ? " • Spare" : "")) +
                  "<br>You have " +
                  fmt(s[key]) +
                  " " +
                  labels[key],
              ),
            "box",
          );
        })
        .join("")
    );
  }
  function stats(s) {
    return (
      caption(E.kitNames[s.gear.active] + " • equipment bonuses") +
      E.stats
        .map((n, j) => line(n, "+" + E.bonus(s, j) + "%", "box barrow"))
        .join("") +
      mini(
        "Includes item levels, traits, set and collection bonuses. Conditional effects are listed below.",
      ) +
      E.kit(s)
        .filter((i) => E.special(i))
        .map((i) => text(E.name(i) + mini(E.special(i)), "box"))
        .join("") +
      btn("buffs", "All active buffs", "wide mint")
    );
  }
  return (s, tab, view, id, msg) => {
    const e = s.gear;
    return text(
      tabs(["Kit", "Craft", "Book", "Trade"], tab, "gearTab") +
        line(
          view ? btn("gearBack", "‹ Back", "ghost") : "Gear",
          fmt(e.scrap) + " scrap • " + fmt(s.gems) + " gems",
          "gearFunds barrow",
        ) +
        (s.flood.trial === 7
          ? text(
              "Bare Hands • Gear effects are disabled for this challenge.",
              "payout",
            )
          : "") +
        (msg ? text(msg, "payout") : "") +
        (view === 1
          ? rack(s, id)
          : view === 2
            ? item(s, id)
            : view === 3
              ? stats(s)
              : [worn, bench, book, trader][tab](s)),
      "gearPage",
    );
  };
}
