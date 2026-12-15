import { epoch } from "./src/epoch";
import { Game } from "./src/game";
import { skill, weapons } from "./src/weapons";
import { ships } from "./src/data";
// Equal time on a stationary armored core and a five-target formation.
export function benchmark(id: number, formation: boolean, lv = 30) {
  const g = new Game(4, { lv, id, mods: Array(15).fill(0), dummy: 0 });
  for (const offset of formation ? [-2, -1, 0, 1, 2] : [0]) {
    const e = g.spawn(
      formation ? 3 : 4,
      850 + Math.abs(offset) * 70,
      360 + offset * 68,
      !formation,
    );
    e.hp = e.max = 1e10;
    if (e.boss) g.modules.fill((g.partMax = e.max * 0.075));
  }
  const dt = 1 / 120;
  for (let i = 0; i < 36 * 120; i++) {
    g.time += dt;
    g.cd -= dt;
    g.active -= dt;
    skill(g);
    epoch(g);
    weapons(g, dt);
    g.bullets.sweep();
  }
  return Math.round(g.total / 36);
}
let seed = 75;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const values = ships.map(({ name }, i) => {
  let core = benchmark(i, false),
    fleet = benchmark(i, true);
  console.log(name, core, fleet);
  return (core + fleet) / 2;
});
const mean = values.slice(0, 5).reduce((a, b) => a + b) / 5;
console.log("Ratio", values[5] / mean, values[6] / mean);
for (const score of values.slice(5, 7))
  if (score / mean < 1.5 || score / mean > 1.8)
    throw Error("Legend balance outside target");
console.log("Dragon", (values[7] * 2) / (values[5] + values[6]));
const ratio = (values[7] * 2) / (values[5] + values[6]);
if (ratio < 1.2 || ratio > 1.35) throw Error("Dragon balance outside target");
