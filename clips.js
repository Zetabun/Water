// Use ordinary same-origin files for browsers that cannot decode inline media.
let player, motor;
function sound(f, duration) {
  if (f === 524) return "test";
  if (f === 395) return duration < 0.08 ? "tap" : "rock";
  if (f === 285) return "strike";
  if (f === 265) return "drill";
  if (f === 495) return "water";
  if (f === 295) return "crit";
  if (f === 110) return "blast";
  if (f === 560) return "drain";
  if (f === 235) return "burst";
  return f > 700 ? "high" : "chime";
}
export function playClip(f, duration, fail) {
  if (!window.Audio) {
    fail?.();
    return;
  }
  try {
    player ??= new Audio();
    player.onerror = fail || null;
    const url = new URL(
      "./sounds/" + sound(f, duration) + ".wav",
      import.meta.url,
    ).href;
    if (player.src === url) player.currentTime = 0;
    else player.src = url;
    player.play()?.catch((e) => {
      if (e.name !== "AbortError") fail?.();
    });
  } catch {
    fail?.();
  }
}
export function drillClip() {
  try {
    motor ??= new Audio(new URL("./sounds/rotor.wav", import.meta.url).href);
    motor.volume = 0.55;
    motor.currentTime = 0;
    motor.play()?.catch(() => {});
  } catch {}
}
export function silence() {
  motor?.pause();
  motor = undefined;
  player?.pause();
  player = undefined;
}
