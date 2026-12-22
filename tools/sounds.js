// Synthesize the small fallback sound bank with "node tools/sounds.js".
import { mkdirSync, writeFileSync } from "node:fs";
const dir = new URL("../sounds/", import.meta.url);
mkdirSync(dir, { recursive: true });
function wav(f, end, duration, volume) {
  const rate = 22050,
    n = Math.ceil(rate * duration),
    size = 2 * n;
  const bytes = new Uint8Array(44 + size),
    view = new DataView(bytes.buffer);
  const word = (p, x) => view.setUint16(p, x, true);
  const long = (p, x) => view.setUint32(p, x, true);
  function tag(p, t) {
    for (const c of t) bytes[p++] = c.charCodeAt(0);
  }
  tag(0, "RIFF");
  long(4, 36 + size);
  tag(8, "WAVEfmt ");
  long(16, 16);
  word(20, 1);
  word(22, 1);
  long(24, rate);
  long(28, rate * 2);
  word(32, 2);
  word(34, 16);
  tag(36, "data");
  long(40, size);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    phase += (Math.PI * 2 * f * (end / f) ** t) / rate;
    const envelope = Math.min(1, i / 60) * (1 - t) ** 3;
    const sample = (Math.sin(phase) + 0.32 * Math.sin(phase * 2)) * 0.72;
    view.setInt16(
      44 + 2 * i,
      Math.round(32767 * Math.min(0.65, volume * 7) * envelope * sample),
      true,
    );
  }
  return bytes;
}

const sounds = {
  test: [524, 1046, 0.65, 0.075],
  tap: [395, 435, 0.065, 0.025],
  strike: [285, 125, 0.1, 0.058],
  rock: [395, 170, 0.12, 0.058],
  drill: [265, 155, 0.07, 0.022],
  water: [495, 825, 0.16, 0.035],
  crit: [295, 49, 0.12, 0.052],
  blast: [145, 36, 0.38, 0.075],
  drain: [560, 90, 0.45, 0.05],
  chime: [530, 960, 0.19, 0.045],
  high: [920, 1250, 0.22, 0.045],
  burst: [235, 1350, 0.26, 0.042],
};
for (const [name, args] of Object.entries(sounds))
  writeFileSync(new URL(name + ".wav", dir), wav(...args));
