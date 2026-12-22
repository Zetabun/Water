import * as L from "./living.js";
import {
  drills,
  threshold,
  wet,
  irrigated,
  skeleton,
  comboSpeed,
} from "./game.js?v=0.5.0";
import { fmt, minerals } from "./data.js";
const sheets = {};
export function atlas(name) {
  if (!sheets[name]) {
    let im = new Image();
    im.src = "art/" + name + ".png";
    sheets[name] = im;
  }
  return sheets[name];
}
const pixel = atlas("Pixel");
const sprites = {
  Pixel: {
    stone: [32, 9, 60],
    copper: [246, 6, 66],
    steel: [428, 8, 68],
    gems: [612, 7, 62],
    settings: [810, 5, 65],
    pick: [53, 1607, 88],
    mine: [53, 1607, 88],
    forge: [226, 1609, 88],
    surface: [407, 1608, 87],
    lab: [581, 1608, 88],
    relics: [752, 1606, 89],
    tray: [9, 1166, 145],
    pump: [11, 1315, 143],
    valve: [14, 1459, 134],
    shell: [493, 952, 66],
    water: [14, 960, 64],
    drill: [9, 460, 76],
    gear: [810, 5, 65],
  },
  Forge: {
    bar: [27, 1205, 119],
    ingot: [21, 1348, 130, 110],
    hammer: [663, 373, 75, 124],
  },
  Lab: {
    samples: [29, 638, 76, 84],
    spring: [263, 917, 148],
    rock: [61, 936, 127, 111],
    lens: [53, 946, 129, 101],
    power: [716, 942, 112],
  },
  Relics: {
    fragments: [499, 743, 78],
    split: [204, 962, 139],
    float: [33, 960, 133],
    crown: [378, 963, 134],
    question: [538, 952, 156],
  },
  Surface: {
    fish: [23, 1310, 117],
    pier: [20, 1429, 125],
    tree: [679, 1034, 66],
  },
  Minerals: {
    soft: [193, 762, 152],
    aqua: [380, 768, 126, 134],
    gem: [550, 764, 143],
    book: [10, 266, 864, 442],
  },
  Prestige: { pearls: [534, 968, 60] },
  River: {
    sail: [363, 597, 154],
    notes: [32, 1043, 75],
    crate: [27, 1393, 109, 92],
    wave: [17, 1229, 121],
  },
  Gardens: {
    leaf: [332, 1280, 111, 117],
    flower: [89, 1285, 133, 113],
    lily: [600, 1284, 138, 116],
  },
  Fossils: {
    bone: [60, 255, 100],
    brush: [357, 1349, 142, 97],
    chisel: [637, 1352, 133, 94],
  },
  DriftChest: {
    chest: [551, 956, 88, 62],
    iron: [50, 1148, 112],
    rush: [32, 1288, 152],
    wind: [30, 1424, 157],
  },
};
let list = {};
for (let [name, set] of Object.entries(sprites))
  for (let [id, coords] of Object.entries(set)) list[id] = [name, ...coords];
list.rain = list.water;
export function crop(name, x, y, w, h = w, style = "") {
  return `<span aria-hidden="true" class="sprite" style="aspect-ratio:${w}/${h};background-image:url(art/${name}.png);background-size:${88700 / w}% ${177400 / h}%;background-position:${(100 * x) / (887 - w || 1)}% ${(100 * y) / (1774 - h || 1)}%;${style}"></span>`;
}
export const icon = (id, style = "") => {
  let [name, x, y, w, h] = list[id] || list.aqua;
  return crop(name, x, y, w, h || w, style);
};
export const picture = (name, y, h, inside = "", style = "") =>
  `<div class="picture" style="background-image:url(art/${name}.png);aspect-ratio:887/${h};background-position:0 ${(100 * y) / (1774 - h)}%;${style}">${inside}</div>`;
