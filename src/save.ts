import { valid, type Run } from "./voyage";
const initial = {
  run: null as Run | null,
  dragon: 0,
  clears: 0,
  record: 0,
  seen: false,
  numbers: true,
  cinematic: true,
  particles: true,
  effects: 2,
  shards: [0, 0],
  wins: [0, 0, 0],
  gold: 1200,
  core: 12,
  parts: 5,
  ship: 0,
  lv: [1, 0, 0, 0, 0],
  quality: 2,
  fps: 60,
  clear: 0,
  best: Array<number>(12).fill(0),
  music: 35,
  fx: 55,
  shake: true,
};
const key = "stellar-raid.v1";
export function parse(raw: string) {
  const v = JSON.parse(raw),
    num = (n: any, max = 1e10) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  if (v) {
    v.dragon ??= 0;
    v.clears ??= 0;
    v.record ??= 0;
    v.seen ??= false;
    v.run ??= null;
    if (
      !num(v.dragon, 200) ||
      !num(v.clears) ||
      !num(v.record) ||
      typeof v.seen !== "boolean"
    )
      throw Error();
    if (v.run && !valid(v.run)) v.run = null;
  }
  if (v && Array.isArray(v.lv) && v.lv.length === 4 && num(v.ship, 3)) {
    v.lv.push(0);
    v.quality = 2;
    v.fps = 60;
  }
  if (Array.isArray(v?.best) && v.best.length === 6 && num(v.clear, 5)) {
    v.best.splice(5, 0, 0, 0, 0);
    v.best.push(0, 0, 0);
    v.shards = [0, 0];
    v.wins = [0, 0, 0];
    v.effects = 2;
  }
  for (const key of ["numbers", "cinematic", "particles"]) {
    if (v && v[key] === undefined) v[key] = true;
    if (typeof v?.[key] !== "boolean") throw Error();
  }
  if (
    !v ||
    !num(v.effects, 2) ||
    !Array.isArray(v.shards) ||
    v.shards.length !== 2 ||
    !v.shards.every((x: number) => num(x, 100)) ||
    !Array.isArray(v.wins) ||
    v.wins.length !== 3 ||
    !v.wins.every((x: number) => num(x)) ||
    !num(v.quality, 3) ||
    ![30, 60].includes(v.fps) ||
    !num(v.ship, 7) ||
    !Array.isArray(v.lv) ||
    v.lv.length !== 5 ||
    !v.lv.every((n: number) => num(n, 30)) ||
    !(v.ship === 7
      ? v.dragon === 200
      : v.ship < 5
        ? v.lv[v.ship]
        : v.shards[v.ship - 5] === 100) ||
    !v.lv[0] ||
    !num(v.clear, 8) ||
    !Array.isArray(v.best) ||
    v.best.length !== 12 ||
    !v.best.every((n: number) => num(n)) ||
    !["core", "gold", "parts"].every((k) => num(v[k])) ||
    !num(v.music, 100) ||
    !num(v.fx, 100) ||
    typeof v.shake !== "boolean"
  )
    throw Error();
  return Object.fromEntries(
    Object.keys(initial).map((k) => [k, v[k]]),
  ) as typeof initial;
}
export let data = JSON.parse(JSON.stringify(initial)) as typeof initial;
export let local = true;
for (let k of [key, key + ".bak"])
  try {
    let v = localStorage.getItem(k);
    if (v) {
      data = parse(v);
      if (k === key && JSON.parse(v).run && !data.run) continue;
      local = true;
      if (JSON.parse(v).best.length === 6) {
        try {
          if (!localStorage.getItem(key + ".original"))
            localStorage.setItem(key + ".original", v);
        } catch {}
        save();
      }
      break;
    }
  } catch {
    local = false;
  }
export function save() {
  try {
    let s = JSON.stringify(data);
    localStorage.setItem(key, s);
    localStorage.setItem(key + ".bak", s);
    local = true;
  } catch {
    local = false;
  }
}
