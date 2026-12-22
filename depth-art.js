import { colors, grades, cells } from "./depths.js?v=0.10.0";
const ink = "#15102c",
  gold = "#ffe379",
  cyan = "#69f1fe",
  white = "#fffbe4";
const brush = (c) => (x, y, w, h, k) => {
  c.fillStyle = k;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const shapes = [
  ["..x..", ".xxx.", "xxxxx", ".xxx.", ".xxx."],
  ["..x..", ".xxx.", "xxxxx", ".xxx.", "..x.."],
  ["x.x.x", "xxxxx", ".xxx.", "xxxxx", "..x.."],
  ["..x..", "x.x.x", "xxxxx", ".xxx.", "xxxxx"],
  ["..x..", "x.x.x", ".xxx.", "xxxxx", ".x.x."],
];
export function gemArt(k, b) {
  const col = colors[grades[k]];
  let nodes = "";
  shapes[k - 5].forEach((r, y) =>
    [...r].forEach((a, x) => {
      if (a === "x")
        nodes +=
          '<rect x="' +
          x +
          '" y="' +
          y +
          '" width="1" height="1" fill="' +
          (x === 1 && y < 3
            ? white
            : x === 3 || y === 4
              ? "hsl(" + b * 28 + " 70% 48%)"
              : col) +
          '"/>';
    }),
  );
  return (
    '<svg viewBox="-1 -1 7 7" shape-rendering="crispEdges">' + nodes + "</svg>"
  );
}
export function crystal(c, k, b, x, y, t) {
  const p = brush(c),
    color = colors[grades[k]];
  p(x + 3, y + 3, 14, 14, ink);
  shapes[k - 5].forEach((r, j) =>
    [...r].forEach((a, i) => {
      if (a === "x")
        p(
          x + 5 + i * 2,
          y + 5 + j * 2,
          2,
          2,
          i === 1 && j < 3
            ? white
            : i === 3 || j === 4
              ? "hsl(" + b * 28 + " 70% 48%)"
              : color,
        );
    }),
  );
  if (k >= 7) {
    p(x + 1, y + 1, 18, 1, color);
    p(x + 1, y + 18, 18, 1, color);
    const v = Math.round(4 + Math.sin(t * 5) * 2);
    p(x + 14, y + v - 2, 1, 5, white);
    p(x + 12, y + v, 5, 1, white);
  }
}
export function encounter(c, s, t) {
  const d = s.deep,
    k = d.target;
  if (d.zone !== s.region || k < 0) return;
  const p = brush(c),
    x = 100,
    y = 95 + Math.sin(t * 3) * 2,
    col =
      ["#bf90ff", gold, "#ff83be", cyan, "#8be7b3", "#ff9e42", "#dfbaff"][k] ||
      "hsl(" + k * 47 + " 78% 67%)";
  p(67, 74, 67, 45, ink);
  p(69, 76, 63, 41, "#392747");
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const w = 23 - Math.abs(2 - j) * 4;
      p(x + (side < 0 ? -w : 0), y - 14 + 6 * j, w, 6, col);
      p(x + side * (w - 3), y - 14 + 6 * j, 3, 6, "#301b5777");
    }
    if (k >= 7) {
      for (let j = 0; j < 4; j++)
        p(x + side * (12 + j * 3), y - 11 - j * ((k % 3) + 1), 4, 7, gold);
      p(x + side * 10 - 5, y - 4, 11, 7, ink);
      p(x + side * 9 - 2, y - 3, 4, 4, white);
      p(x + side * 23 - 4, y + 4 + Math.cos(t * 4) * 3, 9, 10, col);
    }
  }
  if (k < 7) {
    p(x - 11, y - 11, 23, 23, ink);
    if (k === 1) {
      p(x - 16, y - 9, 33, 18, "#673d36");
      p(x - 16, y - 4, 33, 4, gold);
      p(x - 4, y - 6, 9, 10, ink);
      p(x - 1, y - 4, 3, 5, gold);
    } else if (k === 3) {
      for (let j = 0; j < 13; j++)
        p(
          x - 13 + j * 2,
          y + Math.sin(t * 4 + j) * 2 - 4,
          2,
          15,
          j % 3 ? "#1386cc" : cyan,
        );
    } else if (k === 4) {
      for (let side of [-1, 1]) {
        p(x + side * 6 - 3, y - 4, 6, 2, cyan);
        p(x + side * 22 - 4, y - 5, 8, 12, "#809382");
      }
    } else crystal(c, 5 + (k % 5), k, x - 10, y - 10, t);
  } else {
    const style = (k - 7) % 5;
    for (const side of [-1, 1]) {
      if (style === 0)
        for (let a = 0; a < 4; a++)
          p(
            x + side * (15 + a * 4),
            y + 10 + Math.sin(t * 4 + a) * 3,
            3,
            9,
            col,
          );
      if (style === 1) {
        p(x + side * 13 - 5, y - 19, 11, 10, col);
        p(x + side * 13 - 2, y - 17, 5, 5, ink);
      }
      if (style === 2)
        for (let a = -2; a <= 2; a++)
          p(x + a * 6, y - 17, 4, a % 2 ? 9 : 5, gold);
      if (style === 3)
        for (let a = 0; a < 3; a++)
          p(x + side * 22 - 6, y - 15 + a * 6, 13, 4, col);
      if (style === 4)
        for (let a = 0; a < 6; a++)
          p(x + side * (13 + a * 3), y - 18 + a * 2, 3, 17 - a * 2, col);
    }
    p(x - 7, y + 6, 15, 4, ink);
    for (let j = 0; j < 3; j++) p(x - 5 + j * 5, y + 6, 2, 3, white);
  }
  for (let j = 0; j < Math.floor(4 * (1 - d.hp / d.max)); j++)
    for (let a = 0; a < 6; a++)
      p(80 + j * 14 + (a % 2) * 2, 82 + a * 4, 2, 4, ink);
  const i = cells[d.weak],
    a = 34 + (i % 8) * 22,
    b = 41 + Math.floor(i / 8) * 22;
  c.strokeStyle = white;
  c.lineWidth = 2;
  c.strokeRect(a - 7, b - 7, 14, 14);
  p(a - 4, b - 1, 9, 3, gold);
  p(a - 1, b - 4, 3, 9, gold);
  p(67, 119, 67, 5, ink);
  p(68, 120, (65 * d.hp) / d.max, 3, "#ff7d78");
}
export function chamber(c, s, t, sel) {
  const p = brush(c);
  p(0, 0, 224, 94, ink);
  for (let j = 0; j < 9; j++)
    for (let i = -1; i < 13; i++)
      p(
        i * 20 + (j % 2) * 10,
        j * 10,
        19,
        9,
        (i + j) % 3 ? "#2b2542" : "#362c4e",
      );
  for (let y of [19, 63]) {
    p(0, y, 224, 11, ink);
    p(0, y + 2, 224, 7, "#86634e");
    p(0, y + 3, 224, 2, "#efa355");
    for (let i = 0; i < 9; i++) p((i * 28 + t * 19) % 224, y + 4, 5, 3, cyan);
  }
  for (let i = 0; i < 7; i++) {
    const x = i < 4 ? 28 + i * 56 : 56 + (i - 4) * 56,
      y = i < 4 ? 24 : 67,
      lv = s.deep.level[i],
      col = lv
        ? [cyan, gold, "#cb8cff", "#74efac", "#ff9b69", "#e680b0", "#ffe978"][i]
        : "#655974";
    p(x - 20, y - 19, 40, 40, i === sel ? gold : ink);
    p(x - 18, y - 17, 36, 36, ink);
    p(x - 15, y - 14, 30, 29, "#514362");
    for (let j = 0; j < 3; j++)
      p(x - 12 + j * 9, y + 12, 6, 2, j < lv ? gold : "#261933");
    if (i % 2 === 0) {
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4 + (lv ? t * 1.8 : 0);
        p(x + Math.cos(a) * 10 - 2, y + Math.sin(a) * 10 - 3, 5, 5, col);
      }
      p(x - 8, y - 9, 17, 17, col);
      p(x - 5, y - 6, 11, 11, ink);
      p(x - 2, y - 3, 5, 5, lv ? white : col);
    } else {
      for (let j = -1; j <= 1; j++) {
        let v = lv ? Math.sin(t * 4 + j) * 4 : 0;
        p(x + j * 9 - 3, y - 11, 7, 21, ink);
        p(x + j * 9 - 2, y - 10, 5, 9 + v, col);
        p(x + j * 9 - 3, y - 2 + v, 7, 3, gold);
      }
    }
    if (lv)
      for (let j = 0; j < 4; j++)
        p(x - 13 + j * 8, y + 9 - ((j * 9 + t * 13) % 22), 1, 2, white);
  }
}
