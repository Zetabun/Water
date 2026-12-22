import { temple } from "./flood-art.js";
import * as S from "./sanctuary.js?v=0.10.0";
import * as W from "./world.js";

// Each sprite is drawn in the same low-resolution grid as the valley.
const fauna = [
  [
    "   ##    ",
    "  #RR#   ",
    "  #R#W## ",
    "###RWW#  ",
    " #BRWW#  ",
    "  ####   ",
    "   # #   ",
  ],
  ["#     #", "#Y# #Y#", "YRY#YRY", " YY#YY ", " YR#RY ", "  # #  "],
  ["   R    ", "  RRR## R", " RWRRRRRR", "  RRR## R", "   R    "],
  [
    " #  #         ",
    " RR RR      WW",
    " RRRRR     RRW",
    " R#R#R  RRRRR ",
    " WWRWWRRRRRR  ",
    "  W#WRRRRR    ",
    "   B B  B     ",
  ],
  [
    " #  #    #",
    " AAAA    #",
    " AYAYA  AA",
    " AAAAAAAA ",
    "  AWWAA#  ",
    "  AAAAA#  ",
    "  #  #    ",
  ],
  [" ##  ## ", "#WG##GW#", "#G#GG#G#", " GGGGGG ", " #WWWW# ", "GG#  #GG"],
  [
    "    WWW#YY",
    "    W     ",
    "    W     ",
    "W WWW     ",
    " WWWW     ",
    "  GG      ",
    "  Y Y     ",
    "  Y Y     ",
  ],
  [
    " #  #     ",
    " BBBB     ",
    " B#B#     ",
    " WBBWBBB B",
    "  BBBBBBB ",
    "   WW    ",
  ],
  [
    "    P    ",
    "PP  #  PP",
    "PWPW#WPWP",
    " PPP#PPP ",
    " WWP#PWW ",
    "  W   W  ",
  ],
  ["      ##", " BBB G  ", "BYBYBG  ", " BYBBGGG", "GGGGGGGG"],
  [" #   # ", " BBBBB ", "BYYBYYB", "B#YBY#B", " BBYBB ", " BWWWB ", "  BBB  "],
  ["#     #", "GG   GG", " GGGGG ", "  BWB  ", "   B   ", "  # #  "],
];
const colors = {
  "#": "#17132b",
  R: "#ff843e",
  A: "#796aa4",
  G: "#78c647",
  B: "#9c5037",
  W: "#fff1ca",
  Y: "#ffdc4f",
  P: "#d69aff",
};
export function portrait(i) {
  let p = "";
  fauna[i].forEach((row, y) =>
    Array.from(row).forEach((a, x) => {
      if (colors[a])
        p +=
          '<rect x="' +
          x +
          '" y="' +
          y +
          '" width="1" height="1" fill="' +
          colors[a] +
          '"/>';
    }),
  );
  return (
    '<svg class="petIcon" viewBox="-1 -2 ' +
    (Math.max(...fauna[i].map((row) => row.length)) + 2) +
    ' 11" shape-rendering="crispEdges" aria-hidden="true">' +
    p +
    "</svg>"
  );
}
const lots = [
  [63, 84],
  [51, 124],
  [143, 143],
  [191, 123],
  [99, 67],
  [173, 139],
];
const anchors = [
  [82, 74],
  [53, 109],
  [128, 135],
  [188, 100],
  [153, 96],
  [186, 145],
  [97, 107],
  [56, 147],
  [150, 119],
  [62, 133],
  [33, 44],
  [112, 24],
];
const round = Math.round;
const mix = (a, b, t) =>
  "rgb(" +
  [16, 8, 0]
    .map((k) => round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t))
    .join(",") +
  ")";
