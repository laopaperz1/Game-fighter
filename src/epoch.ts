import type { Game } from "./game";
import { dist, Enemy } from "./pool";
import { sound } from "./audio";
export function epoch(g: Game) {
  if (g.id !== 7 || g.state !== "play" || g.meter < 100 || g.epoch > 0) return;
  g.meter = 0;
  g.epoch = 2.5;
  g.inv = Math.max(3, g.inv);
  g.note("永恒纪元");
  sound("wyrm");
}
export function pulse(g: Game, dt: number) {
  const m = g.m,
    es = g.enemies.items;
  g.ice -= dt;
  g.echo -= dt;
  g.boost -= dt;
  if (g.epoch > 0 && (g.epoch -= dt) <= 0) {
    g.foes.items.length = 0;
    g.shield = Math.min(g.cap, g.shield + 100);
    g.shake = 14;
    sound("boom");
    for (const e of es) g.damage(e, g.atk * 10, e.y, 2);
  }
  for (const f of g.rifts)
    if (f.t > 0 && (f.t -= dt) <= 0 && f.e.uid === f.uid)
      g.damage(f.e, f.d, f.e.y, 2);
  while (g.rifts.length && g.rifts[0].t <= 0) g.rifts.shift();
  if ((g.beat -= dt) > 0) return;
  g.beat = 0.25;
  const n = ++g.cycle;
  const hit = (e: Enemy, d: number, kind = 1, x = g.x, y = g.y) => {
    if (e.dead) return;
    g.lines.push({ x, y, x2: e.x, y2: e.y, t: 0.14, kind });
    g.damage(e, g.atk * d, e.y, 2);
  };
  if (g.epoch > 0) for (const e of es) hit(e, 1.4, 3, Math.random() * 1200, 0);
  if (n % 4 === 0) {
    g.shield = Math.min(g.cap, g.shield + m[21] * 3);
    if (g.hp < g.base[1] * 0.35) g.hp += 2 * m[22];
  }
  if (m[15] && n % (9 - m[15] * 2) === 0) {
    let prev = { x: g.x, y: g.y };
    for (const e of es.slice(0, m[15] === 3 ? 12 : m[15] * 2)) {
      hit(e, m[15] * 1.3, 1, prev.x, prev.y);
      prev = e;
      if (m[15] === 3) hit(e, 1, 1, e.x - 30, 0);
    }
  }
  if (m[16] && n % 15 === 0) {
    g.ice = m[16] * 0.45;
    for (const e of es)
      if (m[16] === 3 || e.x < 500 + 180 * m[16]) {
        hit(e, m[16], 1, e.x, 0);
        if (m[15] === 3 && m[16] === 3) hit(e, 9);
      }
  }
  if (m[17] && n % 6 === 0) {
    for (let j = 0; j < m[17]; j++)
      g.wells.push({
        x: 650,
        y: 360 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 155,
        t: 1.4,
      });
    for (const e of es)
      if (Math.abs(e.x - 650) < 130 * m[17]) hit(e, m[17] * 2, 1, 650, 360);
  }
  if (m[5] >= 2 || (m[27] && n % 12 === 0)) {
    for (const b of g.foes.items)
      if (
        !b.dead &&
        dist(b, g) <
          (m[27] && n % 12 === 0 ? 90 + 55 * m[27] : m[5] === 3 ? 84 : 52)
      ) {
        b.dead = true;
        if (es[0] && m[5] >= 2)
          hit(es[0], m[17] === 3 && m[5] === 3 ? 5 : 0.5, 1, b.x, b.y);
      }
  }
  if (m[3] === 3 && n % 4 === 0)
    for (const e of es.slice(0, m[13] === 3 ? 10 : 2)) {
      hit(e, m[13] === 3 ? 7 : 2, m[13] === 3 ? 4 : 1, e.x - 80, 0);
      g.blasts.push({ x: e.x, y: e.y, size: 140, t: 0.44 });
    }
  if (m[7] === 3 && n % 5 === 0)
    for (const e of es.slice(0, 5))
      hit(e, m[4] === 3 ? 10 : 2, m[4] === 3 ? 2 : 1, 120, 122);
  if (m[4] >= 2 && n % 8 === 0)
    for (const e of es.slice(0, m[4] === 3 ? 5 : 1)) hit(e, 2, 2);
  if (m[25] && n % 3 === 0 && es[0]) hit(es[0], m[25]);
}
