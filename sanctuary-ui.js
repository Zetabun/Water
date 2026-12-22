import * as S from "./sanctuary.js?v=0.10.0";
import * as W from "./world.js";
import { portrait } from "./valley.js?v=0.10.0";
import { towns, labels, clock, fmt } from "./data.js?v=0.10.0";

export function sanctuaryUI({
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
}) {
  function level(s, n) {
    const { level, xp, slots } = S.progress(s, n);
    return text(
      line(
        "Sanctuary Lv " + level,
        level === 50 ? "Max" : (xp % 50) + " / 50 XP",
        "barrow gold",
      ) +
        bar(level === 50 ? 50 : xp % 50, 50) +
        mini(
          "Gift speed +" +
            Math.round(S.pace(s, n) * 100) +
            "% • +2% every five levels",
        ) +
        mini(
          "Companions " +
            s.san.team.length +
            " / " +
            slots +
            " • " +
            (slots >= 3
              ? slots === 4
                ? "All slots open"
                : "4th slot • Spirit bond in Nature"
              : "Next slot at Lv " + [2, 10, 20][slots]),
        ),
      "box",
    );
  }
  function list(s, n) {
    const v = s.san;
    return (
      level(s, n) +
      caption(
        "Record a visitor for 2 gems and 90s of faster drills. Feed it and complete requests for gifts and bonuses.",
      ) +
      (S.giftCount(s) > 1
        ? btn("allGifts", "Collect " + S.giftCount(s) + " gifts", "wide mint")
        : "") +
      (v.find >= 0
        ? btn("discover", "✦ Collect " + S.finds[v.find][0], "wide mint")
        : "") +
      rows(
        W.species.map(([kind], i) => {
          const logged = S.seen(s, i),
            here = W.present(s, n, i);
          return row(
            portrait(i),
            logged ? S.name(s, i) : kind,
            logged
              ? S.stages[S.rank(s, i) - 1] +
                  (S.team(s, i) ? " • Active" : "") +
                  (v.gifts[i]
                    ? " • " + v.gifts[i] + " gifts"
                    : v.wait[i] === 0
                      ? " • Request"
                      : "")
              : W.habitat(i),
            logged
              ? btn(
                  "pet:" + i,
                  v.gifts[i]
                    ? "Gifts"
                    : v.charge[i] >= S.recharge
                      ? "Skill"
                      : "Visit",
                  v.gifts[i] ? "mint" : "ghost",
                )
              : here
                ? btn("spot:" + i, "Record", "mint")
                : text("Away", "sub"),
          );
        }),
      )
    );
  }
  function pet(s, n, i) {
    const v = s.san,
      r = S.rank(s, i),
      [home, stat, strength, key, num] = S.residents[i],
      next = S.hearts[r],
      count = v.gifts[i],
      cap = S.capacity(s, i),
      active = S.team(s, i),
      [item, cost] = S.request(s, i);
    const until = (S.interval - v.ticks[i]) / S.rate(s, i, S.pace(s, n));
    return (
      text(
        portrait(i) +
          text(
            S.name(s, i) +
              mini(
                (v.names[i].length ? W.species[i][0] + " • " : "") +
                  S.stages[r - 1],
              ) +
              text("♥".repeat(r) + "♡".repeat(5 - r), "heartRow"),
          ) +
          btn("petName:" + i, "Name", "ghost"),
        "petHead",
      ) +
      text(
        line(
          "Friendship",
          next ? v.friend[i] + " / " + next : "Bonded",
          "barrow green",
        ) +
          bar(v.friend[i], next || 180) +
          mini(
            [
              "Earn 10 friendship to start receiving gifts.",
              "Reach 40 to bring this companion along.",
              "Reach 95 to add a special reward to new gifts while active.",
              "Reach 180 for a permanent +1% " + stat + ".",
              "Permanent +1% " + stat + " even off the team.",
            ][r - 1],
          ),
        "box",
      ) +
      (r >= 4
        ? text(
            text(S.skills[i], "gold") +
              mini(
                "Charges in four hours on your team, even offline. Holds one use.",
              ) +
              (active
                ? btn(
                    "petSkill:" + i,
                    v.charge[i] >= S.recharge
                      ? "Use skill"
                      : "Ready in " +
                          clock((S.recharge - v.charge[i]) / S.chargeRate(s)),
                    "wide " + (v.charge[i] >= S.recharge ? "mint" : "ghost"),
                  )
                : mini("Add to team to charge and use.")),
            "box",
          )
        : "") +
      (count
        ? btn(
            "gift:" + i,
            "Collect " +
              count +
              " gift" +
              (count > 1 ? "s" : "") +
              (v.bonus[i] ? " • " + v.bonus[i] + " special" : ""),
            "wide mint",
          )
        : "") +
      (r < 5
        ? btn(
            "feed:" + i,
            v.feed[i]
              ? "Snack in " + clock(v.feed[i])
              : "Feed • 10 L for +10 friendship",
            "wide " + (v.feed[i] ? "ghost" : "mint"),
          )
        : "") +
      text(
        line("Request", v.wait[i] ? clock(v.wait[i]) : "Ready", "barrow gold") +
          (v.wait[i]
            ? mini("A new request arrives every 20 minutes.")
            : mini(
                "Bring " +
                  cost +
                  " " +
                  labels[item] +
                  " • Have " +
                  fmt(s[item]) +
                  "<br>Earn 2 scrap" +
                  (r < 5 ? " and 25 friendship." : "."),
              ) +
              btn("job:" + i, "Give " + cost + " " + labels[item], "wide")) +
          mini(
            "Pool • " +
              fmt(s.pool) +
              " L. Recorded visitors stay available here even when off the map.",
          ),
        "box",
      ) +
      text(
        line("Companion", "+" + strength + "% " + stat, "barrow green") +
          (r >= 3
            ? btn(
                "team:" + i,
                active ? "Remove from team" : "Add to team",
                "wide " + (active ? "ghost" : "mint"),
              )
            : mini("Unlocks at Friendly and Sanctuary Lv 2.")) +
          mini(
            "Familiar • " +
              count +
              " / " +
              cap +
              " gifts saved" +
              (r > 1 && count < cap ? " • Next in " + clock(until) : "") +
              ". Each holds " +
              ["1 scrap", "2 notes", "1 bundle"][i % 3] +
              ".",
          ) +
          mini(
            "Trusted • While active, each new gift also gives " +
              S.reward(key, num) +
              "." +
              (r < 4 ? " Skill • " + S.skills[i] + "." : ""),
          ) +
          btn(
            "house:" + home,
            S.homes[home][0] + " • Lv " + v.homes[home],
            "wide ghost",
          ),
        "box",
      )
    );
  }
  function homes(s, n, choice) {
    return (
      caption(
        "Build a home for faster gifts. Each level gives its recorded residents 5 friendship. Levels 2 and 4 add gift space.",
      ) +
      S.homes
        .map((_, i) => i)
        .sort((a, b) => Number(b === choice) - Number(a === choice))
        .map((i) => {
          const [name, district, , , , img] = S.homes[i],
            lv = s.san.homes[i],
            p = S.price(s, i);
          return text(
            line(icon(img) + " " + name, "Lv " + lv + " / 5", "barrow gold") +
              mini(
                W.species
                  .filter((_, j) => S.residents[j][0] === i)
                  .map((a) => a[0])
                  .join(" • ") + (i === 5 ? " • Unlocks crystal flow" : ""),
              ) +
              (n < district
                ? mini("Restore " + towns[district - 1])
                : lv >= 5
                  ? mini("Max • +60% gift speed and 2 extra spaces each.")
                  : mini(
                      "Gift speed +" +
                        lv * 12 +
                        "% → +" +
                        (lv + 1) * 12 +
                        "% • Have " +
                        fmt(s.pool) +
                        " L and " +
                        fmt(s[p.key]) +
                        " " +
                        labels[p.key],
                    ) +
                    btn(
                      "buildHome:" + i,
                      (lv ? "Upgrade" : "Build") +
                        " • " +
                        fmt(p.water) +
                        " L + " +
                        p.cost +
                        " " +
                        labels[p.key],
                      "wide " +
                        (s.pool >= p.water && s[p.key] >= p.cost
                          ? "mint"
                          : "ghost"),
                    )),
            "box",
          );
        })
        .join("")
    );
  }
  function flow(s, n) {
    const v = s.san;
    return (
      text(
        line(
          "Pool • " + fmt(s.pool) + " L",
          S.flowCost(s) + " L/min",
          "barrow green",
        ) +
          mini(
            "Choose 0–3 per line. Paid by the minute, from the top down. Changing a rate takes effect next payment. Zero stops it now. Empty lines resume when refilled.",
          ) +
          mini(
            "Optional boosts run offline. Regular gardens, orders and the pier use water separately. Lifetime deliveries stay safe.",
          ),
        "box",
      ) +
      S.pipes
        .map(([title, need, cost, amt, label, img], i) => {
          const k = v.flow[i],
            live = v.paid[i];
          return text(
            line(icon(img) + " " + title, k * cost + " L/min", "barrow gold") +
              mini(
                "+" +
                  live * amt +
                  "% " +
                  label +
                  (live !== k
                    ? live
                      ? " • Changes in " + clock(v.time[i])
                      : " • Waiting for water"
                    : ""),
              ) +
              (S.pipeOpen(s, n, i)
                ? text(
                    [0, 1, 2, 3]
                      .map((j) =>
                        btn(
                          "flow:" + i + ":" + j,
                          j ? "+" + j * amt + "%" : "Off",
                          k === j ? "mint" : "ghost",
                        ),
                      )
                      .join(""),
                    "flowBtns",
                  )
                : mini(
                    i === 4
                      ? "Build the crystal spring."
                      : "Restore " + towns[need - 1] + ".",
                  )),
            "box",
          );
        })
        .join("")
    );
  }
  function guide(s, n) {
    return (
      level(s, n) +
      [
        [
          "Restore the valley",
          "Every 50 XP raises your level. Earn 15 XP per district, 10 per sighting, 12 per home level and 1 per friendship point. Finds and gifts add up to 200 more.",
        ],
        [
          "Follow the signs",
          "Yellow ! means a new visitor. A heart marks a request, a red parcel means gifts and a sparkle hides loot. One find waits for you, then another appears in 15 minutes.",
        ],
        [
          "Make friends",
          "Feed with 10 L every five minutes or fill a request every 20. Familiar animals save a gift every two hours. Their homes speed this up. They never lose friendship.",
        ],
        [
          "Bring a companion",
          "At levels 2, 10 and 20, unlock a team slot. At level 20, Spirit bond in the Pearl tree adds a fourth. Friendly companions boost production. Trusted ones improve gifts and charge special skills. Bonded animals give an extra permanent 1%.",
        ],
        [
          "Share water",
          "Optional lines spend pool water for faster production. Gifts and water use respect the offline cap. Homes, friendship, team and levels survive floods.",
        ],
      ]
        .map(([a, b]) => text(text(a, "green") + mini(b), "box"))
        .join("") +
      btn("surfaceGuide", "View district rewards", "wide ghost")
    );
  }
  return (s, n, tab, id, msg) =>
    text(
      tabs(["Friends", "Homes", "Water", "Guide"], tab, "sanTab") +
        (msg ? text(msg, "payout") : "") +
        (tab === 0 && id >= 0
          ? btn("sanTab:0", "‹ All residents", "ghost") + pet(s, n, id)
          : [list, homes, flow, guide][tab](s, n, id)),
      "sanPage",
    );
}
