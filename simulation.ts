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
    if (raid.state === "pick") raid.gain(raid.offers[0]);
    const target = raid.boss || raid.enemies.items[0];
    if (target) skill(raid);
    const danger = raid.zones.find(
      (p) => p.k === "lava" && Math.abs(p.y - raid.y) < 140,
    );
    raid.tick(
      1 / 120,
      0,
      danger
        ? danger.y > 350
          ? -1
          : 1
        : target
          ? Math.sign(target.y - raid.y)
          : 0,
    );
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