export function landscape(canvas) {
  const c = canvas.getContext("2d", { alpha: false });
  const ink = "#211936",
    shadow = "#325b58",
    cream = "#ffe2a2",
    bark = "#743942";
  function box(x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function oval(x, y, rx, ry, col) {
    for (let i = -ry; i <= ry; i++) {
      let a = round(rx * Math.sqrt(1 - (i / (ry + 0.35)) ** 2));
      box(x - a, y + i, 2 * a + 1, 1, col);
    }
  }
  function line(x, y, a, b, col, size = 1) {
    let steps = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(x - a), Math.abs(y - b))),
    );
    for (let k = 0; k <= steps; k++)
      box(
        x + ((a - x) * k) / steps,
        y + ((b - y) * k) / steps,
        size,
        size,
        col,
      );
  }
  function tree(x, y, k = 1, fruit = false) {
    const r = round(k * 10);
    oval(x, y, r, 2, "#458247");
    box(x - 3, y - 13, 7, 14, ink);
    box(x - 1, y - 13, 3, 13, bark);
    const h = y - r - 6;
    oval(x, h, r + 1, r + 1, ink);
    oval(x, h, r - 1, r - 1, "#176746");
    oval(x, h - 2, r - 1, r - 3, "#4dab42");
    oval(x - 2, h - 4, r - 4, r - 5, "#99dd44");
    box(x - 3, h - r + 1, 5, 2, "#bff56a");
    if (fruit)
      for (let [dx, dy] of [
        [-4, -3],
        [3, 3],
        [5, -4],
      ]) {
        box(x + dx, h + dy, 3, 3, "#e1462a");
        box(x + dx, h + dy, 2, 1, "#ffd360");
      }
  }
  function dryTree(x, y) {
    box(x - 2, y - 17, 5, 18, bark);
    for (let side of [-1, 1]) {
      line(x, y - 7, x + 8 * side, y - 13, bark, 3);
      box(x + 8 * side, y - 17, 2, 5, bark);
      line(x, y - 16, x + 4 * side, y - 21, bark, 2);
    }
  }
  function cabin(x, y, roof, t, lights) {
    oval(x, y, 16, 2, "#427644");
    box(x - 13, y - 19, 27, 20, ink);
    box(x - 11, y - 17, 23, 16, cream);
    box(x - 11, y - 15, 23, 3, "#e7aa72");
    box(x - 8, y - 30, 5, 11, ink);
    box(x - 7, y - 29, 3, 10, "#828292");
    for (let v = 0; v < 12; v++) {
      const w = 5 + v;
      box(x - w, y - 27 + v, w * 2 + 1, 2, ink);
      if (v > 1 && v < 11)
        box(
          x - w + 2,
          y - 27 + v,
          2 * w - 3,
          1,
          v === 2 ? "#ffb572" : v > 8 ? "#ac4544" : roof,
        );
    }
    box(x + 2, y - 10, 7, 10, ink);
    box(x + 3, y - 9, 5, 8, bark);
    box(x + 6, y - 5, 1, 1, cream);
    box(x - 9, y - 11, 8, 8, ink);
    box(x - 8, y - 10, 6, 6, "#538cbe");
    box(x - 6, y - 10, 1, 6, ink);
    box(x - 8, y - 8, 6, 1, ink);
    lights.push([x - 5, y - 7]);
    for (let i = 0; i < 3; i++) {
      const z = (t * 6 + i * 5) % 15;
      box(x - 7 + z / 3 + Math.sin(z), y - 32 - z, 3, 3, "#f4edda90");
    }
  }
  function wheel(x, y, t) {
    oval(x, y, 11, 11, ink);
    oval(x, y, 9, 9, "#d3823f");
    oval(x, y, 7, 7, "#392638");
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - t;
      line(x, y, x + 8 * Math.cos(a), y + 8 * Math.sin(a), "#e99949", 2);
    }
    box(x - 2, y - 2, 5, 5, bark);
    box(x - 1, y - 1, 3, 3, cream);
  }
  function flower(x, y, col) {
    box(x, y, 1, 4, "#208649");
    box(x - 2, y + 2, 3, 1, "#208649");
    box(x - 1, y - 1, 3, 3, col);
    box(x - 2, y, 5, 1, col);
    box(x, y, 1, 1, "#fff685");
  }
  function flag(x, y, t, col) {
    box(x, y - 14, 1, 15, ink);
    box(x + 1, y - 14, 6, 4, col);
    box(x + 7, y - 13 + Math.sin(t * 2), 3, 3, col);
  }
  const targets = [];
  function draw(s, n, has) {
    const { t: time, sky, night } = W.season(s);
    const t = s.motion ? s.world.time : 0;
    const lights = [];
    const dark = Math.max(0, Math.min(1, (time - 295) / 75, (707 - time) / 77));
    const sunset = Math.max(
      0,
      1 - Math.min(Math.abs(time - 312), Math.abs(time - 683)) / 69,
    );
    const dry = n === 0;
    const clouded = sky === 1 || sky === 3;
    const upper = clouded ? 0x6997b9 : 0x4bb6ff;
    const lower = clouded ? 0xd1dfdc : 0xb4f0ff;
    for (let y = 0; y < 53; y += 4) {
      const k = y / 53;
      const blue = mix(upper, lower, k);
      box(0, y, 224, 4, blue);
      if (sunset)
        box(0, y, 224, 4, "rgba(255,139,87," + sunset * (0.55 + k * 0.4) + ")");
      if (dark) box(0, y, 224, 4, "rgba(22,20,75," + dark * 0.96 + ")");
    }
    if (dark > 0.6)
      for (let i = 0; i < 50; i++)
        box(
          (i * 37) % 223,
          (i * i * 17) % 40,
          i % 4 ? 1 : 2,
          1,
          Math.sin(i + t * 2) > 0.2 ? "#ffefbb" : "#beaefc",
        );
    const sunX = night
      ? 30 + (time - 360) * 0.6
      : 26 + ((time + 90) % 720) * 0.39;
    const sunY = night
      ? 28 - 15 * Math.sin(((time - 360) / 270) * Math.PI)
      : 32 - 19 * Math.sin((((time + 90) % 720) / 450) * Math.PI);
    oval(sunX, sunY, 8, 8, night ? "#dfe9ec" : "#ffe358");
    oval(sunX, sunY, 6, 6, night ? "#fffdea" : "#fff6b0");
    if (night) oval(sunX + 3, sunY - 2, 6, 6, "#212051");
    for (let j = 0; j < (clouded ? 10 : 4); j++) {
      const x = ((j * 73 + 14 + t * (sky === 2 ? 6 : 1.4)) % 280) - 30,
        y = 8 + ((j * 11) % 26);
      const color = night ? "#494581" : clouded ? "#9ab7d0" : "#fff4d9";
      box(x - 14, y, 31, 4, color);
      box(x - 8, y - 3, 20, 4, color);
      box(x - 4, y - 5, 8, 2, color);
      box(x - 10, y + 4, 29, 2, night ? "#403565" : "#a5d9e9");
    }
    for (let x = 0; x < 224; x++) {
      const y = round(
        24 + Math.abs(((x + 20) % 67) - 33) * 0.81 + 3 * Math.sin(x / 9),
      );
      box(x, y, 1, 66 - y, "#5887a9");
      if (y < 35)
        box(x, y, 1, Math.max(1, (36 - y) * 0.6 + Math.sin(x) * 2), "#d3e4eb");
      const h = round(44 + 6 * Math.sin(x * 0.08) + 4 * Math.sin(x * 0.16));
      box(x, h, 1, 65 - h, dry ? "#91614b" : "#316b69");
    }
    box(0, 58, 224, 108, dry ? "#d89558" : n < 2 ? "#d7ae61" : "#84cf50");
    for (let i = 0; i < 34; i++) {
      const x = i * 7,
        y = 62 + ((i * 11) % 5);
      box(x, y - 8, 7, 12, dry ? "#965c45" : "#35744c");
      box(x + 2, y - 12, 4, 9, dry ? "#aa704d" : "#4e9842");
    }
    if (n === 1) oval(74, 103, 71, 33, "#85c853");
    for (let i = 0; i < 130; i++) {
      const x = (i * 97) % 225,
        y = 68 + ((i * 19) % 98);
      if (dry || (n === 1 && x > 138)) {
        line(x, y, x + 4, y - 2, "#b17446");
        line(x + 3, y - 2, x + 5, y - 6, "#b17446");
      } else {
        box(x, y, 3, 1, "#67b64d");
        box(x + 1, y - 2, 1, 2, "#53a44c");
      }
    }
    for (let [x, y, rx, ry] of [
      [5, 69, 35, 23],
      [28, 75, 24, 17],
      [55, 68, 13, 12],
      [12, 84, 22, 13],
    ]) {
      oval(x, y, rx, ry, ink);
      oval(x, y - 2, rx - 1, ry - 2, "#424862");
      oval(x - 3, y - 5, rx - 5, ry - 6, "#73819a");
      box(x - 3, y - ry + 2, 9, 2, "#929fb4");
    }
    box(14, 55, 16, 13, ink);
    box(16, 57, 12, 9, "#ee8830");
    for (let i = 0; i < 3; i++) box(18 + 3 * i, 59, 2, 5, ink);
    if (!dry) {
      for (let y = 63; y < 120; y++) {
        const x = 37 + Math.floor(Math.max(0, y - 80) * 0.46);
        box(x - 6, y, 14, 1, "#2b4966");
        box(x - 4, y, 10, 1, "#1689d5");
        if ((y - (Math.floor(t * 16) % 12)) % 12 < 4)
          box(x - 2, y, 4, 1, "#87fdff");
      }
      box(30, 61, 12, 5, "#34d5ff");
    }
    if (n >= 6) {
      for (let y = 46; y < 130; y++) {
        const x = 175 + Math.sin(y * 0.08) * 13;
        box(x, y, 12, 1, "#38bce4");
        box(x + 2, y, 8, 1, "#1b89cc");
        if ((y - (Math.floor(t * 12) % 9)) % 9 < 2)
          box(x + 4, y, 4, 1, "#96f6ff");
      }
    }
    const width = [69, 52, 66, 81, 82, 84, 89, 104, 110][n];
    for (let y = -29; y <= 29; y++) {
      const span = round(
        width * Math.sqrt(1 - (y * y) / 872) + Math.sin(y * 0.34) * 4,
      );
      const x = 105 - span,
        Y = 126 + y;
      box(x - 3, Y, span * 2 + 7, 1, dry ? "#aa6042" : "#c5e578");
      box(x, Y, span * 2, 1, dry ? "#b97248" : "#50e0cf");
      box(
        x + 3,
        Y,
        span * 2 - 6,
        1,
        dry ? "#bf7c4a" : y < -16 ? "#0f6fba" : y < 12 ? "#0987cf" : "#059ed2",
      );
    }
    if (dry) {
      for (let i = 0; i < 25; i++) {
        let x = 57 + ((i * 83) % 95),
          y = 108 + ((i * 31) % 37);
        line(x, y, x - 6, y + 3, bark);
        line(x - 6, y + 3, x - 9, y + 2, bark);
      }
    } else {
      for (let i = 0; i < 30; i++) {
        const x = 105 + Math.sin(i * 4 + t * 0.16) * width * 0.75,
          y = 107 + ((i * 17) % 39);
        box(x, y, 3 + (i % 6), 1, i % 2 ? "#68e1f4" : "#1bade4");
      }
      for (let i = 0; i < 8; i++) {
        const k = (t * 2 + i * 0.25) % 1;
        box(53 + i, 107 - 5 * Math.sin(k * 3.14), 2, 2, "#cdfffb");
      }
    }

    if (n >= 4)
      for (let i = 0; i < 18; i++) {
        const x = 44 + i * 7,
          y = 94 - 7 * Math.sin(i * 0.28);
        box(x, y, 6, 4, "#796552");
        box(x, y - 1, 5, 3, "#ebcc91");
      }
    if (n >= 1) {
      cabin(35, 100, "#f36146", t, lights);
      wheel(50, 96, t * (1.4 + s.san.paid[2] * 0.7));
      for (let i = 0; i < 4; i++) box(70 + i * 5, 111, 4, 12, "#844032");
      box(69, 109, 22, 3, "#ffd28b");
      box(73, 106, 2, 20, bark);
      box(85, 106, 2, 20, bark);
      flag(86, 109, t, "#ffbe38");
    }
    for (let [x, y, k] of [
      [5, 107, 1.1],
      [13, 139, 0.9],
      [205, 95, 1.1],
      [220, 109, 0.85],
      [75, 78, 0.85],
      [125, 88, 0.87],
      [158, 83, 0.83],
      [213, 148, 1],
    ]) {
      if (dry || (n < 4 && x > 110)) dryTree(x, y);
      else tree(x, y, k, n >= 4 && has(3, 0));
    }
    if (n >= 2) {
      for (let i = 0; i < 30; i++) {
        let x = 22 + ((i * 37) % 180),
          y = i % 2 ? 157 + (i % 7) : 78 + (i % 14);
        flower(x, y, ["#ffe64e", "#ff86a4", "#fff7df"][i % 3]);
      }
      if (has(1, 0) || n >= 6)
        for (let x of [34, 39, 43, 178, 183, 185]) {
          box(x, 135, 1, 10, "#196847");
          box(x - 1, 133 - (x % 5), 3, 5, "#a9592d");
        }
      if (has(1, 1)) for (let x of [92, 101, 110]) tree(x, 75, 0.84);
    }
    if (n >= 3) {
      for (let [x, y] of [
        [79, 143],
        [144, 120],
        [170, 138],
        [131, 146],
      ]) {
        oval(x, y, 6, 2, "#125a51");
        oval(x, y - 1, 5, 2, "#69c84a");
        flower(x + 1, y - 4, "#ff92c2");
      }
      if (has(2, 0))
        for (let j = 0; j < 4; j++) {
          const a = 91 + Math.sin(t + j * 2) * 16,
            b = 135 + 4 * j;
          box(a, b, 5, 2, "#fdb642");
          box(a - 2, b - 1, 2, 4, "#ff792d");
        }
      if (has(2, 1))
        for (let j = 0; j < 7; j++) {
          box(112, 96 + j * 3, 12, 3, ink);
          box(113, 96 + j * 3, 10, 2, "#df8942");
        }
    }
    if (n >= 4)
      for (let i = 0; i < 3; i++)
        tree(180 + 14 * i, 73 + (i % 2) * 7, 0.93, has(3, 0));
    if (n >= 4 && has(3, 1))
      for (let i = 0; i < 3; i++) {
        box(50, 74 + i * 4, 14, 4, bark);
        box(50, 74 + i * 4, 3, 3, "#da994e");
      }
    if (n >= 5) {
      cabin(151, 82, "#479bd1", t, lights);
      cabin(119, 87, "#ff8250", t, lights);
      if (has(4, 0)) cabin(185, 90, "#9c6680", t, lights);
      if (has(4, 1)) flag(145, 57, t, "#e44e67");
    }
    if (n >= 6) {
      for (let i = 0; i < 9; i++) {
        const x = 165 + i * 4,
          y = 107 + (i % 3) * 2;
        box(x, y - 7, 2, 9, "#2c9254");
        if (i % 2) box(x, y - 11, 2, 6, "#ba532c");
      }
      if (has(5, 0)) wheel(169, 91, t);
      if (has(5, 1))
        for (let i = 0; i < 6; i++)
          flower(185 + i * 4, 152 + (i % 2) * 3, "#ca83ff");
    }
    if (n >= 7) {
      for (let i = 0; i < (has(6, 0) ? 2 : 1); i++) {
        let x = 59 + i * 95 + Math.sin(t * 0.5) * 10,
          y = 136 + Math.sin(t) * 1.5 - i * 10;
        box(x - 9, y, 20, 3, bark);
        box(x - 6, y + 3, 13, 2, ink);
        box(x, y - 16, 1, 16, ink);
        for (let a = 0; a < 12; a++)
          box(
            x + 1,
            y - 14 + a,
            1 + Math.floor(a * 0.7),
            1,
            i ? "#ffca5d" : "#fff2d7",
          );
        box(x - 11, y + 6, 24, 1, "#9ce9ff");
      }
      if (has(6, 1)) wheel(208, 120, t * 1.7);
    }
    if (n >= 8) {
      const x = 204,
        y = 82;
      box(x - 6, y - 38, 13, 39, ink);
      box(x - 4, y - 36, 9, 36, "#fff4cd");
      for (let k = 0; k < 3; k++) box(x - 4, y - 9 - k * 10, 9, 4, "#e75543");
      box(x - 8, y - 43, 17, 12, ink);
      box(x - 6, y - 41, 13, 8, "#ffdd64");
      for (let i = 0; i < 7; i++)
        box(x - i - 2, y - 50 + i, 5 + i * 2, 1, "#c9484d");
      lights.push([x, y - 37]);
      if (has(7, 0)) flag(194, 84, t, "#ff6960");
      if (has(7, 1)) {
        box(193, 42, 3, 10, ink);
        box(189, 40, 8, 3, cream);
      }
    }
    for (let x of [5, 24, 202, 221]) if (n >= 2) tree(x, 165, 1.1);
    const v = s.san;
    targets.length = 0;
    if (s.floods) {
      temple(c, 135, 54, s.floods, t);
      targets.push({ x: 135, y: 43, i: 31 });
    }
    v.homes.forEach((lv, i) => {
      if (!lv) return;
      const [x, y] = lots[i];
      targets.push({ x, y: y - 6, i: 20 + i });
      oval(x, y, 12, 3, "#14253777");
      if (i === 0) {
        box(x - 2, y - 19, 4, 20, ink);
        box(x - 1, y - 14, 2, 14, "#935334");
        box(x - 7, y - 21, 15, 14, ink);
        box(x - 6, y - 20, 13, 12, "#ffbd58");
        for (let j = 0; j < 7; j++)
          box(x - j - 2, y - 27 + j, 5 + 2 * j, 2, j === 6 ? ink : "#e4484c");
        oval(x, y - 15, 3, 3, ink);
        box(x - 3, y - 11, 7, 2, bark);
      } else if (i === 1) {
        box(x - 12, y - 7, 24, 8, ink);
        box(x - 11, y - 5, 22, 5, bark);
        for (let j = 0; j < 5 + lv; j++)
          flower(
            x - 10 + ((j * 5) % 21),
            y - 6 - (j % 3) * 3,
            ["#ffafdf", "#fffeba", "#fa668d"][j % 3],
          );
      } else if (i === 2) {
        oval(x, y - 2, 16, 7, "#40ebe2");
        oval(x, y - 2, 14, 6, "#234c8b");
        for (let j = 0; j <= lv; j++) {
          const a = x - 10 + j * 4,
            h = y - 2 - (j % 2) * 3;
          oval(a, h, 4, 2, "#83da5c");
          flower(a, h - 1, "#ffacec");
        }
      } else if (i === 3) {
        oval(x, y - 2, 14, 11, ink);
        oval(x, y - 3, 12, 10, "#a46c49");
        oval(x, y - 1, 7, 7, ink);
        box(x - 10, y - 13, 20, 3, "#6bc55a");
        box(x - 6, y - 15, 13, 3, "#b3f358");
      } else if (i === 4) {
        box(x - 2, y - 18, 5, 19, bark);
        for (let j = 0; j < 4; j++)
          oval(
            x + (j % 2 ? 4 : -4),
            y - 12 - j * 4,
            9,
            6,
            j < 2 ? "#65369e" : "#c96cfc",
          );
        flower(x, y - 19, cream);
      } else {
        for (let j = -1; j <= 1; j++) {
          const h = j ? 9 : 17;
          box(x + j * 6 - 3, y - h, 7, h, ink);
          box(x + j * 6 - 2, y - h, 5, h - 1, "#2ec9ed");
          box(x + j * 6 - 2, y - h, 2, h - 2, "#a6ffff");
        }
      }
      if (lv >= 2) {
        box(x + 8, y - 8, 2, 8, bark);
        box(x + 8, y - 9, 5, 4, "#ffcc57");
        lights.push([x + 9, y - 7]);
      }
      if (lv >= 3) flower(x - 8, y - 4, "#ffe67e");
      if (lv >= 4) flag(x - 8, y - 13, t, "#ff72ac");
      if (lv === 5) {
        box(x - 2, y - 5, 5, 2, "#ffec54");
        box(x, y - 7, 1, 6, "#fffca3");
      }
    });
    if (sunset) box(0, 0, 224, 166, "rgba(255,100,35," + 0.26 * sunset + ")");
    if (dark) box(0, 0, 224, 166, "rgba(17,18,72," + 0.64 * dark + ")");
    if (sky === 1) box(0, 0, 224, 166, "#2936653d");
    if (sky === 3)
      for (let i = 0; i < 10; i++)
        oval(((i * 57 + t * 6) % 370) - 65, 48 + i * 9, 84, 8, "#c7edea42");
    if (sky === 1 || sky === 2) {
      for (let i = 0; i < (sky === 1 ? 57 : 12); i++) {
        const rain = sky === 1;
        let x = (i * 71 + ((t * (rain ? -20 : 26)) % 224) + 224) % 224,
          y = (i * 31 + t * (rain ? 84 : 10)) % 166;
        if (rain) {
          line(x, y, x - 1, y + 4, "#b9ebffa8");
          if (y > 105 && y < 145 && x > 64 && x < 163)
            box(x, y + 2, 4, 1, "#bbf7ff");
        } else
          box(x, y + Math.sin(x * 0.15) * 4, 3, 1, n ? "#fff690" : "#e6bb86");
      }
    }
    if (dark > 0.28) {
      for (const [x, y] of lights) {
        oval(x, y, 8, 8, "#ffbb462a");
        oval(x, y, 5, 5, "#ffb34439");
        box(x - 3, y - 3, 6, 6, "#ffe985");
        box(x - 1, y - 3, 1, 6, bark);
        box(x - 3, y - 1, 6, 1, bark);
      }
      if (n)
        for (let i = 0; i < 13; i++) {
          const x = 20 + i * 15 + Math.sin(t + i) * 4,
            y = 97 + Math.sin(t * 0.6 + i * 25) * 26;
          if (Math.sin(i + t * 2) > 0.1) {
            box(x - 1, y - 1, 4, 4, "#e7ff745a");
            box(x, y, 2, 2, "#ffffae");
          }
        }
    }
    if (n >= 2) {
      // Red striped awning on the western bank.
      oval(17, 132, 16, 3, "#20163277");
      for (const x of [9, 25]) {
        oval(x, 130, 4, 4, ink);
        oval(x, 130, 2, 2, "#ed9941");
        box(x, 130, 1, 1, cream);
      }
      box(3, 110, 29, 18, ink);
      box(5, 111, 25, 15, "#88452e");
      box(6, 113, 23, 10, "#321931");
      box(4, 123, 27, 2, "#ffd470");
      for (let j = 0; j < 7; j++) {
        const col = j % 2 ? "#f45657" : "#ffecab";
        box(3 + j * 4, 106, 4, 9, col);
        box(2 + j * 4, 112, 4, 4, col);
      }
      box(5, 105, 24, 2, ink);
      box(8, 103, 18, 2, "#e35653");
      for (const [x, col] of [
        [7, "#5df5e6"],
        [13, "#ffbb34"],
        [20, "#db92ff"],
      ]) {
        box(x, 119, 4, 4, col);
        box(x + 1, 118, 2, 1, cream);
        box(x + 1, 120, 1, 1, "white");
      }
    }
    if (v.find >= 0) {
      const [, , , x, y] = S.finds[v.find];
      targets.push({ x, y, i: 30 });
      const r = 5 + Math.round(1.5 * Math.sin(t * 5));
      oval(x, y, 8, 8, "#fff84b35");
      box(x - 2, y - 4, 6, 10, ink);
      box(x - 4, y - 2, 10, 6, ink);
      box(x - r, y - 1, r * 2 + 1, 3, "#ffcb30");
      box(x - 1, y - r, 3, r * 2 + 1, "#ffcb30");
      box(x - 1, y - 2, 3, 5, "#fff");
      box(x - 2, y - 1, 5, 3, "#fff");
    }
    W.species.forEach((_, i) => {
      if (!W.present(s, n, i)) return;
      let [x, y] = anchors[i],
        pattern = fauna[i];
      const a = t * 0.7 + i * 19;
      if ([0, 1, 2, 7, 8, 11].includes(i)) {
        x += Math.sin(a) * (i === 2 ? 23 : 10);
        y += Math.cos(a * 1.5) * (i === 2 ? 3 : 5);
      } else y += Math.sin(a) * 1.1;
      if (i === 2) {
        const jump = Math.max(0, Math.sin(t * 1.7) - 0.65) * 30;
        if (jump) {
          box(x - 6, y + 3, 12, 1, cream);
          box(x - 8, y, 2, 2, "#8dfaff");
          y -= jump;
        }
      }
      if (i === 5) y -= 8 * Math.max(0, Math.sin(t * 3));
      if (i === 3 || i === 4) {
        if (night || sky === 1) {
          box(x + 4, y - 7, 4, 1, cream);
          box(x + 5, y - 9, 2, 2, cream);
          y += 2;
        } else x += Math.sin(a * 0.6) * 9;
      }
      if (i === 0 && sky === 1 && v.homes[0]) {
        x = 62;
        y = 77;
      }
      const k = v.friend[i] === 180 ? 1.85 : 1.6;
      if (v.friend[i] === 180) oval(x, y + 6, 10, 2, "#ffda56");
      const flip = Math.cos(a) > 0 && [2, 7].includes(i);
      if (![0, 1, 8, 11].includes(i)) oval(x, y + 6, 8, 2, "#15234b61");
      pattern.forEach((r, v) =>
        [...r].forEach((letter, u) => {
          if (letter === " ") return;
          const b = (u - 4) * (flip ? -1 : 1);
          const flap =
            [1, 8, 11].includes(i) && Math.abs(b) > 1 ? Math.sin(t * 8) * 2 : 0;
          box(x + b * k, y + (v - 3) * k + flap, k, k, colors[letter]);
        }),
      );
      if (!(s.world.seen & (1 << i))) {
        box(x - 3, y - 16, 7, 8, ink);
        box(x - 2, y - 15, 5, 6, "#ffdf54");
        box(x, y - 14, 1, 2, ink);
        box(x, y - 11, 1, 1, ink);
      } else if (v.gifts[i]) {
        box(x - 5, y - 17, 11, 10, ink);
        box(x - 4, y - 16, 9, 8, "#ff4764");
        box(x, y - 16, 2, 8, cream);
        box(x - 5, y - 14, 11, 2, cream);
      } else if (!v.wait[i]) {
        box(x - 3, y - 13, 7, 3, ink);
        box(x - 2, y - 14, 2, 3, "#ff5c8e");
        box(x + 1, y - 14, 2, 3, "#ff5c8e");
        box(x - 2, y - 12, 5, 2, "#ff5c8e");
        box(x - 1, y - 10, 3, 1, "#ff5c8e");
      } else if (S.team(s, i)) box(x - 3, y - 10, 7, 2, "#66ffed");
      targets.push({ x, y, i });
    });
  }
  function hit(x, y) {
    const d = (o) => Math.hypot(o.x - x, o.y - 3 - y);
    return targets.filter((o) => d(o) < 15).sort((a, b) => d(a) - d(b))[0]?.i;
  }
  return { draw, hit };
}