const snap = Math.round;
function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(snap(x), snap(y), snap(w), snap(h));
}
function sprite(c, im, sx, sy, sw, sh, x, y, w, h) {
  if (im.complete && im.naturalWidth)
    c.drawImage(im, sx, sy, sw, sh, snap(x), snap(y), w, h);
}
function path(c, coords, color, width = 1) {
  c.beginPath();
  coords.forEach(([x, y], j) =>
    j ? c.lineTo(snap(x), snap(y)) : c.moveTo(snap(x), snap(y)),
  );
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function label(c, txt, x, y, color, size = 9) {
  c.font = size + "px Digits,Pixel,monospace";
  c.textAlign = "center";
  x = Math.max(22, Math.min(202, x));
  c.lineWidth = 2;
  c.strokeStyle = "#171129";
  c.strokeText(txt, x, y);
  c.fillStyle = color;
  c.fillText(txt, x, y);
}
const ink = "#170f28",
  aqua = "#63f7d4",
  yellow = "#ffdf54";
const pos = (i) => [24 + (i % 8) * 22, 31 + Math.floor(i / 8) * 22];
export function mineScreen(canvas) {
  const c = canvas.getContext("2d", { alpha: false });
  c.scale(2, 2);
  c.imageSmoothingEnabled = false;
  let beads = [],
    fx = [],
    nums = [],
    marks = {},
    last = 0,
    waterY = 180,
    selected = -1,
    arm = [65, 65, 100, 100];
  const wave = new Float32Array(57),
    vel = new Float32Array(57);
  function impact(e, s) {
    const [left, top] = pos(e.i),
      x = left + 10,
      y = top + 9;
    let time = performance.now() + (s.motion ? (e.cascade || 0) * 72 : 0);
    if (
      e.broken &&
      s.motion &&
      window.matchMedia("(prefers-reduced-motion: no-preference)").matches
    ) {
      const stage = canvas.getBoundingClientRect();
      const targets = [
        0,
        ...(e.ore && s.region ? [1] : []),
        ...(e.golden || e.geode ? [3] : []),
      ];
      for (const idx of targets) {
        const dest = document
          .querySelectorAll("#hud .resource")
          [idx].getBoundingClientRect();
        const img = document.createElement("span");
        img.className = "flying";
        img.innerHTML = icon(["stone", "copper", "steel", "gems"][idx]);
        const left = stage.left + (x * stage.width) / 224,
          top = stage.top + (y * stage.height) / 190;
        img.style.left = left + "px";
        img.style.top = top + "px";
        document.body.append(img);
        const dx = dest.left + dest.width * 0.25 - left,
          dy = dest.top + dest.height * 0.5 - top;
        const anim = img.animate(
          [
            { transform: "translate(-50%,-50%) scale(.25)", opacity: 0 },
            {
              transform: "translate(" + (dx * 0.08 + 12) + "px,-24px)",
              opacity: 1,
              offset: 0.3,
            },
            {
              transform: "translate(" + dx + "px," + dy + "px) scale(.5)",
              opacity: 0.25,
            },
          ],
          {
            duration: 510,
            delay: (e.cascade || 0) * 72,
            fill: "both",
            easing: "ease-in",
          },
        );
        anim.onfinish = () => img.remove();
      }
    }
    marks[e.i] = [time, e.broken];
    if (s.motion) {
      for (let k = 0; k < (e.broken ? 6 : 2); k++)
        fx.push({
          x,
          y,
          vx: Math.random() * 48 - 24,
          vy: -Math.random() * 40,
          t: time,
          col: e.crit ? yellow : e.kind === 2 ? "#fe9450" : "#8a98c1",
        });
      if (e.litres > 0 || e.sub)
        for (
          let k = 0;
          k <
          (e.burst ? 23 : e.sub ? 4 : Math.min(11, Math.ceil(e.litres) + 1));
          k++
        ) {
          beads.push({
            x,
            y,
            b: e.sub && !e.burst,
            v: e.burst ? -65 - Math.random() * 95 : 0,
            dx: (Math.random() - 0.5) * (e.burst ? 162 : 18),
            t: time + k * (e.burst ? 9 : 32),
          });
        }
      beads = beads.slice(-30);
      fx = fx.slice(-24);
    }
    if (e.broken || e.manual)
      nums.push({
        x,
        y: y - 5,
        t: time,
        crit: e.crit,
        str: e.geode
          ? "+3 gems"
          : e.golden
            ? "+5 stone"
            : e.broken
              ? e.ore
                ? "+" + e.ore + " ore"
                : e.litres
                  ? "+" + fmt(e.litres) + " L"
                  : s.lab[1]
                    ? minerals[s.region * 5 + e.kind]
                    : "+" + e.stone
              : (e.crit ? "Crit " : "") + e.hit,
        color: e.crit ? yellow : e.litres ? aqua : "#fff5d9",
      });
    nums = nums.slice(-3);
  }
  let previousFill = 0;
  function draw(s, time, open) {
    const w = s.living;
    const pulse = w.pending >= 0 || w.site >= 0 || w.event >= 0;
    let dt = Math.min(0.04, (time - last) / 1000);
    last = time;
    const anim = s.motion ? time / 1000 : 0;
    rect(c, 0, 0, 224, 190, ink);
    sprite(c, pixel, 0, 185, 887, 122, 0, 0, 224, 31);
    for (let x of [21, 199])
      rect(
        c,
        x,
        19,
        3,
        3,
        Math.floor(anim * 3) % 3 === 1 ? "#ffbb3e" : "#fff9ac",
      );
    for (let x of [5, 207]) {
      for (let y = 32; y < 160; y += 15)
        sprite(c, pixel, 10, 339, 40, 59, x - 3, y, 11, 15);
      rect(c, x - 3, 31, 11, 3, "#6377a1");
      rect(c, x - 3, 160, 11, 3, "#6377a1");
    }
    s.tiles.forEach((t, i) => {
      let [x, y] = pos(i),
        k = t.kind;
      const stamp = marks[i],
        age = stamp ? time - stamp[0] : 1e4;
      if (age >= 0 && age < 95 && s.motion) {
        if (stamp[1]) return;
        y++;
      }
      const src = [
        [94, 309],
        [360, 311],
        [271, 310],
        [533, 310],
        [625, 494],
      ][k];
      if (k === 2 && (s.region === 3 || s.region === 4))
        src.splice(0, 2, 537, 311);
      if (t.water && k < 2) src.splice(0, 2, 358, 400);
      if (k === 3) src.splice(0, 2, 535, 311);
      rect(c, x, y, 20, 20, "#444b72");
      sprite(c, pixel, ...src, 80, 80, x, y, 20, 20);
      if (s.region > 0)
        rect(
          c,
          x,
          y,
          20,
          20,
          [
            "",
            "#d5b99724",
            "#ff9b4420",
            "#056fb320",
            "#41268837",
            "#c455ed2e",
            "#26a17b45",
            "#69cff347",
            "#df552337",
          ][s.region] || "#2edeb533",
        );
      if (k === 1 && !t.water) {
        rect(c, x + 4, y + 7, 8, 1, "#7a84a4");
        rect(c, x + 7, y + 10, 9, 1, "#7a84a4");
      }
      if (k === 3 && s.region === 3) rect(c, x + 4, y + 5, 11, 10, "#2fe2fbcc");
      if (k === 4) {
        rect(c, x + 3, y + 3, 5, 1, yellow);
        rect(c, x + 5, y + 1, 1, 5, yellow);
      }
      if (t.water && k >= 2)
        path(
          c,
          [
            [x + 2, y],
            [x + 4, y + 5],
            [x + 2, y + 9],
            [x + 4, y + 14],
            [x, y + 18],
          ],
          aqua,
          1.5,
        );
      if (t.golden || t.geode) {
        const gold = t.golden,
          edge = gold ? "#f48b28" : "#8e5afb",
          shine = gold ? "#ffec59" : "#efa9ff";
        rect(c, x + 1, y + 1, 18, 18, gold ? "#73422c" : "#432974");
        for (let [dx, dy, w, h] of [
          [3, 8, 5, 7],
          [8, 3, 5, 13],
          [13, 6, 4, 8],
        ]) {
          rect(c, x + dx, y + dy, w, h, edge);
          rect(c, x + dx + 1, y + dy - 1, w - 2, h - 1, shine);
          rect(c, x + dx + 1, y + dy, 1, 3, "#fff");
        }
        if (t.geode)
          for (const [idx, dx, dy, w, h] of [
            [i - 8, 7, -2, 6, 4],
            [i - 1, -2, 7, 4, 6],
          ])
            if (s.tiles[idx]?.geode && Math.abs((idx % 8) - (i % 8)) <= 1)
              rect(c, x + dx, y + dy, w, h, edge);
        if (t.water) rect(c, x + 1, y + 17, 17, 2, aqua);
        if (Math.floor(anim * 4) % 3 !== 2) {
          rect(c, x + 12, y + 3, 7, 1, "#fff");
          rect(c, x + 15, y, 1, 7, "#fff");
        }
      }
      if (t.hp < t.max) {
        path(
          c,
          [
            [x + 7, y],
            [x + 12, y + 6],
            [x + 9, y + 10],
            [x + 13, y + 15],
            [x + 12, y + 20],
          ],
          ink,
          1.6,
        );
        if (t.hp < t.max * 0.6)
          path(
            c,
            [
              [x + 9, y + 10],
              [x + 4, y + 11],
              [x, y + 8],
            ],
            ink,
            1.4,
          );
        rect(c, x + 1, y + 17, 18, 2, ink);
        rect(c, x + 1, y + 17, Math.max(1, (18 * t.hp) / t.max), 2, "#ffdb86");
      }
      if (
        i === selected ||
        s.pin === s.region * 5 + k ||
        (s.u.prospect && k === 2) ||
        (!s.total && s.journal.tips && i === 19) ||
        (s.charts >= 6 && s.total % 40 < 4 && t.water >= 6)
      ) {
        c.strokeStyle = i === selected ? "white" : yellow;
        c.lineWidth = 1;
        c.strokeRect(x + 0.5, y + 0.5, 19, 19);
      }
    });
    for (let j = 0; j < Math.max(2, drills(s)); j++) {
      const active = j < drills(s),
        right = j % 2;
      let i = s.targets[j] ?? -1,
        [tx, ty] = i >= 0 ? pos(i) : pos(right ? 15 : 8);
      let target = i >= 0 ? ty + 10 : 80;
      arm[j] +=
        Math.sign(target - arm[j]) *
        Math.min(Math.abs(target - arm[j]), dt * 540);
      const y = arm[j];
      c.save();
      if (right) {
        c.translate(224, 0);
        c.scale(-1, 1);
      }
      if (!active) c.globalAlpha = 0.72;
      sprite(c, pixel, 12, 462, 100, 75, 2, y - 10, 25, 19);
      if (active && i >= 0) {
        let end = right ? 224 - tx - 20 : tx;
        if (Math.abs(target - y) < 4) {
          rect(c, 18, y - 1, end - 17, 3, "#1714269c");
          rect(c, 18, y, end - 17, 1, "#8897b5");
          let tip = end + Math.round(Math.sin(anim * 30));
          sprite(c, pixel, 67, 486, 45, 34, tip - 4, y - 4, 11, 8);
          if (Math.sin(anim * 13) > 0)
            rect(c, tip + 6, y - 4, 1.5, 1.5, yellow);
        }
      }
      c.restore();
    }
    if (!s.total && s.journal.tips && selected < 0) {
      const px = 102,
        py = 86 + Math.round(Math.sin(anim * 6) * 2);
      const hand = [
        "..XX........",
        ".XWWX.......",
        ".XWWX.......",
        ".XWWXXXX....",
        ".XWWXWWXXX..",
        ".XWWWWWWWWX.",
        "XXWWWWWWWWWX",
        "XWWWWWWWWWWX",
        ".XWWWWWWWWWX",
        "..XWWWWWWWX.",
        "...XWWWWWWX.",
        "....XXXXXX..",
      ];
      hand.forEach((r, y) =>
        [...r].forEach((a, x) => {
          if (a !== ".")
            rect(
              c,
              px + x * 1.5,
              py + y * 1.5,
              2,
              2,
              a === "W" ? "#fff6d8" : "#170e2a",
            );
        }),
      );
    }
    if (s.journal.combo >= 2 && !pulse) {
      rect(c, 66, 5, 92, 17, "#160d26ef");
      label(
        c,
        "×" + s.journal.combo + "  Pick +" + comboSpeed(s) + "%",
        112,
        15,
        yellow,
        8,
      );
      rect(c, 69, 18, (86 * s.journal.streak) / 4, 2, aqua);
    }
    if (selected >= 0) {
      const [x, y] = pos(selected),
        t = s.tiles[selected];
      const ly = y < 65 ? y + 42 : y - 14,
        lx = Math.min(180, Math.max(44, x + 10));
      rect(c, lx - 40, ly - 9, 80, 13, "#150e27ed");
      label(c, fmt(t.hp) + " / " + fmt(t.max) + " HP", lx, ly, "#fff3d4", 8);
    }
    const fill = s.water / s.cap;
    let goal =
      fill < 0.5
        ? 182 - fill * 38
        : fill < threshold(s)
          ? 140 - (fill - 0.5) * 48
          : 118 - (fill - threshold(s)) * 20;
    if (s.motion && Math.abs(fill - previousFill) > 0.03) {
      const impulse =
        Math.sign(previousFill - fill) *
        Math.min(4, Math.abs(fill - previousFill) * 15);
      for (let i = 1; i < 56; i++) vel[i] += impulse * Math.cos(i * 0.24);
    }
    previousFill = fill;
    waterY += s.motion ? (goal - waterY) * Math.min(1, dt * 7) : goal - waterY;
    for (let i = 1; i < 56; i++)
      vel[i] +=
        (wave[i - 1] + wave[i + 1] - 2 * wave[i]) * 0.27 - wave[i] * 0.045;
    for (let i = 0; i <= 56; i++) {
      wave[i] = (wave[i] + vel[i]) * 0.94;
      vel[i] *= 0.94;
    }
    for (let x = 0; x < 224; x += 2) {
      const base = snap(
        waterY +
          wave[x >> 2] +
          Math.sin(x * 0.28 + anim * 4) * 0.85 +
          Math.sin(x * 0.15 - anim * 2) * 0.7,
      );
      if (s.water <= 0 && waterY > 181) continue;
      const high = fill >= 0.75;
      rect(c, x, base, 2, 190 - base, high ? "#047db6b5" : "#0079b59c");
      if (high) {
        const shaft = (x + Math.floor(anim * 5)) % 41;
        if (shaft < 9)
          rect(c, x, base + 2, 2, Math.min(27, 189 - base), "#63f1fd1c");
      }
      if ((x + Math.floor(anim * 8)) % 21 < 5)
        rect(c, x, base + 1, 2, 1, "#dcffff");
      if (base < 164) rect(c, x, base, 2, 164 - base, "#137eac4a");
      rect(c, x, base, 2, 1.65, aqua);
      if ((x + Math.floor(anim * 6)) % 13 < 2)
        rect(c, x, base + 2, 3, 1, "#39b4ef");
    }
    for (let i = 0; i < 14; i++) {
      let x = (i * 77 + anim * 5) % 228,
        y = 165 + ((i * 7) % 24);
      if (s.water && y > waterY + 2) rect(c, x, y, 6 + (i % 9), 1, "#53cbf5");
    }
    for (let i = 0; i < 16; i++) {
      const [x, y] = pos(i + 32);
      if (wet(s, i + 32) && !s.shells[i] && i % 3 === 1) {
        let dy = (i + anim * 4) % 11;
        c.strokeStyle = "#9effff";
        c.lineWidth = 1;
        c.strokeRect(x + 9.5, y + 14.5 - Math.floor(dy), 2, 2);
      }
      if (s.shells[i]) {
        sprite(c, pixel, 185, 782, 68, 62, x + 2, y + 2, 16, 15);
        if (s.shells[i] > 1) label(c, "2", x + 16, y + 18, yellow, 7);
      } else if (s.soak[i] && (s.u.sluice || s.exhibits[1]))
        rect(c, x + 2, y + 18, (16 * s.soak[i]) / (6 - s.u.jets), 1, aqua);
    }
    if (pulse && s.journal.combo >= 2) {
      const x = 6;
      rect(c, x, 30, 16, 13, ink);
      label(c, "×" + s.journal.combo, 23, 39, yellow, 7);
      rect(c, x, 41, (16 * s.journal.streak) / 4, 1, aqua);
    }
    // Side channels feed the same moving waterline the droplets collide with.
    if (w.site === L.SPRING || w.site === L.RIVER) {
      for (const side of [0, 1]) {
        const width = w.site === L.RIVER ? 12 : 6,
          x = side ? 211 - width : 13;
        rect(c, x - 2, 38, width + 4, 5, "#596a96");
        rect(c, x, 43, width, waterY - 43, "#169cef");
        for (let line = 0; line < width; line += 2) {
          const dy = (line * 23 + anim * 112) % (waterY - 45);
          rect(
            c,
            x + line,
            43 + dy,
            2,
            Math.min(waterY - 43 - dy, 11),
            line % 4 ? "#b5ffff" : "#4bdafb",
          );
        }
        for (let k = 0; k < 8; k++) {
          const f = (anim * 2 + k * 0.16) % 1;
          rect(
            c,
            x + width / 2 + (k % 2 ? 1 : -1) * f * (4 + k),
            waterY - 26 * f * (1 - f),
            2,
            2,
            "#d8ffff",
          );
        }
      }
    }
    if (w.event === L.RAIN || w.event === L.GEMFALL) {
      const rain = w.event === L.RAIN;
      for (let i = 0; i < (rain ? 35 : 8); i++) {
        const dy = (anim * (rain ? 102 : 48) + i * 37) % waterY;
        const x = (i * 79 + Math.floor(dy * 0.14)) % 222;
        if (rain) rect(c, x, dy, 1, 6, "#80f4ffaa");
        else {
          rect(c, x - 2, dy - 1, 5, 3, "#d26bf6");
          rect(c, x - 1, dy - 2, 3, 5, "#bf44d5");
          rect(c, x - 1, dy - 2, 2, 2, "#fff3fa");
        }
        if (dy > waterY - 6) rect(c, x - 2, waterY - 1, 6, 1, "white");
      }
    }
    if (w.event >= 0) {
      const tint = [
        "#e88bff",
        yellow,
        "#81d5ff",
        "#ff863a",
        "#f4c69d",
        "#fc9ef7",
        aqua,
      ][w.event];
      for (let i = 0; i < 14; i++) {
        const x = (i * 43 + anim * 15) % 224,
          y = waterY + ((i * 17 + anim * 6) % Math.max(2, 188 - waterY));
        if (fill > 0) rect(c, x, y, 3, 1, tint);
      }
    }
    // Keep vault and crystal targets readable through a flooded row.
    for (const i of w.marks) {
      const [x, y] = pos(i),
        gold = w.site === L.VAULT;
      const color = gold ? "#ffda4b" : "#d786ff";
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, 19, 19);
      rect(c, x + 3, y + 3, 14, 14, "#160f26e8");
      if (gold) {
        rect(c, x + 7, y + 4, 6, 6, "#ffda4b");
        rect(c, x + 9, y + 6, 2, 4, ink);
        rect(c, x + 5, y + 8, 10, 7, "#ec8428");
        rect(c, x + 5, y + 8, 10, 3, yellow);
        rect(c, x + 9, y + 10, 2, 4, ink);
      } else {
        for (let j = -5; j <= 5; j++) {
          const h = 6 - Math.abs(j);
          rect(c, x + 10 + j, y + 10 - h, 1, h * 2, j < 0 ? color : "#9f4dd7");
        }
        rect(c, x + 8, y + 7, 2, 4, "#fff");
      }
      if (Math.sin(anim * 6 + i) > 0) rect(c, x + 2, y, 5, 2, "#fff");
    }
    beads = beads.filter((d) => {
      if (time < d.t) return true;
      d.x += d.dx * dt;
      if (d.b) {
        d.y -= 38 * dt;
        c.strokeStyle = "#bdffff";
        c.strokeRect(d.x, d.y, 2, 2);
      } else {
        d.v += 350 * dt;
        d.y += d.v * dt;
        rect(c, d.x, d.y, 2, 3, aqua);
        rect(c, d.x, d.y - 1, 1, 1, "#cbffff");
      }
      if ((d.b ? d.y <= waterY : d.y >= waterY) || time - d.t > 1300) {
        vel[Math.max(1, Math.min(55, Math.floor(d.x / 4)))] += d.b
          ? -0.24
          : 0.56;
        return false;
      }
      return true;
    });
    fx = fx.filter((o) => {
      if (time < o.t) return true;
      let a = (time - o.t) / 1000;
      rect(c, o.x + a * o.vx, o.y + a * o.vy + 100 * a * a, 2, 2, o.col);
      return a < 0.38;
    });
    nums = nums.filter((o) => {
      let a = time - o.t;
      if (a < 0) return true;
      label(
        c,
        (o.crit ? "Crit! " : "") + o.str,
        o.x,
        o.y - (s.motion ? a * 0.02 : 0),
        o.color,
        o.crit ? 11 : 9,
      );
      return a < 600;
    });
    if (open) {
      const im = atlas("DriftChest");
      if (im.naturalWidth) {
        c.save();
        c.beginPath();
        for (const [x, y, w, h] of [
          [89, 121, 45, 17],
          [92, 138, 40, 6],
          [90, 144, 42, 21],
        ])
          c.rect(x, y, w, h);
        c.clip();
        sprite(c, im, 336, 570, 214, 301, 85, 99, 54, 76);
        c.restore();
      }
    }
  }
  return { impact, draw, select: (i) => (selected = i) };
}

