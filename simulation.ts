let seed = 1785;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
import { Game } from "./src/game";
import { data } from "./src/save";
import { skill } from "./src/weapons";
for (let i = 0; i < 5; i++)
  for (let s = 0; s < 5; s++) {
    data.ship = i;
    data.lv[i] = 1 + s * 2;
    let g = new Game(s),
      bt = 0;
    while (g.state !== "result" && g.time < 160) {
      let target = g.enemies.items
        .filter((e) => e.x > 180 && e.x < 1270)
        .sort((a, b) => a.x - b.x)[0];
      if (g.state === "pick") g.gain(g.offers[0]);
      if (g.boss && !bt) bt = g.time;
      if (target && g.time > 4) skill(g);
      g.tick(1 / 120, 0, target ? Math.sign(target.y - g.y) : 0);
    }
    check(g.win);
    console.log(
      i,
      s,
      g.win,
      Math.round(g.time),
      bt ? Math.round(g.time - bt) : "-",
      g.kills,
      g.level,
      Math.round(g.hp),
      g.gold,
    );
  }
function check(v: boolean) {
  if (!v) throw Error("Regression");
}
let g = new Game(8);
g.inv = 300;
while (!g.round && g.time < 180) {
  if (g.state === "pick") g.gain(g.offers[0]);
  skill(g);
  g.tick(1 / 120, 0, 0);
}
check(g.round === 1 && g.state !== "result" && g.zone === 1);
g.inv = 0;
g.shield = 0;
g.hp = 1;
g.hurt(30);
g.tick(1 / 120, 0, 0);
check(g.state === "result" && !g.win && data.clear <= 5);
const total = data.gold;
g.finish(false);
check(total === data.gold);
import { parse } from "./src/save";
check(parse(JSON.stringify(data)).gold === total);
let rejected = false;
try {
  parse(JSON.stringify({ ...data, clear: 9 }));
} catch {
  rejected = true;
}
check(rejected);
console.log("Endless rollover, death, settlement and save validation passed");
for (const s of [5, 6, 7, 9, 10, 11]) {
  data.ship = s % 2 ? 5 : 6;
  const a = new Game(s);
  while (a.state !== "result" && a.time < 330) {
    if (a.state === "pick") a.gain(a.offers[0]);
    const e = a.boss || a.enemies.items.find((o) => o.x > 200);
    if (e) skill(a);
    a.tick(1 / 60, 0, e ? Math.sign(e.y - a.y) : 0);
  }
  check(a.win);
  console.log(s, a.win, a.time, a.hp, a.reward);
}
data.ship = 0;
data.lv[0] = 30;
for (let stage of [9, 10]) {
  const raid = new Game(stage);
  while (raid.time < 240 && raid.state !== "result") {
    if (raid.state === "pick")
      raid.gain(
        [5, 0, 2, 11, 7, 6].find((i) => raid.offers.includes(i)) ??
          raid.offers[0],
      );
    const target = raid.boss || raid.enemies.items[0];
    if (target) skill(raid);
    // Look ahead for slow rain and telegraphed lanes before aligning with a target.
    let best = Infinity,
      move = 0,
      strafe = 0;
    for (const dx of [0, -0.5, 0.5])
      for (const dy of [0, -0.5, 0.5, 1, -1]) {
        let cost = 0;
        for (const t of [0.04, 0.1, 0.18]) {
          const x = raid.x + dx * t * raid.speed,
            y = raid.y + dy * t * raid.speed;
          cost += Math.abs((target?.y ?? 360) - y) + 0.6 * Math.abs(230 - x);
          if (x < 60 || x > 440 || y < 70 || y > 650) cost += 800;
          if (raid.inv < t) {
            for (const b of raid.foes.items)
              if (
                (b.x + b.vx * t - x) ** 2 + (b.y + b.vy * t - y) ** 2 <
                34 ** 2
              )
                cost += 800;
            for (const p of raid.zones)
              if (p.t < 0.4 && Math.abs(y - p.y) < p.r + 28) cost += 500;
            for (const p of raid.lanes)
              if (p.t < 0.35 && Math.abs(y - p.y) < 54) cost += 650;
          }
        }
        if (cost < best) {
          best = cost;
          move = dy;
          strafe = dx;
        }
      }
    raid.tick(1 / 120, strafe, move);
  }
  check(raid.win);
  console.log("Falcon", stage, raid.win, raid.time, raid.reward);
}
data.shards = [99, 99];
const finale = new Game(11);
finale.finish(true);
finale.finish(true);
check(finale.unlocked.length === 2 && data.shards.every((n) => n === 100));
data.ship = 5;
check(parse(JSON.stringify(data)).ship === 5);
const phoenix = new Game(0);
phoenix.hurt(10000);
check(phoenix.hp > 0);
phoenix.inv = 0;
phoenix.hurt(10000);
check(!phoenix.hp);
console.log("Legend unlock, save and one-time revival passed");
check(phoenix.reborn);
data.ship = 6;
const voidShip = new Game(1);
voidShip.hurt(10000);
check(voidShip.hp === voidShip.base[1] && voidShip.barrier === 12);
voidShip.inv = 0;
voidShip.hurt(10000);
check(voidShip.hp === 0);
data.ship = 0;
const practice = new Game(0);
practice.gain(5);
practice.gain(6);
practice.shield = 0;
practice.tick(1 / 120, 0, 0);
check(practice.shield === 24);
for (let i = 0; i < 6; i++)
  practice.fan({ x: practice.x - 5, y: practice.y + 25 }, Math.PI, 1, 0, 180);
practice.tick(1 / 120, 0, 0);
check(practice.grazes === 6 && practice.focus > 0);
practice.tick(1 / 120, 0, 0);
check(practice.grazes === 6);
practice.state = "pick";
practice.roll();
practice.rarities[0] = 3;
practice.gain(practice.offers[0]);
check(practice.bonus === 0.16);
const legacy = JSON.stringify({
  ...data,
  ship: 0,
  lv: [30, 0, 0, 0, 1],
  clear: 5,
  best: [22, 1, 2, 3, 4, 987],
  effects: undefined,
  numbers: undefined,
  cinematic: undefined,
  particles: undefined,
  shards: undefined,
  wins: undefined,
});
check(parse(legacy).best[8] === 987);
check(
  parse(JSON.stringify({ ...data, shards: [88, 77], wins: [6, 7, 8] }))
    .shards[1] === 77,
);
console.log(
  "Barrier cooldown, shield fusion, grazing, mythic and legacy saves passed",
);
