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
let g = new Game(5);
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
  parse(JSON.stringify({ ...data, clear: 6 }));
} catch {
  rejected = true;
}
check(rejected);
console.log("Endless rollover, death, settlement and save validation passed");
