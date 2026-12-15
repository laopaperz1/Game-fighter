import { Game } from "./src/game";
import { data, parse } from "./src/save";
import { voyage, visit, valid, collect } from "./src/voyage";
import { skill } from "./src/weapons";
import { epoch } from "./src/epoch";
import { myth } from "./src/data";
function check(ok: boolean, msg: string) {
  if (!ok) throw Error(msg);
}
let seed = 4758;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const maps = new Set();
for (let i = 0; i < 100; i++) {
  let r = voyage(0, 30);
  maps.add(JSON.stringify(r.route));
  check(
    valid(r) && r.route.filter((row) => row.includes(7)).length === 3,
    "map",
  );
  r.kind = 3;
  r.event = i % 15;
  r.m[2] = 1;
  visit(r, i % 2);
  check(valid(r), "event");
}
check(maps.size > 90, "variety");
data.ship = 5;
data.shards = [100, 100];
data.clear = 8;
data.run = voyage(5, 30);
let seconds = 0;
for (let n = 0; n < 18; n++) {
  const r = data.run!;
  r.kind = r.route[n].includes(7)
    ? 7
    : r.route[n].includes(6)
      ? 6
      : Math.min(...r.route[n]);
  if (r.kind >= 2 && r.kind <= 5) {
    visit(r, r.kind === 3 ? 1 : 0);
    continue;
  }
  let g = new Game(12);
  while (g.state !== "result" && g.time < 260) {
    if (g.state === "pick")
      g.gain(
        g.offers.find((i) => [5, 2, 0, 15, 16, 3, 17, 21, 11].includes(i)) ??
          g.offers[0],
      );
    let e = g.boss || g.enemies.items.find((e) => e.x > 190);
    if (e) skill(g);
    g.tick(1 / 60, 0, e ? Math.sign(e.y - g.y) : 0);
  }
  seconds = n === 17 ? g.time : seconds + g.time;
  console.log(n, g.win, Math.round(g.time), g.hp, g.reward);
  check(g.win, "voyage");
  const gold = data.gold,
    dragon = data.dragon;
  g.finish(true);
  check(data.gold === gold && data.dragon === dragon, "double pay");
  data.run = parse(JSON.stringify(data)).run;
}
check(!data.run && data.clears === 1 && data.dragon >= 45, "completion");
console.log("seconds", seconds);
data.run = voyage(6, 30);
data.run.kind = 6;
const h = new Game(12);
h.boss = h.spawn(h.zone, 1040, 360, true);
for (let i = 0; i < 4; i++) {
  h.boss.transition = 0;
  h.damage(h.boss, 1e8, 360);
}
check(h.boss.dead && h.boss.phase === 4, "hidden");
const old = data.dragon;
h.finish(true);
check(data.dragon - old >= 10 && data.dragon - old <= 15, "secret");
const u = new Game(0);
for (const [a, b, name] of myth) {
  for (const i of [a, b]) while (u.m[i] < 3) u.gain(i);
  check(u.msg.includes(name), name);
}
u.spawn(0, 600, 350);
u.tick(1 / 120, 0, 0);
data.ship = 7;
const s = new Game(1);
for (let i = 0; i < 365; i++) s.tick(1 / 120, 1, 0);
s.hurt(1e6);
check(s.reborn && s.x < 300, "rewind");
s.meter = 100;
epoch(s);
check(s.meter === 0 && s.epoch > 0, "epoch");
console.log(
  "100 routes, events, resume, duplicate claim, hidden boss, four fusions and rewind passed",
);
check(seconds >= 900 && seconds <= 1500, "duration");
const armor = new Game(5);
const boss = armor.spawn(5, 1030, 360, true);
armor.damage(boss, armor.partMax + 1, 275);
check(
  armor.modules[0] <= 0 &&
    armor.modules.slice(1).every((v) => v === armor.partMax) &&
    armor.wreck.length === 1,
  "separate armor",
);
const stop = new Game(0);
let enemy = stop.spawn(1, 950, 360);
stop.fan(enemy, Math.PI, 1, 0.1, 225);
let shot = stop.foes.items[0],
  sx = shot.x;
skill(stop);
for (let n = 0; n < 12; n++) stop.tick(1 / 120, 0, 0);
check(stop.stopped && shot.x === sx && enemy.x === 950, "time stop");
data.run = voyage(5, 30);
const v = data.run;
v.bag = [5, 8, 9];
v.kind = 1;
const elite = new Game(12);
elite.roll();
check(elite.offers.length === 4 && elite.rarities[0] >= 2, "elite and dice");
v.bank = 200;
const original = data.gold;
collect(v, false);
collect(v, false);
check(data.gold === original + 100 && !data.run, "evacuate once");
const damaged = voyage(5, 30);
damaged.route[0] = [7];
check(
  parse(JSON.stringify({ ...data, ship: 5, run: damaged })).run === null,
  "bad map",
);
console.log(
  "Armor, time stop, dice, elite, evacuation and malformed route passed",
);
