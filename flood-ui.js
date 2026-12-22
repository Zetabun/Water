import * as F from "./flood.js";
import { areas, fmt, clock } from "./data.js";
const art = ["drill", "water", "forge", "leaf", "gem", "gear"];
const glyphs = [
  [
    "drill",
    "bar",
    "book",
    "split",
    "pick",
    "gear",
    "gem",
    "power",
    "rock",
    "hammer",
  ],
  [
    "water",
    "tray",
    "valve",
    "spring",
    "aqua",
    "pump",
    "wave",
    "power",
    "shell",
    "water",
  ],
  [
    "bar",
    "gear",
    "mine",
    "drill",
    "forge",
    "pick",
    "ingot",
    "gear",
    "pump",
    "forge",
  ],
  [
    "leaf",
    "sail",
    "flower",
    "bone",
    "lily",
    "notes",
    "water",
    "brush",
    "leaf",
    "relics",
  ],
  [
    "relics",
    "book",
    "gem",
    "pearls",
    "lens",
    "notes",
    "iron",
    "crate",
    "tray",
    "chest",
  ],
  [
    "gear",
    "spring",
    "water",
    "drill",
    "power",
    "sail",
    "valve",
    "wind",
    "pearls",
    "gem",
  ],
];
export const duration = (n) =>
  Math.floor(n / 3600) +
  "h " +
  Math.floor((n / 60) % 60) +
  "m " +
  Math.floor(n % 60) +
  "s";
const title = (n) =>
  F.milestones.filter(([k]) => k <= n).at(-1)?.[1] || "First voyage";
