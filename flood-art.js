import { tile } from "./strata.js";
const ink = "#17112e",
  gold = "#ffd458",
  white = "#fffbd5",
  cyan = "#77fcff",
  jade = "#2de7ad";
const brush = (c) => (x, y, w, h, color) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
function pearl(b, x, y, r) {
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r - j * j));
    b(x - w - 1, y + j, w * 2 + 3, 1, ink);
    b(
      x - w,
      y + j,
      w * 2 + 1,
      1,
      j > r * 0.4 ? "#9376eb" : j > 0 ? "#84e8ff" : white,
    );
  }
  b(x - 1, y - 1, 2, 2, "white");
}
export function temple(c, x, y, rank, t) {
  const b = brush(c),
    glow = rank >= 50 ? "#f8a3ff" : rank >= 20 ? gold : cyan;
  const block = (a, d, w, h) => {
    b(x + a - 1, y + d - 1, w + 2, h + 2, ink);
    b(x + a, y + d, w, h, "#494068");
    b(x + a, y + d, w, 1, "#af9ecf");
    b(x + a, y + d, 1, h, "#897ab1");
  };
  block(-15, -2, 31, 3);
  block(-12, -5, 25, 3);
  block(-8, -8, 17, 3);
  for (const k of [-1, 1]) {
    const u = x + 12 * k;
    if (rank >= 5) {
      b(u - 1, y - 4, 3, 6, "#008be1");
      b(u, y - 4 + (Math.floor(5 * t) % 4), 1, 3, cyan);
    }
    if (rank >= 3) {
      block(10 * k - 1, -15, 3, 9);
      block(10 * k - 2, -16, 5, 2);
      b(x + 10 * k, y - 12, 1, 5, glow);
      if (rank < 10) {
        b(x + 10 * k - 1, y - 19, 3, 2, gold);
        b(x + 10 * k, y - 20 + Math.sin(8 * t), 1, 3, white);
      }
    }
    if (rank >= 10) {
      block(k * 6 - 6, -20, 13, 3);
      for (let j = 0; j < 5; j++)
        b(x + k * (j * 3 + 1) - 2, y - 26 + j, 5, 2, j % 2 ? glow : "#3983c3");
    }
    if (rank >= 20) {
      block(k * 16 - 1, -13, 3, 10);
      pearl(b, x + 16 * k, y - 17 + Math.sin(t * 3 + k), 2);
    }
    if (rank >= 35)
      for (let j = 0; j < 3; j++)
        b(x + k * (j * 4 + 2), y - 29 + Math.sin(t * 3 + j) * 2, 2, 2, glow);
  }
  block(-5, -10, 11, 2);
  b(x - 3, y - 8, 7, 5, "#2b2147");
  b(x - 1, y - 7, 3, 3, rank ? glow : "#76658c");
  if (rank) pearl(b, x, y - 14 + Math.sin(2 * t), 3);
  if (rank >= 15) {
    const a = x + 20;
    b(a, y - 6, 1, 5, ink);
    b(a - 3, y - 8, 7, 4, white);
    b(a - 3, y - 12, 2, 6, white);
    b(a - 4, y - 13, 4, 3, cyan);
    b(a - 3, y - 13, 1, 1, ink);
    b(a - 8, y - 12, 4, 1, gold);
    b(a + 1, y - 7, 5, 2, jade);
  }
  if (rank >= 50)
    for (let i = 0; i < 15; i++)
      b(
        x + 22 * Math.sin(t + i * 2.4),
        y - 16 + 17 * Math.cos(t + i * 2.4),
        1,
        1,
        white,
      );
}
export function landscapeShrine(c, rank, t) {
  const b = brush(c);
  for (const [j, k] of [
    "#191338",
    "#28205a",
    "#3c3274",
    "#725391",
    "#bc759c",
    "#efb5a4",
  ].entries())
    b(0, j * 10, 224, 11, k);
  for (let i = 0; i < 48; i++)
    b(
      (i * 57) % 223,
      (i * 61) % 39,
      1,
      1,
      Math.sin(t * 2 + i) > 0 ? white : "#867fbe",
    );
  for (let i = -8; i <= 8; i++) {
    const w = Math.round(Math.sqrt(64 - i * i));
    b(170 - w, 18 + i, w * 2, 1, i > 4 ? gold : white);
  }
  for (let x = 0; x < 224; x += 2) {
    const h = 24 + 9 * Math.sin(x * 0.095) + 6 * Math.sin(x * 0.21);
    b(x, 58 - h, 2, h + 1, "#433767");
    const y = 28 + 14 * Math.sin(x * 0.042 + 0.3) + 4 * Math.cos(x * 0.13);
    b(x, 58 - y, 2, y + 1, "#222147");
    b(x, 58 - y, 2, 2, "#365581");
  }
  for (const x of [15, 32, 184, 201]) {
    const y = (x % 13) + 11;
    b(x, y, 8, 50, "#1166ad");
    b(x + 1, y, 4, 50, "#43b9e0");
    for (let i = 0; i < 11; i++)
      b(x + ((i * 5) % 7), y + ((i * 13 + t * 21) % 39), 1, 4, cyan);
  }
  b(0, 56, 224, 24, "#175387");
  b(0, 56, 224, 1, cyan);
  for (let i = 0; i < 130; i++)
    b(
      (i * 47 + 4 * Math.sin(i + t)) % 224,
      57 + ((i * 7) % 23),
      2 + (i % 6),
      1,
      i % 6 ? "#258cba" : cyan,
    );
  for (const x of [0, 39, 57, 158, 190, 218]) {
    for (let j = 0; j < 7; j++)
      b(x - j * 2, 28 + j * 4 + (x % 9), j * 4 + 2, 6, j % 2 ? ink : "#192c49");
  }
  b(60, 61, 104, 7, ink);
  b(69, 58, 86, 6, "#494572");
  b(62, 59, 98, 2, "#508696");
  for (let i = 0; i < 19; i++) b(62 + i * 5, 66 + (i % 5), 5, 1, "#163467");
  c.save();
  c.translate(112, 59);
  c.scale(2, 2);
  temple(c, 0, 0, rank, t);
  c.restore();
  for (let i = 0; i < 32; i++)
    b(
      37 + ((i * 37) % 149),
      62 - ((i * 21 + t * 7) % 49),
      1,
      1,
      i % 2 ? gold : cyan,
    );
}
export function floodScene(c, rank, t, old) {
  const b = brush(c);
  b(0, 0, 224, 190, ink);
  if (t < 5.7) {
    const shake = t > 1.3 && t < 3.4 ? Math.sin(t * 43) * 2 : 0;
    for (let i = 0; i < 48; i++)
      tile(
        c,
        old.region,
        old.tiles[i],
        Math.round(32 + (i % 8) * 20 + shake),
        39 + Math.floor(i / 8) * 20,
        i,
        old.layer,
      );
    for (const x of [44, 88, 132, 176]) {
      const y = Math.round(45 - Math.min(1, t / 1.6) * 74);
      b(x, 0, 4, y, "#697ba1");
      b(x - 6, y, 16, 13, ink);
      b(x - 5, y + 1, 14, 10, gold);
      for (let k = 0; k < 5; k++)
        b(
          x - 3 + k,
          y + 13 + k * 2,
          11 - 2 * k,
          2,
          k % 2 ? "#aaa7c8" : "#62638b",
        );
    }
  } else {
    c.save();
    c.translate(0, 34);
    landscapeShrine(c, rank, t);
    c.restore();
  }
  const level =
    t < 5.7
      ? Math.max(-12, 184 - 72 * Math.max(0, t - 1.3))
      : Math.min(114, -12 + (t - 5.7) * 112);
  for (let x = 0; x < 224; x += 2) {
    const y = level + 3 * Math.sin(x / 12 + t * 6) + Math.sin(x / 3 + t * 9);
    b(x, y, 2, 210, "#105399df");
    b(x, y, 2, 8, "#36a8d2");
    b(x, y, 2, 2, cyan);
  }
  for (let i = 0; i < 70; i++) {
    const y = 190 - ((i * 31 + t * 29) % 202);
    if (y > level) b((i * 37) % 221, y, 2, 2, "#74f0ff");
  }
  if (t > 3.4 && t < 5.7)
    for (let i = 0; i < 13; i++)
      pearl(
        b,
        23 + ((i * 43) % 178) + Math.sin(t * 5 + i) * 8,
        190 + i * 6 - (t - 3.4) * 125,
        3 + (i % 3),
      );
}
