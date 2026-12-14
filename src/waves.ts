import { rnd, clamp } from "./pool";
import type { Game } from "./game";
import { sound } from "./audio";
const squads = [
  [0, 0, 1, 0, 2],
  [1, 2, 5, 11, 2, 11],
  [3, 1, 6, 3, 5],
  [4, 5, 7, 4, 2, 6],
  [7, 6, 4, 3, 2, 5],
];
export function waves(g: Game) {
  const s = g.zone,
    i = g.wave++,
    elite = i % 6 === 5;
  const id = elite
    ? 8 + ((s + Math.floor(i / 6)) % 3)
    : squads[s][i % squads[s].length];
  const y = 150 + rnd(400),
    n = elite ? 1 : id === 3 || id === 6 ? 3 : 4 + (s % 2);
  for (let j = 0; j < n; j++)
    g.spawn(
      id,
      1330 + j * (id === 2 ? 144 : 95),
      clamp(
        y +
          (i % 3 === 0 ? (j - 1.5) * 69 : i % 3 === 1 ? (j % 2 ? 92 : -92) : 0),
        90,
        625,
      ),
    );
  if (elite || (s >= 2 && i % 3 === 1) || (s === 4 && i % 3 === 0))
    for (let j = 0; j < 3; j++)
      g.spawn(
        s === 1 ? 11 : s === 3 ? 4 : s === 4 ? 1 : 0,
        1480 + j * 104,
        650 - y * 0.8,
      );
  g.delay = elite ? 4 : 3.1 - s * 0.18;
}
export function move(g: Game, dt: number) {
  for (let e of g.enemies.items) {
    if (e.dead) continue;
    e.hit -= dt;
    e.t += dt;
    e.fire -= dt;
    e.weak -= dt;
    let { t, id } = e;
    if (e.boss) {
      e.x = Math.max(1040, e.x - 210 * dt);
      e.transition -= dt;
      let phase = e.phase,
        z = g.zone;
      e.y = 360 + Math.sin(t * (0.65 + z * 0.09)) * (z === 3 ? 220 : 166);
      if (e.fire <= 0 && e.transition <= 0) {
        const a = Math.atan2(g.y - e.y, g.x - e.x),
          v = 170 + phase * 24;
        if (z === 0) g.fan(e, a, 4 + phase, 0.19, v);
        if (z === 1) {
          g.fan(
            e,
            Math.PI + t * 0.7,
            12 + phase * 2,
            Math.PI / (6 + phase),
            v * 0.76,
          );
          if (g.volley % 3 === 0) g.spawn(11, 1120, 120 + rnd(460));
        }
        if (z === 2)
          for (let j of [-1, 1])
            g.fan(
              { x: e.x, y: e.y + j * 98 },
              Math.PI + j * Math.cos(t) * 0.42,
              3 + phase,
              0.18,
              v,
            );
        if (z === 3)
          for (let j of [-1, 1])
            g.fan(e, t * j, 6 + phase, 6.28 / (6 + phase), 145);
        if (z === 4) {
          g.fan(e, a, 5 + phase, 0.16, v);
          g.fan(e, t, 12, 0.524, 150);
          if (g.volley % 4 === 0) g.spawn(7, 1300, 125 + rnd(460));
        }
        if (++g.volley % 4 === 0) {
          for (let off of z === 2 || z === 4 ? [-120, 0, 120] : [0])
            g.lanes.push({ y: g.y + off, t: 1.15 });
          e.weak = 3.4;
          g.note("反应堆暴露 · 瞄准金色核心");
        }
        e.fire = (z === 3 ? 1.54 : 1.43) - phase * 0.19;
      }
    } else {
      e.x -= e.v * dt * (e.elite && e.x < 990 && t < 10 ? 0.06 : 1);
      e.y = clamp(
        e.y0 +
          Math.sin(t * (id === 2 ? 4 : 1.7)) *
            (id === 2
              ? 33
              : id === 4
                ? 105
                : e.elite
                  ? 125
                  : id === 11
                    ? 0
                    : 48),
        70,
        660,
      );
      e.alpha = id === 4 && Math.sin(t * 3) > 0.1 ? 0.19 : 1;
      if (e.x > 1220) e.fire = Math.max(0.14, e.fire);
      if (e.fire <= 0 && e.x > 110 && id !== 11) {
        let a = Math.atan2(g.y - e.y, g.x - e.x);
        if (id === 0) g.fan(e, Math.PI, 1, 0, 220);
        if (id === 1) g.fan(e, a, 3, 0.19, 193);
        if (id === 2) g.fan(e, Math.PI, 1, 0, 410);
        if (id === 3) g.fan(e, Math.PI, 5, 0.24, 157);
        if (id === 4) {
          g.fan(e, a, 2, 0.14, 268);
          e.alpha = 1;
        }
        if (id === 5) g.fan(e, t, 8, 0.785, 133);
        if (id === 6)
          for (let j of [-1, 1])
            g.fan({ x: e.x, y: e.y + j * 23 }, a, 1, 0, 310);
        if (id === 7) g.fan(e, a + Math.cos(t) * 0.24, 3, 0.16, 205);
        if (id === 8) g.fan(e, a, 7, 0.2, 200);
        if (id === 9) g.fan(e, t, 14, 0.449, 154);
        if (id === 10) {
          g.fan(e, a, 4, 0.11, 245);
          g.spawn(2, 1300, clamp(g.y, 90, 620));
        }
        e.fire = e.elite ? 1.08 : id === 7 ? 0.94 : 2.25 - g.zone * 0.16;
      }
    }
    if (e.x < -145) e.dead = true;
    if (Math.hypot(e.x - g.x, e.y - g.y) < e.r + 13) {
      g.hurt(24);
      if (!e.elite && !e.boss) e.dead = true;
    }
  }
  for (let l of g.lanes) {
    let old = l.t;
    l.t -= dt;
    if (old > 0 && l.t <= 0) sound("laser");
    if (l.t < 0 && Math.abs(g.y - l.y) < 31) g.hurt(32);
  }
  g.lanes = g.lanes.filter((l) => l.t > -0.4);
}
