import { pulse } from "./epoch";
import type { Game } from "./game";
import { sound } from "./audio";
import { dist, rnd, Pt, Enemy } from "./pool";
import { ships, skillLv } from "./data";
function target(g: Game, p: Pt, except?: Enemy, range = 1500) {
  let best: Enemy | undefined;
  for (let e of g.enemies.items)
    if (!e.dead && e !== except && e.x < 1320) {
      let d =
        dist(p, e) *
        (g.id >= 6 && !except ? (e.boss ? 0.015 : e.elite ? 0.1 : 1) : 1);
      if (d < range) {
        range = d;
        best = e;
      }
    }
  return best;
}
function arc(g: Game, p: Pt, e: Enemy, d: number) {
  g.lines.push({ x: p.x, y: p.y, x2: e.x, y2: e.y, t: 0.13, kind: 1 });
  g.damage(e, d, e.y);
}
function missile(g: Game, j: number, d: number) {
  g.bullets.add({
    dead: false,
    x: g.x,
    y: g.y,
    vx: 370,
    vy: j * 165,
    d,
    type: 3,
    pierce: 0,
    life: 3,
    last: undefined,
    bounce: false,
  });
}
export function skill(g: Game, repeat = false) {
  if ((!repeat && g.cd > 0) || g.state !== "play") return;
  sound("skill");
  if (!repeat)
    g.cd = ships[g.id].cd * (1 - 0.07 * g.m[23]) * (g.has(1) ? 0.75 : 1);
  g.shake = 8;
  g.charge = 0.5;
  g.active = [1.7, 3, 3.6, 3, 2.6, 3, 3][g.id] + 0.22 * (skillLv(g.lv) - 1);
  if (g.id >= 5) {
    g.active = g.id === 5 ? 6.5 : 3;
    g.detonate = g.id === 6;
    g.note(ships[g.id].skill);
  }
  if (g.id === 4) {
    g.active = 2.6;
    sound("wyrm");
  }
  g.inv = Math.max(g.inv, g.id === 2 || g.id === 4 ? g.active : 1);
  if (g.id === 0 || g.id === 3) for (let b of g.foes.items) b.dead = true;
  g.burst(g.x, g.y, "#86edff", 32);
  if (!repeat && g.has(7) && rnd(1) < 0.25) g.echo = g.active + 0.1;
  g.pulse = 0;
}
export function weapons(g: Game, dt: number) {
  if (g.echo > 0 && g.echo <= dt) {
    g.echo = 0;
    skill(g, true);
  }
  pulse(g, dt);
  let { x, y, m, id, atk, active } = g;
  const q = g.tier;
  if (id === 6 && g.detonate && active <= 0) {
    g.detonate = false;
    g.shake = 13;
    sound("boom");
    g.blasts.push({ x: 730, y: 360, size: 730, t: 0.44 });
    for (const e of g.enemies.items) g.damage(e, atk * (e.boss ? 46 : 18), e.y);
  }
  if (id === 6 && active > 0)
    for (const e of g.enemies.items)
      if (!e.boss && !e.elite) {
        e.x += (730 - e.x) * dt * 4;
        e.y0 += (360 - e.y0) * dt * 4;
      }
  if (id === 5 && (g.inferno -= dt) <= 0) {
    g.inferno = 0.24;
    for (const e of g.enemies.items) {
      e.burn -= 0.24;
      if (e.burn <= 0) e.heat = 0;
      if (active > 0 && e.x < (6.5 - active) * 960) e.burn = 0.25;
      if (e.burn > 0)
        g.damage(e, atk * (active > 0 ? 1.1 : 0.14 * e.heat), e.y);
    }
  }
  let sd =
    (1 + 0.13 * (skillLv(g.lv) - 1)) *
    (g.lv >= 8 ? 1.35 : 1) *
    (1 + m[0] * 0.22);
  function beam(d: number) {
    g.lines.push({ x, y, x2: 1300, y2: y, t: 0.14, kind: 2 });
    for (let e of g.enemies.items)
      if (Math.abs(e.y - y) < e.r + 20 && e.x > x) g.damage(e, d, y);
    for (let b of g.foes.items)
      if (b.x > x && Math.abs(b.y - y) < 25) b.dead = true;
  }
  if (active > 0 && (g.pulse -= dt) <= 0) {
    g.pulse = 0.14;
    if (id === 6) for (const e of g.enemies.items) g.damage(e, atk * 0.46, e.y);
    if (id === 4 && active < 2.05) {
      const X = (2.05 - active) * 930 - 100;
      for (let b of g.foes.items) b.dead = true;
      for (let e of g.enemies.items)
        if (Math.abs(e.x - X) < 330) {
          g.damage(e, 145 * sd, e.y);
          g.burst(e.x, e.y, "#ff8959", 12);
        }
      g.blasts.push({
        x: X,
        y: y + Math.sin(active * 12) * 132,
        t: 0.44,
        size: 95,
      });
      g.shake = 4;
    }
    if (id === 0) {
      for (let j of [-2, 0, 2]) missile(g, j, 26 * sd);
      if (g.lv >= 8) missile(g, 1, 26 * sd);
    }
    if (id === 1) beam(56 * sd);
    if (id === 3)
      for (let e of g.enemies.items)
        if (e.x < 1300 && !e.dead) arc(g, g, e, 32 * sd);
  }
  if (m[3] && (g.rocket -= dt) < 0) {
    for (let j = 0; j < m[3]; j++) missile(g, j % 2 ? -j : j, 39 * sd);
    if (m[3] >= 2) for (const j of [-2, 2]) missile(g, j, 22 * sd);
    g.rocket = 1.75;
    sound("rocket");
  }
  if (g.ray > 0) {
    g.ray -= dt;
    if (g.ray <= 0) {
      g.ray = -0.8;
      beam(55 * sd);
    }
  } else g.ray = Math.min(0, g.ray + dt);
  if (m[4] && (g.laser -= dt) < 0) {
    beam((m[14] ? 15 : 108) * m[4] * sd);
    g.laser = m[14] ? 0.125 : 2.4;
    if (!m[14]) sound("laser");
  }
  for (let j = 0; j < g.pods.length; j++) {
    const p = g.pods[j],
      a = g.time * 2 + j * 2;
    p.x = x - 45 + 32 * Math.floor(j / 2) + 10 * Math.sin(a);
    p.y =
      y + (j % 2 ? -1 : 1) * (41 + 10 * Math.cos(a) + (active > 0 ? 24 : 0));
  }
  if ((g.fire -= dt) <= 0) {
    g.fire += 1 / (g.rate * (g.stopped ? 1.5 : 1) * (1 + 0.25 * m[2]));
    g.salvo++;
    g.recoil = 0.085;
    sound(
      ["shot", "rail", "blade", "bolt", "void", "rail", "bolt", "bolt"][id],
    );
    function shot(Y: number, a = 0, d = atk, type = id, X = x + 30) {
      g.bullets.add({
        x: X,
        y: Y,
        vx: 930 * (1 + m[31] * 0.1) * Math.cos(a),
        vy: 930 * (1 + m[31] * 0.1) * Math.sin(a),
        type,
        d,
        dead: false,
        pierce:
          +g.has(16) +
          m[14] +
          (m[1] && m[14] ? 1 : 0) +
          (type >= 8 ? 9 : type === 1 ? 8 : type === 5 ? 2 : 0),
        life: 1.65,
        last: undefined,
        bounce: !!m[12] || (id === 2 && q >= 1),
      });
    }
    if (id === 7)
      for (let j = -2; j <= 2; j++) shot(y + j * 17, j * 0.023, atk * 0.62, 10);
    if (id === 5)
      for (let j = -3; j <= 3; j++) shot(y + j * 9, j * 0.064, atk * 0.44, 8);
    if (id === 6) {
      for (let j = -1; j <= 1; j++) shot(y + 22 * j, 0, atk * 0.52, 9);
    }
    for (const p of g.pods) {
      const enemy = target(g, p);
      p.angle = enemy ? Math.atan2(enemy.y - p.y, enemy.x - p.x) : 0;
      if (enemy && id === 7 && g.boost > 0)
        shot(p.y, p.angle, atk * 0.15, 6, p.x);
      if (enemy) shot(p.y, p.angle, atk * (id === 5 ? 0.31 : 0.14), 6, p.x);
    }
    if (!id) {
      shot(y - 10);
      shot(y + 10);
    }
    const n = g.salvo,
      max = g.lv === 30;
    if (id === 0) {
      for (let j of [-1, 1]) {
        if (q >= 1) shot(y + j * 20, 0, atk * 0.57);
        if (q >= 2 && n % 5 === 0) shot(y + j * 28, j * 0.35, atk * 1.1, 6);
        if (q >= 3 && n % 2 === 0) shot(y + j * 45, j * 0.16, atk * 0.66);
        if (q >= 5) shot(y + j * 56, -j * 0.115, atk * 0.48);
      }
      if (q >= 4 && n % 16 === 0) beam(atk * 4);
      if (max && n % 22 === 0) {
        for (let j = -4; j <= 4; j++) shot(y, j * 0.105, atk * 1.2, 5);
        sound("laser");
      }
    }
    if (id === 1) {
      shot(y + (q >= 2 ? (n % 2 ? 14 : -14) : 0), 0, atk * (1 + 0.07 * q));
      if (q >= 3 && n % 3 === 0) beam(atk * 0.9);
      if (q >= 4)
        for (let j of [-1, 1]) shot(y + j * 23, j * 0.073, atk * 0.39, 6);
      if (q >= 5 && n % 5 === 0)
        for (let e of g.enemies.items) {
          g.blasts.push({ x: e.x, y: e.y, t: 0.44, size: 75 });
          g.damage(e, atk * 1.4, e.y);
        }
      if (max && n % 7 === 0) beam(atk * 2.2);
    }
    if (id === 2) {
      if (q >= 3 && n % 2 === 0)
        for (let j of [-1, 1]) shot(y + j * 51, 0, atk * 0.68);
      if (q >= 4 && n % 9 === 0) beam(atk * 3.7);
      if (q >= 5 && n % 12 === 0)
        for (let j = 0; j < 10; j++) shot(y, j * 0.628, atk * 1.5);
      if (max && n % 16 === 0)
        for (let e of g.enemies.items) arc(g, g, e, atk * 3);
    }
    if (id === 4) {
      if (g.awaken > 0) beam(atk * 2.2);
      else {
        shot(y);
        if (q >= 3) shot(y - 22, 0.035, atk * 0.65);
      }
      if (g.awaken > 0 || (q >= 2 && n % 3 === 0)) {
        for (let j = 0; j < (g.awaken > 0 || q >= 5 ? 6 : 2); j++) {
          let a = g.time * 3 + j * 1.047;
          shot(
            y + Math.sin(a) * 61,
            Math.sin(a) * 0.55,
            atk * 0.32,
            6,
            x + Math.cos(a) * 56,
          );
        }
      }
      if (q >= 4 && n % 4 === 0)
        for (let j of [-1, 1]) shot(y, j * 0.18, atk * 0.62);
      if (max && n % 10 === 0) {
        for (let e of g.enemies.items) arc(g, g, e, atk * 1.65);
      }
    }
    if (id === 2)
      for (let k of active > 0 ? [-1, 0, 1] : [0])
        for (let j of [-1, 0, 1])
          shot(y + k * 64, j * 0.125, k ? atk * sd : atk);
    if (id === 3) {
      if (q >= 1) shot(y, 0, atk * 0.43, 7);
      if (q >= 3 && n % 3 === 0) shot(y, 0, atk * 1.2, 5);
      if (q >= 4) for (let j of [-1, 1]) shot(y + j * 35, 0, atk * 0.28, 6);
      if (q >= 5 && n % 6 === 0)
        for (let o of g.enemies.items) arc(g, g, o, atk * (max ? 2.1 : 1.15));
      let e = target(g, g, undefined, 970),
        prev: Pt = g;
      for (let j = 0; e && j < 3 + +g.has(16) + m[14] + (q >= 2 ? 2 : 0); j++) {
        arc(g, prev, e, atk * (j ? 0.56 : 1));
        prev = e;
        e = target(g, e, e, 285);
      }
    }
    for (let j = 1; j <= m[1]; j++)
      for (let k of [-1, 1])
        shot(y + k * 15, j * k * (m[14] ? 0.139 : 0.084), atk * 0.37, 0);
    if (g.lv >= 4) shot(y + 4, 0, atk * 0.45, 0);
    for (let p of g.drones())
      shot(
        p.y,
        m[7] >= 2 ? Math.sin(g.time * 6) * (p.y > y ? 1 : -1) * 0.135 : 0,
        atk * 0.42,
        0,
        p.x,
      );
  }
  for (let b of g.bullets.items) {
    if (id === 2 && q >= 2 && b.type === 2 && b.life < 0.76 && b.vx > 0) {
      b.vx = -870;
      b.last = undefined;
    }
    if (b.type === 3 || b.type === 6) {
      let e = target(g, b);
      if (e) {
        let a = Math.atan2(e.y - b.y, e.x - b.x),
          k = Math.min(1, dt * 9);
        b.vx += (Math.cos(a) * 680 - b.vx) * k;
        b.vy += (Math.sin(a) * 680 - b.vy) * k;
      }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (
      (b.life -= dt) < 0 ||
      b.x > 1350 ||
      b.x < -50 ||
      b.y < -100 ||
      b.y > 820
    )
      b.dead = true;
    for (let e of g.enemies.items) {
      if (
        b.dead ||
        e.dead ||
        b.last === e.uid ||
        e.x > 1330 ||
        Math.abs(e.x - b.x) > e.r + 8 ||
        dist(b, e) > e.r + 8
      )
        continue;
      if (id === 5 && (b.type === 8 || b.type === 6)) {
        e.burn = 1.6;
        if (++e.heat >= 5) {
          e.heat = 0;
          g.blasts.push({ x: e.x, y: e.y, t: 0.44, size: 115 });
          for (const o of g.enemies.items)
            if (dist(o, e) < 140) {
              g.damage(o, atk * 0.7, o.y);
              o.burn = 1.6;
            }
        }
      }
      if (b.type === 3 && m[13])
        for (let side of [-1, 1])
          g.bullets.add({
            ...b,
            life: 0.95,
            last: e.uid,
            type: 6,
            d: b.d * 0.6,
            vy: side * 315,
            vx: 250,
            pierce: 0,
          });
      if (id === 6 && (b.type === 9 || b.type === 6) && ++e.stacks === 8) {
        e.stacks = 0;
        g.blasts.push({ x: e.x, y: e.y, size: 138, t: 0.44 });
        for (const o of g.enemies.items)
          if (o === e || dist(o, e) < 100)
            g.damage(o, atk * (o.boss ? 1.95 : 0.55), o.y);
      }
      if (b.type === 10)
        g.rifts.push({ e, uid: e.uid, t: 0.32, d: b.d * 0.48 });
      g.damage(
        e,
        b.d * (1 + 0.085 * e.stacks),
        b.y,
        b.type === 6 || b.type === 3 ? 1 : 0,
      );
      if (g.impacts.length < 48) g.impacts.push({ x: b.x, y: b.y, t: 0.24 });
      if (b.type === 4 && g.wells.length < 15)
        g.wells.push({ x: b.x, y: b.y, t: q >= 1 ? 0.84 : 0.46 });
      if (b.type === 7) {
        let o = target(g, b, e, 350);
        if (o) arc(g, b, o, b.d);
      }
      if (
        b.type === 8 ||
        m[13] ||
        b.type === 3 ||
        b.type === 4 ||
        (b.type === 1 && q >= 1)
      ) {
        for (let o of g.enemies.items)
          if (o !== e && dist(o, b) < 105 + 20 * m[13] + (id === 4 ? 35 : 0))
            g.damage(o, b.d * (id === 5 ? 0.23 : 0.48), o.y);
        if (b.type === 3) g.burst(b.x, b.y, "#ffae59", 9);
      }
      if (b.bounce) {
        let o = target(g, b, e, 410);
        if (o) arc(g, b, o, b.d * (0.6 + 0.24 * m[12]));
      }
      b.last = e.uid;
      if (b.pierce-- <= 0) b.dead = true;
    }
  }
}
