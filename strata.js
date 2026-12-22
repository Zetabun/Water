// Habitat-specific rock, ore, crystal and specimen colours. Tiles are cached at native pixel resolution.
const palettes = [
  "34304a 5a5674 8986a5 bdb5cb d1def8 bfe3ff 85fff4",
  "483244 906051 c99267 ffe9b1 49dd91 fcecc9 ff9d39",
  "3d1e35 743440 af5540 fa9961 ff7836 579bfe fa3781",
  "182141 254469 376d8e 81bac4 ebccd0 33e4f1 fff2dc",
  "21132e 443454 68527c 9f90ac a6bfff d892ff fde452",
  "2d194e 5d3788 905bc0 e1acff 59ffce fc73f1 759dff",
  "152738 2a504c 588466 99c765 d79755 db9aff ffe7ba",
  "1c2d59 295890 589eca acf2ff 95fafe caadff f7fdff",
  "301633 562137 8a4147 ce6952 ffab23 f26cff ffff75",
  "1a2c40 315069 618489 b1d3ab 5afda8 8adfff ff9768",
  "121330 21244b 434783 8983be fac283 d858d8 89ffeb",
  "1b0b32 341457 693483 b069dd e45fff 75f2ff fffaaa",
  "113349 1b687a 368e91 90dece ffc74c fdaeff ffecae",
].map((a) => a.split(" ").map((x) => "#" + x));
export const hue = (b) => palettes[b][3];
const stamps = new Map();
function canvas(w, h) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el;
}
function brush(c) {
  return (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
}
function shard(box, x, y, h, col, dark) {
  for (let k = 0; k < h; k++) {
    const w = k === 0 ? 0 : k === 1 ? 1 : 2;
    box(x - w - 1, y - h + k, w * 2 + 3, 2, dark);
    box(x - w, y - h + k, w * 2 + 1, 1, col);
    box(x - w, y - h + k, w, 1, "#ffffff80");
    if (w) box(x + w, y - h + k, 1, 1, "#35144750");
  }
  box(x, y - h, 1, 3, "#ffffff");
}
function stamp(b, k, v, layer) {
  const code = b * 1000 + k * 100 + v * 10 + layer;
  if (stamps.has(code)) return stamps.get(code);
  const el = canvas(20, 20),
    box = brush(el.getContext("2d"));
  const [dark, mid, base, light, metal, crystal, rare] = palettes[b];
  let seed = 11 + v * 115 + b * 29 + k * 3;
  const roll = (n) => (seed = (seed * 16807) % 2147483647) % n;
  const fill = k === 1 ? mid : base;
  box(1, 0, 18, 20, dark);
  box(0, 1, 20, 18, dark);
  box(1, 1, 17, 16, fill);
  box(2, 1, 16, 1, light);
  box(1, 2, 1, 12, light);
  box(2, 16, 15, 2, mid);
  box(17, 4, 2, 13, mid);
  box(3, 1, 4 + roll(6), 1, "#fff4d393");
  if (k === 1 || [1, 7, 9].includes(b)) {
    for (let a = 0; a < 3; a++) {
      let y = 4 + 4 * a + roll(2);
      for (let x = 2; x < 17; x += 3) {
        if (!roll(3)) y += v % 2 ? 1 : -1;
        if (y > 2 && y < 16) box(x, y, 3, 1, k === 1 ? base : mid);
      }
    }
  }
  if (b === 2 || b === 4 || b === 8 || b === 11) {
    let x = 6 + roll(8);
    for (let y = 1; y < 18; y += 2) {
      box(x, y, 2, 2, dark);
      if ((b === 8 || b === 11) && v % 2 === 0)
        box(x, y, 1, 2, b === 8 ? "#ff7239" : "#c46bff");
      x = Math.max(2, Math.min(15, x + roll(5) - 2));
    }
  }
  if (b === 6 || b === 12 || b === 7) {
    for (let x = 1; x < 19; x += 2) box(x, 1, 2, 1 + roll(4), light);
  }
  if (b === 9) {
    box(1, 9, 17, 2, dark);
    box(2, 11, 15, 1, light);
    box(v % 2 ? 5 : 13, 1, 2, 9, dark);
    box(9, 11, 2, 7, dark);
  }
  for (let i = 0; i < 8; i++) {
    const x = 2 + roll(13),
      y = 3 + roll(12);
    box(x, y, 1 + roll(3), 1, i % 3 === 0 ? "#fff7db41" : "#17132f30");
  }
  if (layer) box(0, 0, 20, 20, layer === 2 ? "#14082434" : "#14082417");
  if (k === 2) {
    // Ore bodies change their silhouette with the deposit.
    for (let [x, y] of [
      [4, 11],
      [10, 6],
      [13, 13],
    ]) {
      x += roll(3) - 1;
      y += roll(3) - 1;
      if ([5, 7, 11].includes(b)) {
        shard(box, x, y + 3, 7, metal, dark);
        continue;
      }
      const w = [1, 6, 9, 10].includes(b) ? 5 : 6;
      box(x - 2, y - 3, w, 7, dark);
      box(x - 3, y - 2, w + 2, 5, dark);
      box(x - 1, y - 2, w - 2, 5, metal);
      box(x - 2, y - 1, w, 3, metal);
      box(x - 1, y - 2, 3, 1, "#fff6d3");
      box(x - 2, y - 1, 1, 2, "#ffffffaa");
      box(x, y + 1, w - 2, 2, "#3614346e");
      if ([3, 4, 9, 10].includes(b)) box(x - 2, y, 6, 1, "#463865");
    }
  } else if (k === 3) {
    for (const [x, h] of [
      [5, 8],
      [14, 10],
      [10, 14],
    ])
      shard(box, x, 16, h, crystal, dark);
  } else if (k === 4) {
    for (let j = -7; j <= 7; j++) {
      const w = 7 - Math.abs(j);
      box(9 - w, 10 + j, 2 * w + 3, 1, dark);
      box(10 - w, 10 + j, 2 * w + 1, 1, rare);
      if (j > 0) box(10 - w, 10 + j, w + 1, 1, "#41105466");
      else box(10 - w, 10 + j, w + 1, 1, "#ffffff99");
    }
    box(12, 5, 7, 1, "white");
    box(15, 2, 1, 7, "white");
  }
  stamps.set(code, el);
  return el;
}
export function tile(c, b, t, x, y, i, layer) {
  c.drawImage(stamp(b, t.kind, (i * 3 + (i >> 3) + t.max) % 6, layer), x, y);
  if (t.rich) {
    const box = brush(c);
    box(x + 12, y + 1, 8, 7, "#211637");
    box(x + 13, y + 4, 6, 1, "#ffdf45");
    box(x + 15, y + 2, 2, 5, "#ffdf45");
  }
  if (t.water && t.kind < 2) {
    const box = brush(c);
    for (const [a, d, w, h] of [
      [9, 0, 2, 6],
      [10, 5, 3, 2],
      [12, 7, 2, 3],
      [8, 9, 5, 2],
      [7, 11, 2, 5],
      [5, 15, 3, 2],
      [5, 17, 2, 3],
      [13, 7, 4, 1],
      [16, 5, 1, 3],
    ]) {
      box(x + a - 1, y + d, w + 1, h, "#163754");
      box(x + a, y + d, w, h, "#62ffe2");
    }
  }
}
export function specimen(b, k) {
  const el = stamp(b, k, 0, 0);
  if (!el.url) el.url = el.toDataURL();
  return '<img class="specRock" alt="" src="' + el.url + '">';
}
export function background(c, b, layer, t) {
  const box = brush(c),
    [dark, mid, base, light, ore, gem] = palettes[b];
  box(0, 0, 224, 190, "#100e22");
  box(0, 0, 224, 31, dark);
  const glow = [
    light,
    "#ffc873",
    ore,
    gem,
    "#cb90ff",
    gem,
    "#e878ff",
    light,
    "#ff551c",
    "#53f7c3",
    gem,
    ore,
    "#ff8e94",
  ][b];
  for (let j = 0; j < 36; j++) {
    const x = (j * 37 + layer * 11) % 224,
      y = (j * j * 7 + 5 * b) % 26;
    box(x, y, 3 + (j % 5), 2, "#09072066");
  }
  for (let j = 0; j < 15; j++) {
    const x = j * 16,
      h = 4 + ((j * 37 + layer * 5 + b) % 11);
    box(x, 0, 17, h, mid);
    box(x, 0, 12, h - 3, base);
    box(x, 29 - h / 2, 15, 10, mid);
    if ([0, 1, 3, 7, 10].includes(b)) {
      for (let u = 0; u < 5; u++)
        box(
          x + u,
          h - 3 + u * 2,
          10 - u * 2,
          3,
          b === 7 ? light : u === 4 ? base : mid,
        );
      if (b === 7 || b === 3) box(x + 4, h, 2, 9, glow);
    } else if ([5, 8, 11].includes(b)) {
      shard(box, x + 4, 31, h + 1, j % 2 ? glow : base, dark);
      if (b === 8) box(x, 26, 16, 3, glow);
    } else if ([6, 12].includes(b)) {
      const y = 28 - h;
      box(x + 5, y, 2, h, light);
      if (b === 6) {
        box(x + 1, y - 2, 11, 4, glow);
        box(x + 3, y - 5, 7, 3, glow);
        box(x + 4, y - 4, 2, 2, "#fff5dc");
      } else {
        box(x + 2, y + 3, 9, 2, glow);
        box(x + 1, y, 2, 5, glow);
        box(x + 10, y - 3, 2, 8, glow);
      }
    } else if (b === 9) {
      box(x, 3, 16, 3, light);
      if (j % 3 === 0) {
        box(x, 6, 8, 23, base);
        box(x - 2, 6, 12, 3, light);
        box(x + 1, 9, 2, 16, light);
      }
    } else {
      for (let u = 0; u < 4; u++)
        box(x + u * 4, h + u * 2, 4, 2, j % 2 ? base : glow);
    }
  }
  for (const x of [0, 200]) {
    box(x, 0, 24, 166, dark);
    for (let y = 0; y < 160; y += 11) {
      box(x + 1, y, 22, 10, mid);
      box(x + 1, y, 22, 1, base);
      box(x + (y % 2 ? 3 : 15), y + 2, 4, 2, base);
    }
    box(x + 10, 0, 3, 161, base);
    box(x + 6, 14, 12, 11, "#191023");
    box(x + 8, 16, 8, 6, glow);
    box(x + 9, 16, 3, 5, "#fff4b4");
  }
  for (let j = 0; j < 10; j++) {
    const x = 27 + ((j * 73) % 169),
      y = (j * 9 + t * (b === 8 ? -9 : 6) + 30000) % 29;
    box(x, y, 1 + (j % 2), 2, glow);
  }
}
