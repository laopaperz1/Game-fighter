import { data } from "./save";
let ac: AudioContext,
  step = 0,
  next = 0,
  noise: AudioBuffer;
export function wake() {
  if (!ac) {
    ac = new AudioContext();
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    let a = noise.getChannelData(0),
      s = 0;
    for (let i = 0; i < a.length; i++)
      a[i] = s = s * 0.79 + 0.21 * (Math.random() * 2 - 1);
    next = ac.currentTime;
  }
  if (ac.state === "suspended") ac.resume();
}
function tone(
  f: number,
  end: number,
  d: number,
  v: number,
  w: OscillatorType | "noise" = "sine",
  music = false,
  t = ac?.currentTime,
) {
  if (!ac || !(music ? data.music : data.fx)) return;
  let g = ac.createGain(),
    o = w === "noise" ? ac.createBufferSource() : ac.createOscillator();
  if (o instanceof OscillatorNode) {
    o.type = w as OscillatorType;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(end, t + d);
  } else o.buffer = noise;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(
    (v * (music ? data.music : data.fx)) / 100,
    t + 0.009,
  );
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + d);
}
let lastImpact = -1;
export function sound(s: string) {
  switch (s) {
    case "impact":
      if (ac && ac.currentTime - lastImpact > 0.12) {
        lastImpact = ac.currentTime;
        tone(1320, 210, 0.085, 0.085, "triangle");
      }
      break;
    case "upgrade":
      if (ac)
        [330, 494, 659, 988].forEach((f, i) =>
          tone(
            f,
            f * 1.01,
            0.48,
            0.21,
            "triangle",
            false,
            ac.currentTime + i * 0.105,
          ),
        );
      break;
    case "blade":
      tone(1880, 370, 0.115, 0.046, "sine");
      tone(0, 0, 0.1, 0.12, "noise");
      break;
    case "bolt":
      tone(610, 42, 0.11, 0.063, "sawtooth");
      tone(0, 0, 0.14, 0.31, "noise");
      break;
    case "void":
      tone(90, 540, 0.21, 0.16, "triangle");
      tone(135, 40, 0.24, 0.14);
      break;
    case "wyrm":
      tone(36, 198, 1.45, 0.23, "sawtooth");
      tone(0, 0, 0.98, 0.6, "noise");
      break;
    case "shot":
      tone(217, 61, 0.09, 0.06);
      tone(960, 190, 0.085, 0.055, "triangle");
      break;
    case "rail":
      tone(240, 36, 0.23, 0.19, "sawtooth");
      break;
    case "laser":
      tone(1100, 70, 0.45, 0.11, "sawtooth");
      tone(140, 330, 0.4, 0.15);
      break;
    case "rocket":
      tone(72, 570, 0.32, 0.11, "triangle");
      tone(0, 0, 0.36, 0.24, "noise");
      break;
    case "boom":
      tone(64, 22, 0.42, 0.13, "triangle");
      tone(139, 28, 0.31, 0.32);
      tone(0, 0, 0.35, 0.52, "noise");
      break;
    case "break":
      tone(1580, 55, 0.48, 0.18, "square");
      break;
    case "loot":
      tone(622, 1244, 0.16, 0.18);
      break;
    case "skill":
      tone(220, 44, 0.8, 0.22);
      tone(96, 870, 0.69, 0.27, "triangle");
      tone(0, 0, 0.6, 0.6, "noise");
      break;
    case "boss":
      tone(55, 40, 2, 0.31, "sawtooth");
      tone(110, 82, 2, 0.18, "triangle");
      break;
    default:
      tone(580, 880, 0.09, 0.14);
  }
}
export function music(mode: number) {
  if (!ac) return;
  let t = ac.currentTime;
  if (next < t) next = t;
  while (next < t + 0.1) {
    let i = step % 16,
      r = (mode === 3 ? [32.7, 38.89, 46.25, 30.87] : [55, 41.203, 49, 36.708])[
        (step >> 4) % 4
      ],
      n =
        r *
        4 *
        2 ** ([0, 7, 12, 15, 10, 7, 3, 12, 0, 3, 7, 14, 15, 12, 7, 3][i] / 12);
    if (!i)
      for (let a of [2, 3, 4.75])
        tone(r * a, r * a * 1.003, 2.5, 0.088, "triangle", true, next);
    if (i % 2 === 0 || mode === 2) tone(n, n, 0.32, 0.065, "sine", true, next);
    if (mode) {
      if (i % 4 === 0 || (mode === 2 && i % 4 === 3))
        tone(160, 38, 0.22, 0.42, "sine", true, next);
      if (i % 2 === 0) tone(r, r, 0.23, 0.14, "triangle", true, next);
      if (i % 4 === 2) tone(0, 0, 0.09, 0.24, "noise", true, next);
      if (i % 8 === 4) tone(0, 0, 0.21, 0.46, "noise", true, next);
    }
    step++;
    next += 15 / [86, 122, 148, 103][mode];
  }
}