export function activityArt(canvas, s, page, cell) {
  const c = canvas.getContext("2d"),
    im = atlas(page);
  if (!im.complete || !im.naturalWidth) return;
  c.imageSmoothingEnabled = false;
  const garden = page === "Gardens",
    start = garden ? 173 : 377;
  sprite(c, im, 0, start, 887, canvas.height, 0, 0, 887, canvas.height);
  if (garden) {
    let net = irrigated(s);
    const seeds = [
      [464, 295, 119, 132],
      [607, 452, 132, 125],
      [722, 278, 84, 100],
      [600, 1255, 180, 172],
    ];
    s.channels.forEach((mask, i) => {
      const x = 135 + 155 * (i % 4),
        y = 107 + 155 * Math.floor(i / 4);
      sprite(c, im, 451, 284, 142, 142, x, y, 147, 147);
      rect(c, x + 1, y + 1, 145, 145, "#4b2927");
      for (let t = 0; t < 4; t++)
        rect(
          c,
          x + 13 + ((i * 11 + t * 32) % 117),
          y + 10 + ((t * 37 + i * 23) % 123),
          8,
          8,
          "#673631",
        );
      if (mask === -1) {
        let id = s.plants[i === 2 ? 0 : 1],
          src = seeds[id] || seeds[3];
        sprite(c, im, ...src, x + 11, y + 7, 124, 130);
        if (net.has(i)) rect(c, x + 35, y + 135, 80, 6, aqua);
      } else if (mask === 0)
        sprite(c, im, 154, 637, 117, 109, x + 18, y + 20, 111, 105);
      else {
        const color = net.has(i) ? "#23d6ff" : "#bda894";
        rect(c, x + 52, y + 52, 44, 44, color);
        if (mask & 1) rect(c, x + 52, y - 5, 44, 65, color);
        if (mask & 2) rect(c, x + 88, y + 52, 66, 44, color);
        if (mask & 4) rect(c, x + 52, y + 90, 44, 65, color);
        if (mask & 8) rect(c, x - 5, y + 52, 65, 44, color);
        if (net.has(i)) rect(c, x + 58, y + 63, 28, 7, "#c1ffff");
      }
      if (i === cell) {
        c.lineWidth = 9;
        c.strokeStyle = yellow;
        c.strokeRect(x, y, 147, 147);
      }
    });
  } else {
    for (let i = 0; i < 36; i++) {
      const x = 82 + (i % 6) * 121,
        y = 32 + Math.floor(i / 6) * 108;
      if (!s.cleared.includes(i)) {
        sprite(c, im, 206, 412, 118, 102, x, y, 119, 107);
        if (skeleton.includes(i) && (i + s.digs) % 3 === 0)
          path(
            c,
            [
              [x + 47, y],
              [x + 60, y + 29],
              [x + 39, y + 42],
              [x + 48, y + 72],
            ],
            yellow,
            7,
          );
      } else if (!skeleton.includes(i))
        rect(c, x + 3, y + 2, 113, 102, "#693629");
      if (i === cell) {
        c.lineWidth = 8;
        c.strokeStyle = yellow;
        c.strokeRect(x + 2, y + 2, 114, 101);
      }
    }
  }
}