const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
export function shrine({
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
}) {
  const ui = { tab: 0, branch: 0, sel: 0, sub: 0, plan: F.blank() };
  const info = (title, desc) => text(text(title, "green") + mini(desc), "box");
  const ribbon = (names, id, act) =>
    text(
      names
        .map((a, i) => btn(act + ":" + i, a, i === id ? "mint" : "ghost"))
        .join(""),
      "floodOptions",
    );
  const balance = (s) =>
    s.pearls + (s.earned ? F.summary(s).total : 0) - F.spending(ui.plan);
  const pearl = (n) => icon("pearls") + " " + n;
  const group = (a, b) => line(a, b, "barrow gold");
  function intro(s) {
    const f = s.flood,
      r = F.summary(s),
      next = F.next(s),
      up = F.milestones.find(([i]) => i > s.floods);
    const count = f.mask.toString(2).split("1").length - 1;
    return (
      '<div id="floodTemple"></div>' +
      text(
        group(
          "Rank " + s.floods + " • " + title(s.floods),
          pearl(s.pearls) + " saved",
        ) +
          (up
            ? mini("Rank " + up[0] + " • " + up[2])
            : mini("Eternal • See Ascension in Records")),
        "box",
      ) +
      text(
        line(
          "Flood now",
          r.ready ? "+" + r.total + " Pearls" : "Locked",
          "barrow green",
        ) +
          mini(
            "Gates +" +
              s.earned +
              " • Records +" +
              f.recordBonus +
              " • Trials +" +
              r.extra +
              " • Ancient +" +
              f.seam,
          ) +
          (next
            ? bar(s.depth - 1, next.depth) +
              line(
                "Depth " + s.depth + " → Gate " + next.depth,
                "+" + next.value + " more",
                "barrow gold",
              )
            : mini("All Pearl gates cleared.")) +
          mini(
            r.ready
              ? "Gain one rank. " +
                  count +
                  " biomes cleared for mastery. Continue deeper for a bigger payout or plan your next run."
              : "Open gate " +
                  (f.start === 101 ? 150 : 100) +
                  " this run to earn a rank and bank Pearls. Skipped gates pay nothing.",
          ) +
          (r.ready
            ? btn("shTab:2", "Plan next flood ›", "wide mint") +
              btn("review", "Review reset • +" + r.total + " Pearls", "wide")
            : btn("go:Mine", "Continue mining", "wide mint")),
        "box",
      ) +
      (f.trial >= 0 ? currentTrial(s) : "") +
      text(
        group("Current run", duration(f.elapsed)) +
          mini(
            (f.partial ? "Partial stats • " : "") +
              "Started at depth " +
              f.start +
              " • " +
              F.mods[f.mod],
          ) +
          mini(
            f.chosen
              .map((i) => blessText(s.floods, i, f.legend))
              .join("<br>") || "No blessing this run.",
          ) +
          mini(
            "Gate rewards stack. First clears from gate 150 add 1–3 Pearls. From rank 4, mine a gold diamond with a blue core for 1 extra Pearl per run.",
          ),
        "box",
      ) +
      btn("shTab:1", "Spend Pearls • Permanent tree", "wide ghost") +
      btn("shTab:3", "Ranks, records and mastery", "wide ghost")
    );
  }
  function currentTrial(s) {
    const f = s.flood,
      i = f.trial,
      won = F.challengeDone(s);
    return text(
      group(F.phase(s), won ? "Won" : "Gate " + F.targets[f.tier]) +
        mini(
          F.trials[i][1] +
            (i === 5
              ? " " + (3 - f.used) + " left."
              : i === 6 && !won
                ? " " + duration(F.limits[f.tier] - f.elapsed) + " left."
                : ""),
        ) +
        (won
          ? mini("Bonus locked in. Flood to claim the medal and Pearls.")
          : btn("quitTrial", "Abandon trial • keep mining", "wide ghost")),
      "box",
    );
  }
  function tree(s) {
    const p = ui.plan,
      b = ui.branch,
      i = ui.sel,
      owned = F.has(s, i),
      added = p.cart.includes(i),
      ready = F.canAdd(s, p.cart, i),
      tint = F.colors[b];
    const paid = (j) => F.has(s, j) || p.cart.includes(j);
    const points = [
      [10, 12],
      [30, 12],
      [50, 12],
      [70, 12],
      [30, 39],
      [50, 39],
      [30, 65],
      [50, 65],
      [70, 65],
      [90, 65],
    ];
    const wires = points
      .flatMap(([x, y], k) =>
        F.parents(k).map((parent) => {
          let [a, d] = points[parent];
          return (
            '<path d="M' +
            a +
            " " +
            d +
            (k === 8 && parent === 6 ? " L30 77 L70 77" : "") +
            " L" +
            x +
            " " +
            y +
            '" stroke="' +
            (paid(10 * b + k) ? tint : "#66567f") +
            '" stroke-width="1.4" />'
          );
        }),
      )
      .join("");
    return (
      text(
        group(
          pearl(s.pearls) + " saved",
          s.earned ? "+" + F.summary(s).total + " pending" : "No reset needed",
        ) +
          mini(
            "Unlock now with saved Pearls, or queue upgrades against your next payout. Follow the lit paths.",
          ),
        "box",
      ) +
      text(
        F.branches
          .map((name, j) =>
            action(
              "branch:" + j,
              icon(art[j]) + name,
              b === j ? "current" : "",
            ),
          )
          .join(""),
        "branchPicker",
      ) +
      '<div class="pearlTree" style="--branch:' +
      tint +
      '"><svg viewBox="0 0 100 80" preserveAspectRatio="none">' +
      wires +
      "</svg>" +
      points
        .map(([x, y], k) => {
          const id = b * 10 + k;
          return (
            '<button class="treeNode ' +
            (F.has(s, id)
              ? "built"
              : p.cart.includes(id)
                ? "queued"
                : F.canAdd(s, p.cart, id)
                  ? "available"
                  : "sleep") +
            (i === id ? " picked" : "") +
            '" style="left:' +
            x +
            "%;top:" +
            y * 1.25 +
            '%" data-act="node:' +
            id +
            '" aria-label="' +
            F.nodes[id][0] +
            '">' +
            icon(glyphs[b][k]) +
            "<small>" +
            (F.has(s, id) ? "✓" : p.cart.includes(id) ? "+" : F.cost(id)) +
            "</small></button>"
          );
        })
        .join("") +
      "</div>" +
      text(
        group(
          F.nodes[i][0],
          owned ? "Owned" : added ? "Planned" : pearl(F.cost(i)),
        ) +
          mini(
            F.nodes[i][1] +
              (i === 2 || i === 3
                ? " Guaranteed water and ore speed up too."
                : i === 23
                  ? " You must open gate 150 on this route to flood again."
                  : ""),
          ) +
          (owned
            ? ""
            : added
              ? btn("undo", "Remove last planned node", "wide ghost")
              : !ready
                ? mini(
                    "Requires " +
                      F.parents(i)
                        .filter((j) => !paid(j))
                        .map((j) => F.nodes[j][0])
                        .join(" and ") +
                      ".",
                  )
                : (s.earned
                    ? btn(
                        "planNode:" + i,
                        "Plan • " +
                          F.cost(i) +
                          (F.cost(i) === 1 ? " Pearl" : " Pearls"),
                        "wide mint",
                      )
                    : "") +
                  (s.pearls >= F.cost(i) && !p.cart.length
                    ? btn(
                        "buyNode:" + i,
                        "Unlock now • " +
                          F.cost(i) +
                          (F.cost(i) === 1 ? " Pearl" : " Pearls"),
                        "wide",
                      )
                    : "") +
                  (balance(s) < F.cost(i)
                    ? mini("Need " + (F.cost(i) - balance(s)) + " more Pearls.")
                    : "")),
        "box",
      ) +
      cart(s) +
      (s.earned ? btn("shTab:2", "Next run ›", "wide mint") : "")
    );
  }
  function cart(s) {
    const p = ui.plan;
    return !p.cart.length
      ? ""
      : text(
          group("Planned • " + F.spending(p) + " P", balance(s) + " left") +
            mini(p.cart.map((i) => F.nodes[i][0]).join(" • ")) +
            btn("undo", "Undo last", "ghost") +
            btn("clearTree", "Clear plan", "ghost"),
          "box",
        );
  }
  function blessText(n, i, l) {
    const [, stat] = F.blessings[i];
    return (
      (l === i ? "★ " : "") +
      F.blessings[i][0] +
      " • +" +
      F.magnitude(n, i, l) +
      (i === 7 ? " " : "% ") +
      stat
    );
  }
  function plan(s) {
    const p = ui.plan,
      n = s.floods + 1,
      max = F.slots(n),
      offers = F.offers(s),
      l = F.legend(s),
      camp = F.camp(s, p);
    const available = [1, 51, 101].filter(
      (x, i) => x === 1 || F.has(s, 21 + i) || p.cart.includes(21 + i),
    );
    return (
      text(
        group("Rank " + n + " • " + title(n), pearl(balance(s)) + " left") +
          mini(
            "Confirm to apply this plan. Leaving the shrine clears your draft. Pins and rerolls save immediately.",
          ) +
          (n === 1
            ? mini(
                "First flood tip • Plan Crank drill and Copper tools for 3 Pearls to speed up your next shaft.",
              )
            : "") +
          btn("shTab:1", "Plan permanent upgrades", "wide ghost") +
          (s.earned
            ? btn("review", "Review flood ›", "wide mint")
            : mini("Preview only until you clear a Pearl gate.")),
        "box",
      ) +
      cart(s) +
      (available.length > 1
        ? text(
            line("Starting depth", camp) +
              (p.trial >= 0
                ? mini("Trials always start at depth 1.")
                : ribbon(
                    available.map((x) => "D. " + x),
                    available.indexOf(camp),
                    "camp",
                  ) +
                  mini(
                    "Skipped gates give no Pearls or stars. Only depth 1 starts set speed records." +
                      (camp === 101 ? " Reach gate 150 to flood again." : ""),
                  )),
            "box",
          )
        : "") +
      (max
        ? text(
            group("Blessings", p.chosen.length + " / " + max) +
              mini(
                "Pick up to " +
                  max +
                  " for this run. Reroll once per flood. " +
                  (n >= 6
                    ? "Pin an offer to keep it on rerolls and future floods. ★ means legendary."
                    : "Pin a favourite at rank 6."),
              ) +
              offers
                .map((i) =>
                  text(
                    line(
                      icon(F.blessings[i][3]) +
                        " " +
                        (l === i ? "★ " : "") +
                        F.blessings[i][0],
                      btn(
                        "bless:" + i,
                        p.chosen.includes(i) ? "Chosen" : "Select",
                        p.chosen.includes(i) ? "mint" : "ghost",
                      ),
                    ) +
                      mini(
                        blessText(n, i, l).split(" • ")[1] +
                          (i === 3 ? " • Tool grades cost 25% fewer bars" : ""),
                      ) +
                      (n >= 6
                        ? btn(
                            "lockBless:" + i,
                            s.flood.pin === i ? "Unpin" : "Pin",
                            s.flood.pin === i ? "" : "ghost",
                          )
                        : ""),
                    "blessCard",
                  ),
                )
                .join("") +
              (s.flood.roll
                ? mini("Free reroll used.")
                : btn("redraw", "Reroll offers • Free", "wide ghost")),
            "box",
          )
        : info(
            "Blessings • Rank 2",
            "Choose a temporary power each time you start a shaft.",
          )) +
      (n >= 7
        ? text(
            group("Biome modifier", "Optional") +
              mini(
                "Dry Quarry is biome 1. Pick a bonus for odd or even biomes.",
              ) +
              F.mods
                .map((x, i) =>
                  btn(
                    "modifier:" + i,
                    x,
                    "wide " + (p.mod === i ? "mint" : "ghost"),
                  ),
                )
                .join(""),
            "box",
          )
        : "") +
      (n >= 3
        ? trials(s)
        : info(
            "Challenges • Rank 3",
            "Start at depth 1 with a restriction to earn bonus Pearls and a permanent medal.",
          )) +
      (s.earned ? btn("review", "Review flood ›", "wide mint") : "")
    );
  }
  function trials(s) {
    const p = ui.plan,
      n = s.floods + 1;
    return (
      caption(
        "Optional challenge • Start at depth 1. Reach the target gate and flood for bonus Pearls. First wins improve a permanent bonus. Restrictions last until you flood. Abandon from Flood at any time before winning.",
      ) +
      btn(
        "trial:-1",
        "No challenge",
        "wide " + (p.trial === -1 ? "mint" : "ghost"),
      ) +
      F.trials
        .map(([name, rule, buff], i) => {
          const tier = s.flood.medals[i],
            chosen = p.trial === i;
          return text(
            group(name, tier ? F.tiers[tier - 1] : "Unranked") +
              mini(rule) +
              mini("Medal • +" + F.trialBuff(s, i) + "% " + buff) +
              (chosen
                ? text(
                    F.tiers
                      .slice(0, n >= 35 ? 4 : 3)
                      .map((t, k) =>
                        btn(
                          "difficulty:" + k,
                          t,
                          k === p.tier ? "mint" : k > tier ? "dim" : "ghost",
                        ),
                      )
                      .join(""),
                    "ribbon",
                  ) +
                  mini(
                    "Open gate " +
                      F.targets[p.tier] +
                      (i === 6 ? " within " + duration(F.limits[p.tier]) : "") +
                      " • +" +
                      F.prizes[p.tier] +
                      (p.tier ? " Pearls. " : " Pearl. ") +
                      (tier <= p.tier
                        ? "New bonus +" +
                          [5, 7, 9, 12][p.tier] * (i === 3 ? 2 : 1) +
                          "%."
                        : "Medal already earned."),
                  )
                : btn("trial:" + i, "Choose " + name, "wide ghost")),
            "box",
          );
        })
        .join("")
    );
  }
  function records(s) {
    const f = s.flood;
    let body = "";
    if (!ui.sub)
      body =
        F.milestones
          .map(([n, r, u]) =>
            text(
              line(
                (s.floods >= n ? "✓ " : "") + n + " • " + r,
                s.floods === n ? "Now" : "",
                s.floods >= n ? "barrow green" : "barrow gold",
              ) + mini(u),
              "box",
            ),
          )
          .join("") +
        (s.floods >= 50
          ? info(
              "Ascension • Preview",
              "A future journey beyond the Primordial Ocean. No additional reset is available in this version.",
            )
          : "");
    if (ui.sub === 1)
      body =
        caption(
          "Each flood adds one star per biome actually cleared, up to five. Skips keep previous stars. Clear the first 50 ocean floors for an ocean star.",
        ) +
        info(
          "Local rewards",
          "1 • +5% damage. 2 • +10% materials. 3 • 10% shorter surveys. 4 • Twice the ancient seam chance from rank 4. 5 • Auto-open funded gates here.",
        ) +
        line(
          "Five-star auto gates",
          btn("masterAuto", f.auto ? "On" : "Off", "ghost"),
          "box barrow",
        ) +
        areas
          .map(([name], i) =>
            text(
              line(name, stars(f.stars[i]), "barrow gold") +
                mini(
                  clearedLabel(s, i) +
                    (i === 12 ? " • Endless, no gate automation" : ""),
                ),
              "box",
            ),
          )
          .join("");
    if (ui.sub === 2)
      body =
        text(
          group("Lifetime Pearls", fmt(f.total)) +
            line("Best depth", fmt(s.record)) +
            line("Ancient seams", f.ores) +
            line(
              "Challenge medals",
              f.medals.reduce((a, b) => a + b, 0) + " / 32",
            ) +
            mini(
              "Run times include credited offline production. Fastest gates count complete starts from depth 1 only. Migrated runs show partial statistics.",
            ),
          "box",
        ) +
        text("Fastest gate clears", "sectionTitle") +
        f.best
          .map((t, i) =>
            line("Gate " + areas[i][1], t ? duration(t) : "—", "box barrow"),
          )
          .join("") +
        text("Recent floods • Last 20", "sectionTitle") +
        (f.history.length
          ? f.history
              .map(([d, p, t, w, k, i, j, won, start, partial], z) =>
                text(
                  group("Flood " + (s.floods - z), "+" + p + " Pearls") +
                    mini(
                      "Depth " +
                        start +
                        " → " +
                        d +
                        " • " +
                        duration(t) +
                        (partial ? " • Partial" : "") +
                        "<br>" +
                        fmt(k) +
                        " rocks • " +
                        fmt(w) +
                        " L" +
                        (i < 0
                          ? ""
                          : "<br>" +
                            F.trials[i][0] +
                            " " +
                            F.tiers[j] +
                            (won ? " ✓" : "")),
                    ),
                  "box",
                ),
              )
              .join("")
          : caption("Complete a flood to record this run."));
    return ribbon(["Ranks", "Mastery", "History"], ui.sub, "shSub") + body;
  }
  function clearedLabel(s, i) {
    return F.cleared(s, i)
      ? "Cleared this run"
      : i === 12
        ? "Reach depth 2051"
        : "Clear gate " + areas[i][1];
  }
  function review(s) {
    const p = ui.plan,
      r = F.summary(s),
      n = s.floods + 1;
    return (
      text(
        group("Rank " + s.floods + " → " + n, "+" + r.total + " Pearls") +
          mini(
            "Gates +" +
              s.earned +
              " • Records +" +
              s.flood.recordBonus +
              " • Trials +" +
              r.extra +
              " • Ancient +" +
              s.flood.seam,
          ) +
          line("Spend " + F.spending(p) + " Pearls", balance(s) + " saved"),
        "box",
      ) +
      (F.milestones.some(([k]) => k === n)
        ? mini("Unlock • " + F.milestones.find(([k]) => k === n)[2])
        : "") +
      info(
        "Next shaft • Depth " + F.camp(s, p),
        (p.cart.map((i) => F.nodes[i][0]).join(", ") || "No new upgrades") +
          "<br>" +
          (p.chosen.map((i) => blessText(n, i, F.legend(s))).join("<br>") ||
            "No blessings") +
          "<br>" +
          (p.trial < 0
            ? "No challenge"
            : F.trials[p.trial][0] +
              " • " +
              F.tiers[p.tier] +
              " • Gate " +
              F.targets[p.tier] +
              (p.trial === 6 ? " in " + duration(F.limits[p.tier]) : "")) +
          " • " +
          F.mods[p.mod],
      ) +
      info(
        "What stays",
        "Pearl upgrades, sanctuary, surface, gear, bits, research, relics, gems, boosts, maps, activities and collections.",
      ) +
      info(
        "What resets",
        "Depth, shaft upgrades, tank, stone, ore, bars and forge queue reset. Your water goes to the surface. Starting perks apply immediately.",
      ) +
      (s.flood.trial >= 0 && !F.challengeDone(s)
        ? info(
            "Unfinished trial",
            "Flooding now ends the trial without a medal or bonus.",
          )
        : "") +
      btn("editPlan", "Edit next run", "wide ghost") +
      btn("close", "Keep exploring", "wide ghost") +
      btn("flood", "Confirm Great Flood", "wide danger")
    );
  }
  function draw(s) {
    const body =
      s.record < 100
        ? '<div id="floodTemple"></div>' +
          info(
            "Gate 100 • The Great Flood",
            "Open gate 100 for 3 Pearls. Spend them on permanent upgrades and start a faster shaft. Your valley stays restored.",
          ) +
          btn("go:Mine", "Keep mining", "wide mint")
        : tabs(["Flood", "Tree", "Next run", "Records"], ui.tab, "shTab") +
          [intro, tree, plan, records][ui.tab](s);
    return text(sceneTitle("Pearl shrine") + body, "shrinePage");
  }
  return { ui, draw, review };
}
