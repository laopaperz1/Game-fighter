import { rnd, clamp } from "./pool";
import type { Game } from "./game";
import { sound } from "./audio";
const squads = [
  [0, 0, 1, 0, 2],
  [1, 2, 5, 11, 2, 11],
  [3, 1, 6, 3, 5],
  [4, 5, 7, 4, 2, 6],
  [7, 6, 4, 3, 2, 5],
  [11, 3, 2, 5],
  [4, 6, 7, 2],
  [6, 3, 5, 7, 1],
  [11, 2, 3],
  [4, 7, 5],
  [6, 2, 7, 3],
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
    if (
      e.dead ||
      (!e.boss &&
        (g.stopped ||
          (g.ice > 0 && (g.m[16] === 3 || e.x < 500 + 180 * g.m[16]))))
    )
      continue;
    if (e.id === 11 && !e.boss && g.zone === 5 && e.v === 85) {
      e.y0 += dt * 220;
      if (e.y0 > 710) e.dead = true;
    }
    e.hit -= dt;
    e.t += dt;
    e.fire -=
      dt * (e.elite && e.traits.includes("狂暴") && e.hp < e.max * 0.5 ? 2 : 1);
    if (e.elite && e.traits.includes("闪现") && (e.flash -= dt) < 0) {
      e.flash = 3;
      g.burst(e.x, e.y, "#a282ff", 12);
      e.y0 = clamp(e.y0 + (e.y0 < 360 ? 160 : -160), 105, 585);
    }

    e.weak -= dt;
    let { t, id } = e;
    if (e.boss) {
      e.x = Math.max(1040, e.x - 210 * dt);
      e.transition -= dt;
      let phase = e.phase,
        z = g.zone;
      e.y =
        z === 9
          ? e.y0
          : 360 + Math.sin(t * (0.65 + z * 0.09)) * (z === 3 ? 220 : 166);
      if (e.fire <= 0 && e.transition <= 0) {
        const a = Math.atan2(g.y - e.y, g.x - e.x),
          v = 170 + phase * 24;
        if (g.run) {
          const n = g.volley;
          g.fan(e, t, 8 + phase * 2, Math.PI / (4 + phase), 145);
          if (g.bossId === 11) {
            if (n % 3 === 0)
              g.zones.push({ x: 510, y: g.y, r: 150, t: 1, k: "pull" });
            g.spawn(11, 1250, 90 + rnd(530));
          }
          if (g.bossId === 14 && phase >= 2 && n % 3 === 0)
            g.zones.push({ x: g.x + 145, y: g.y, k: "wall", t: 1, r: 23 });
          if (g.bossId === 14 && phase >= 3 && n % 3 === 1)
            g.zones.push({ x: g.x, y: g.y, k: "split", t: 1, r: 67 });
          if (g.bossId === 11 && n % 3 === 2)
            for (let j = 0; j < 4; j++)
              g.zones.push({ k: "rain", x: 120 + 220 * j, y: 78, r: 33, t: 1 });
          if (g.bossId === 12 && n % 2 === 0)
            for (const side of [-1, 1])
              if (g.modules[side < 0 ? 0 : 1] > 0) {
                g.lanes.push({ y: g.y + side * 95, t: 1.2 });
                g.fan({ x: e.x - 92, y: e.y + side * 100 }, a, 2, 0.14, v);
              }
          if (g.bossId === 13 || g.bossId === 14) {
            if (n % 4 === 0) g.cold = 0.85;
            if (n % 3 === 1)
              for (const k of ["up", "down"])
                g.zones.push({ x: g.x, y: g.y, r: 18, k, t: 1.3 });
            if (phase === 4 && n % 2 === 0)
              g.zones.push({ x: g.x, y: g.y, r: 155, k: "blast", t: 1.65 });
          }
        }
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
        if (!g.run && z >= 5) {
          const n = g.volley,
            hazard = (k: string, x: number, y: number, r: number) =>
              g.zones.push({ k, x, y, r, t: 1 });
          if (z === 5 || z === 8) {
            g.fan(e, a, 4 + phase, 0.105, 318);
            if (n % 2 === 0)
              for (let j = 0; j < (z === 5 ? 3 : 9); j++)
                hazard(
                  "rain",
                  65 + j * (z === 5 ? 300 : 139) + rnd(70),
                  20,
                  20,
                );
            if (z === 8 && n % 3 === 0) hazard("lava", g.x, g.y, 103);
          }
          if (z === 6) {
            g.fan(e, a, 5, 0.19, 215);
            hazard("ice", g.x, g.y, 118);
            hazard("split", 560, e.y, 35);
          }
          if (z === 7) {
            g.fan(e, t, 18, 0.349, 166);
            if (n % 3 === 0)
              for (let j = 0; j < 3; j++) {
                hazard("wall", g.x + (j - 1) * 190, 360, 22);
                g.lanes.push({ y: 150 + j * 210, t: 1 });
              }
          }
          if (z === 9) {
            if (n % 3 === 0) {
              e.y0 = e.y >= 360 ? 130 + rnd(110) : 480 + rnd(110);
              hazard("pull", 440, g.y, 160);
              g.spawn(4, 1190, 720 - e.y);
            }
            g.fan(e, a, 6, 0.17, 246);
            if (n % 3 === 1)
              for (let k of ["up", "down"]) hazard(k, g.x, g.y, 19);
          }
          if (z === 10) {
            g.fan(e, t, 24, Math.PI / 12, 190);
            g.fan(e, a, 6, 0.13, 292);
            if (n % 5 === 0) {
              g.spawn(8 + (n % 3), 1270, 360);
              for (let x of [g.x - 136, g.x + 136]) hazard("wall", x, 360, 38);
            }
          }
        }
        if (g.modules[2] > 0 && g.run) g.fan(e, a, 3, 0.25, v);
        if (++g.volley % 4 === 0) {
          for (let off of z === 2 || z === 4 ? [-120, 0, 120] : [0])
            g.lanes.push({ y: g.y + off, t: 1.15 });
          e.weak = 3.4;
          g.note("反应堆暴露 · 瞄准金色核心");
        }
        e.fire =
          (1 + g.modules.slice(0, 3).filter((v) => v <= 0).length * 0.13) *
          ((z === 3 ? 1.54 : 1.43) - phase * 0.19);
        if ((z === 8 && g.revived) || (z === 10 && t > 38)) e.fire *= 0.61;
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
  g.zones = g.zones.filter((p) => {
    const { x, y, k, r } = p;
    if ((p.t -= dt) > 0) return true;
    const dx = g.x - x,
      dy = g.y - y,
      d = Math.hypot(dx, dy);
    if (k === "rain") {
      g.fan(p, 1.76, 1, 0, 330);
      if (g.zone === 5) g.spawn(11, x, 90).v = 85;
      return false;
    }
    if (k === "split") {
      g.fan(p, 0, 14, Math.PI / 7, 214);
      return false;
    }
    if (k === "ice" && d < r) g.cold = 0.45;
    if (k === "pull") {
      g.x -= dx * dt * 1.15;
      g.y -= dy * dt * 1.15;
    }
    if (
      ((k === "blast" || k === "lava") && d < r) ||
      (k === "wall" && Math.abs(dx) < r) ||
      (["up", "down"].includes(k) &&
        Math.abs(dy - dx * (k === "up" ? 0.48 : -0.48)) < r)
    )
      g.hurt(50);
    return p.t > (["lava", "ice", "pull"].includes(k) ? -2.4 : -0.55);
  });
  for (let l of g.lanes) {
    let old = l.t;
    l.t -= dt;
    if (old > 0 && l.t <= 0) sound("laser");
    if (l.t < 0 && Math.abs(g.y - l.y) < 31) g.hurt(32);
  }
  g.lanes = g.lanes.filter((l) => l.t > -0.4);
}
