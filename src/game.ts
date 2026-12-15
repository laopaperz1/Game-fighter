import { data, save } from "./save";
import { stats, mods, combos } from "./data";
import { move, waves } from "./waves";
import { weapons } from "./weapons";
import { sound } from "./audio";
import { Pool, Enemy, Bullet, rnd, clamp, dist, Pt } from "./pool";
import { collect, Run } from "./voyage";
import { paths, myth } from "./data";
export class Game {
  run?: Run;
  rescue = false;
  meter = 0;
  epoch = 0;
  beat = 0;
  cycle = 0;
  ice = 0;
  echo = 0;
  boost = 0;
  bank = 0;
  lastY = 360;
  cursor = 0;
  history: { x: number; y: number; hp: number; shield: number }[] = [];
  rifts: { e: Enemy; uid: number; t: number; d: number }[] = [];
  sources = [0, 0, 0];
  wreck: { x: number; y: number; j: number; t: number }[] = [];
  modules = [0, 0, 0, 0, 0];
  partMax = 1;
  has(i: number) {
    return !!this.run?.bag.includes(i);
  }
  get bossId() {
    return this.run
      ? 11 + (this.run.kind === 6 ? 3 : Math.floor(this.run.step / 6))
      : this.zone;
  }
  get stopped() {
    return this.id === 7 && this.active > 0;
  }
  get endNode() {
    return this.run && this.run.kind < 2;
  }
  get options() {
    return this.has(5) ? 4 : 3;
  }
  get ratio() {
    return this.bossId === 14 ? 0.25 : 0.34;
  }

  enemies = new Pool<Enemy>();
  bullets = new Pool<Bullet>();
  foes = new Pool<
    Pt & { vx: number; vy: number; near?: boolean; dead: boolean }
  >();
  particles = new Pool<
    Pt & { vx: number; vy: number; dead: boolean; t: number; color: string }
  >();
  blasts: (Pt & { t: number; size: number })[] = [];
  drops: (Pt & { id: number; t: number })[] = [];
  lines: (Pt & { x2: number; y2: number; t: number; kind: number })[] = [];
  lanes: { y: number; t: number }[] = [];
  id = data.ship;
  lv = this.id >= 5 ? 30 : data.lv[this.id];
  reborn = false;
  barrier = 0;
  grazes = 0;
  focus = 0;
  freeze = 0;
  hitCooldown = 0;
  ray = 0;
  wall = 0;
  peakDps = 0;
  sample = 0;
  lastTotal = 0;
  rarities: number[] = [];
  refresh = 2;
  bonus = 0;
  get crit() {
    return (
      (this.id === 6 ? 0.17 : 0.05) +
      this.m[11] * 0.12 +
      (this.has(11) ? 0.1 : 0)
    );
  }
  pods = Array.from(
    { length: this.id === 5 ? 4 : this.id === 6 ? 6 : this.id === 7 ? 8 : 0 },
    () => ({ x: 0, y: 0, angle: 0 }),
  );

  revived = false;
  rush = 0;
  charge = 0;
  detonate = false;
  inferno = 0;
  cold = 0;
  numbers: (Pt & { t: number; n: number })[] = [];
  zones: (Pt & { t: number; k: string; r: number })[] = [];
  reward = "";
  unlocked: number[] = [];
  get shielded() {
    return (
      this.zone === 7 &&
      this.boss &&
      this.boss.t % 6 < 2.5 &&
      this.boss.weak <= 0
    );
  }
  get waves() {
    if (this.run) return this.endNode ? 36 + Math.floor(this.run.step / 3) : 8;
    return this.stage >= 9 ? 6 : 12 + this.zone * 3;
  }

  base = stats(this.id, this.lv);
  x = 185;
  y = 360;
  hp = this.base[1];
  shield = this.base[4];
  rate = this.base[2];
  speed = this.base[3];
  m = mods.map(() => 0);
  state = "play";
  offers: number[] = [];
  fire = 0;
  rocket = 0;
  laser = 0;
  pulse = 0;
  active = 0;
  cd = 0;
  inv = 0;
  shake = 0;
  slow = 0;
  red = 0;
  stage: number;
  zone: number;
  round = 0;
  time = 0;
  delay = 0.6;
  wave = 0;
  volley = 0;
  boss?: Enemy;
  warning = 0;
  uid = 0;
  kills = 0;
  combo = 0;
  peak = 0;
  chain = 0;
  score = 0;
  gold = 0;
  core = 0;
  parts = 0;
  xp = 0;
  level = 1;
  msg = "";
  toast = 0;
  win = false;
  get tier() {
    return Math.min(5, Math.floor(this.lv / 5));
  }
  finale = 0;
  trial = false;
  dummy = 0;
  total = 0;
  hits = 0;
  crits = 0;
  energy = 0;
  awaken = 0;
  salvo = 0;
  fuse = 0;
  recoil = 0;
  density = 1;
  repair = 0;
  trail: Pt[] = [];
  wells: (Pt & { t: number })[] = [];
  impacts: (Pt & { t: number })[] = [];
  constructor(
    stage: number,
    trial?: { id: number; lv: number; dummy: number; mods: number[] },
  ) {
    if (stage === 12 && data.run) {
      this.run = data.run;
      const r = this.run;
      trial = { id: r.id, lv: r.lv, mods: r.m, dummy: 0 };
    }
    if (trial) {
      this.trial = true;
      this.id = trial.id;
      this.pods = Array.from(
        {
          length: this.id === 5 ? 4 : this.id === 6 ? 6 : this.id === 7 ? 8 : 0,
        },
        () => ({ x: 0, y: 0, angle: 0 }),
      );
      this.lv = this.id >= 5 ? 30 : trial.lv;
      this.dummy = trial.dummy;
      this.base = stats(this.id, this.lv);
      this.hp = this.base[1];
      this.shield = this.base[4];
      this.rate = this.base[2];
      this.speed = this.base[3];
      this.inv = Infinity;
      this.m = mods.map((_, i) => trial.mods[i] || 0);
      this.delay = 0;
    }
    this.stage = stage;
    this.zone =
      stage === 8 ? 0 : stage >= 9 ? (stage === 11 ? 8 : stage - 1) : stage;
    if (this.run) {
      const r = this.run;
      this.trial = false;
      this.inv = 1;
      this.zone = [5, 6, 7, 9][this.bossId - 11];
      this.base[1] = r.max;
      this.hp = r.hp;
      this.shield = Math.min(this.cap, r.shield);
      this.bonus = r.bonus;
      this.reborn = r.rewound;
      this.rescue = r.spent;
      this.refresh += +this.has(15);
      this.speed *= this.has(10) ? 1.15 : 1;
    }
  }
  get atk() {
    return (
      (this.focus > 0 ? 1.32 : 1) *
      (1 +
        this.bonus +
        (this.has(9) ? 0.55 : 0) +
        (this.has(3) ? 1 - this.hp / this.base[1] : 0) +
        this.m[34] * Math.min(1, this.combo / 50) * 0.12) *
      (this.awaken > 0 ? 1.45 : 1) *
      this.base[0] *
      (1 + this.m[0] * 0.22)
    );
  }
  get cap() {
    return this.base[4] + 32 * this.m[5] + (this.has(14) ? 100 : 0);
  }
  get need() {
    return 6 + this.level * 3;
  }
  get scale() {
    return 1 + this.zone * 0.43 + this.round * 0.62;
  }
  drones() {
    let n = this.m[7] + (this.m[7] && this.m[2] ? 1 : 0);
    return Array.from({ length: n }, (_, i) => ({
      x: this.x - 35 + Math.cos(this.time * 3 + i) * 16,
      y:
        this.y +
        (i % 2 ? -1 : 1) * (53 + Math.floor(i / 2) * 37) +
        Math.sin(this.time * 4 + i) * 9,
    }));
  }
  note(s: string) {
    this.msg = s;
    this.toast = 1.9;
  }
  spawn(id: number, x: number, y: number, boss = false) {
    const elite = id >= 8 && id < 11 && !boss;
    let hp = boss
      ? (3700 + this.zone * 3400) * (1 + this.round * 0.58)
      : [36, 62, 30, 138, 57, 68, 122, 73, 570, 640, 505, 90][id] * this.scale;
    hp *= 1 + Math.max(0, this.lv - 6) ** 1.42 * (boss ? 0.053 : 0.026);
    if (this.run)
      hp *= 1 + this.run.step * 0.075 + (this.run.kind === 1 ? 0.4 : 0);
    if (boss) {
      this.partMax = hp * 0.075;
      this.modules.fill(this.partMax);
    }
    if (this.trial) hp *= this.dummy === 2 ? 4 : 2;
    const traits: string[] = [];
    if (elite) {
      const pool = ["狂暴", "护盾", "分裂", "闪现", "自爆"];
      const count = 1 + Math.floor(rnd(2));
      while (traits.length < count)
        traits.push(...pool.splice(Math.floor(rnd(pool.length)), 1));
    }
    return this.enemies.add({
      traits,
      flash: 2.8,
      heat: 0,
      stacks: 0,
      burn: 0,
      uid: ++this.uid,
      id,
      x,
      y,
      y0: y,
      t: 0,
      dead: false,
      boss,
      elite,
      r: boss ? 109 : elite ? 52 : id === 11 ? 37 : id === 3 ? 36 : 26,
      hp,
      max: hp,
      v:
        [181, 145, 355, 104, 178, 138, 120, 162, 183, 164, 170, 224][id] *
        (1 + Math.min(0.7, this.round * 0.07)),
      transition: 0,
      phase: 1,
      hit: 0,
      fire: boss ? 1.9 : 0.18 + rnd(0.46),
      weak: 0,
      alpha: 1,
    });
  }
  fan(p: Pt, a: number, n: number, spread: number, v: number) {
    for (let i = 0; i < n; i++) {
      let b = a + (i - (n - 1) / 2) * spread,
        s = v * (1 + Math.min(0.7, this.round * 0.06));
      this.foes.add({
        x: p.x,
        y: p.y,
        near: false,
        vx: s * Math.cos(b),
        vy: s * Math.sin(b),
        dead: false,
      });
    }
  }
  burst(x: number, y: number, color: string, n: number) {
    for (
      let i = 0;
      data.particles &&
      i < Math.ceil(n * this.density) &&
      this.particles.items.length < 480;
      i++
    ) {
      let a = rnd(6.283),
        s = 40 + rnd(n > 5 ? 350 : 150);
      this.particles.add({
        x,
        y,
        vx: s * Math.cos(a),
        vy: s * Math.sin(a),
        t: rnd(0.36) + 0.06,
        color,
        dead: false,
      });
    }
  }
  damage(e: Enemy, d: number, y: number, source = 0) {
    if (e.dead || e.x > 1340) return;
    if (e.boss && (e.transition > 0 || e.x > 1110)) return;
    if (e.boss) {
      d *= 1 + this.m[18] * 0.12 + (this.has(19) ? 0.25 : 0);
      const part = [-85, 85, -47, 47, 0].findIndex(
        (v) => Math.abs(e.y + v - y) < 18,
      );
      if (part >= 0 && this.modules[part] > 0) {
        this.modules[part] -= d;
        if (this.modules[part] <= 0) {
          this.wreck.push({ x: e.x - 60, y, j: part, t: 0 });
          this.blasts.push({ x: e.x - 60, y, t: 0.44, size: 105 });
          this.burst(e.x - 60, y, "#ffc675", 36);
          sound("break");
          this.slow = Math.max(this.slow, 0.25);
          this.note(
            ["上翼", "下翼", "炮台", "护盾发生器", "反应炉"][part] + "瓦解",
          );
        }
      }
      if (this.modules[3] <= 0) d *= 1.16;
      if (this.modules[4] <= 0) e.weak = 2;
    }
    if (e.hp < e.max * 0.25) d *= 1 + 0.2 * this.m[24];
    if (e.x - this.x > 600) d *= 1 + 0.1 * this.m[28];
    if (this.id === 7) this.meter = Math.min(100, this.meter + 0.23);
    if (e.boss && this.modules[3] > 0 && this.shielded) d *= 0.2;
    if (e.boss) d *= e.weak > 0 && Math.abs(y - e.y) < 39 ? 2.2 : 0.72;
    if (e.elite && e.traits.includes("护盾") && e.t % 5 < 1.4) d *= 0.32;
    let crit = rnd(1) < this.crit;
    if (crit && this.m[4] && this.m[11] && this.ray === 0) this.ray = 0.01;
    if (
      crit &&
      d > this.atk * 1.6 &&
      this.hitCooldown <= 0 &&
      data.effects === 2
    ) {
      this.freeze = 0.026;
      this.hitCooldown = 0.8;
    }
    const before = e.hp;
    this.hits++;
    if (crit) this.crits++;
    e.hp -= d * (crit ? (this.stopped ? 2.45 : 1.8) + 0.3 * this.m[11] : 1);
    if (crit && data.numbers && data.effects && this.numbers.length < 10) {
      this.numbers.push({
        x: e.x,
        y: e.y - e.r,
        n: Math.round(before - e.hp),
        t: 0.54,
      });
      sound("impact");
    }
    e.hit = 0.065;
    this.burst(e.x - e.r * 0.75, y, crit ? "#ffcc63" : "#b5faff", 3);
    if (
      e.boss &&
      e.phase < (this.bossId === 14 ? 4 : 3) &&
      e.hp <= e.max * (1 - e.phase * this.ratio)
    ) {
      e.hp = e.max * (1 - e.phase * this.ratio);
      e.phase++;
      e.transition = 1.65;
      e.fire = 1.25;
      e.weak = 0;
      this.volley = 2;
      this.shake = 7;
      this.burst(e.x, e.y, "#ff8244", 55);
      this.note("装甲重组 · 阶段 0" + e.phase);
      sound("boom");
    }
    this.sources[source] += before - Math.max(0, e.hp);
    this.total += before - Math.max(0, e.hp);
    if (e.hp > 0) return;
    if (e.boss && this.zone === 8 && !this.revived) {
      this.revived = true;
      e.hp = e.max * 0.35;
      e.transition = 1.2;
      this.note("炎帝复生 · 狂暴");
      return;
    }
    if (this.id === 4 && this.awaken <= 0) {
      this.energy += e.elite ? 40 : 10 + this.tier;
      if (this.energy >= 100) {
        this.energy = 0;
        this.awaken = 5 + 0.45 * this.tier;
        this.shield += 45 + this.tier * 6;
        this.repair = 0.65;
        this.note("吞噬进化 · 龙皇觉醒");
        sound("wyrm");
      }
    }
    this.blasts.push({ x: e.x, y: e.y, t: 0.44, size: e.r * 1.9 });
    e.dead = true;
    this.kills++;
    this.gold += this.m[29] * 3;
    this.cd = Math.max(0, this.cd - this.m[33] * 0.05);
    if (e.elite) this.xp += this.m[30];
    if (this.m[13] >= 2 && !e.boss) {
      this.blasts.push({ x: e.x, y: e.y, t: 0.44, size: 155 });
      for (const o of this.enemies.items)
        if (!o.dead && dist(o, e) < (this.m[13] === 3 ? 205 : 115))
          this.damage(o, this.atk * 1.2, o.y, 2);
    }
    this.combo++;
    if ([30, 50, 100, 200].includes(this.combo)) {
      this.note(
        ["突袭", "制霸", "超神", "无双"][
          [30, 50, 100, 200].indexOf(this.combo)
        ] +
          " · " +
          this.combo +
          " 连击",
      );
      sound("upgrade");
      this.burst(e.x, e.y, "#ffd87b", this.combo / 2);
    }
    if (e.elite) {
      this.gold += 30 * e.traits.length;
      if (e.traits.includes("分裂"))
        for (const j of [-1, 1])
          this.spawn(2, e.x + 65, clamp(e.y + 65 * j, 80, 640));
      if (e.traits.includes("自爆"))
        this.zones.push({ x: e.x, y: e.y, t: 0.9, k: "blast", r: 148 });
    }
    this.chain = 3.5;
    this.peak = Math.max(this.peak, this.combo);
    this.score += Math.round(
      (e.boss ? 3000 : e.elite ? 600 : 100) *
        (1 + Math.min(50, this.combo) * 0.03),
    );
    this.burst(e.x, e.y, "#ff9941", e.boss ? 130 : e.elite ? 65 : 23);
    this.burst(e.x, e.y, "#fff4cc", 11);
    this.shake = e.boss ? 15 : e.elite ? 6 : 2;
    sound("boom");
    this.gold += e.boss ? 350 : e.elite ? 75 : 9;
    this.xp += e.elite ? 4 : 1;
    if (e.elite || e.boss) {
      this.core += e.boss ? 5 : 1;
      this.parts += e.boss ? 6 : 1;
    }
    if (!e.boss)
      this.drops.push({
        x: e.x,
        y: e.y,
        id: rnd(1) < 0.105 || e.elite ? Math.floor(rnd(12)) : -1,
        t: 0,
      });
  }
  hurt(n: number) {
    if (this.inv > 0) return;
    n *=
      (this.has(2) ? 1.15 : 1) *
      (this.has(17) ? 0.84 : 1) *
      (1 - 0.06 * this.m[20]);
    if (n >= this.hp + this.shield) {
      if (this.id === 7 && !this.reborn) {
        this.reborn = true;
        const h = this.history[this.cursor] || this.history[0];
        if (h) Object.assign(this, h);
        else this.hp = this.base[1];
        this.inv = 2;
        for (const b of this.foes.items) if (dist(this, b) < 350) b.dead = true;
        this.note("逆转未来");
        return;
      }
      if (this.has(0) && !this.rescue && !(this.id === 5 && !this.reborn)) {
        this.rescue = true;
        this.hp = this.base[1];
        this.inv = 3;
        this.note("凤凰之心");
        return;
      }
    }
    if (this.id === 6 && this.barrier <= 0 && n >= this.hp + this.shield) {
      this.barrier = 12;
      this.inv = 1.4;
      this.note("虚空屏障");
      this.repair = 0.75;
      return;
    }
    const old = this.shield;
    this.shield = Math.max(0, old - n);
    this.hp = Math.max(0, this.hp - Math.max(0, n - old));
    this.inv = 1.05 + 0.14 * this.m[32];
    if (!this.hp && this.id === 5 && !this.reborn) {
      this.reborn = true;
      this.hp = this.base[1];
      this.shield = this.cap;
      this.inv = 3;
      this.note("浴火重生");
      this.foes.items.length = 0;
      this.blasts.push({ x: this.x, y: this.y, t: 0.44, size: 1250 });
      for (const e of this.enemies.items) this.damage(e, this.atk * 22, e.y);
    }
    this.shake = 10;
    this.red = 0.34;
    this.combo = 0;
    sound(old && !this.shield ? "break" : "boom");
    this.burst(this.x, this.y, old ? "#54cfff" : "#ff6933", 22);
    if (old && !this.shield) {
      this.repair = 0.8;
      this.note("护盾破碎");
      this.burst(this.x, this.y, "#67ebff", 52);
    }
  }
  gain(i: number) {
    if (this.state === "pick") {
      const rarity = this.rarities[this.offers.indexOf(i)] || 0;
      this.bonus += [0, 0.04, 0.09, 0.16][rarity];
      this.state = "play";
      this.offers = [];
    }
    sound("loot");
    if (i < 0) {
      this.gold += 7;
      return;
    }
    if (i === 10 && this.m[i]) {
      this.gold += 35;
      return;
    }
    if (![6, 8, 9].includes(i) && this.m[i] >= 3) {
      this.gold += 35;
      this.note("强化已满 · 金币 +35");
      return;
    }
    this.m[i]++;
    if (i === 6 && this.has(8))
      this.shield = Math.min(
        this.cap,
        this.shield + Math.max(0, this.hp - this.base[1] * 0.55),
      );
    if (i === 5) {
      this.shield = this.cap;
      this.repair = 0.55;
    }
    if (i === 6)
      this.hp = Math.min(this.base[1], this.hp + this.base[1] * 0.45);
    if (i === 8) this.slow = 7;
    if (i === 9) {
      for (let b of this.foes.items) b.dead = true;
      for (let e of this.enemies.items) this.damage(e, 290, e.y);
      this.shake = 12;
    }
    const c = combos.find(
      ([a, b]) => (i === a || i === b) && this.m[a] && this.m[b],
    );
    const fusion = myth.find(
      ([a, b]) => (i === a || i === b) && this.m[a] >= 3 && this.m[b] >= 3,
    );
    if (fusion || (paths[i] && this.m[i] > 1)) {
      sound("upgrade");
      this.burst(this.x, this.y, "#ffdb64", 76);
      return this.note(
        fusion
          ? "神话融合 · " + fusion[2]
          : "进化 · " + paths[i][this.m[i] - 2],
      );
    }
    this.note(c ? "联动激活 · " + c[2] : mods[i][0]);
  }
  finish(win: boolean) {
    if (this.trial || this.state === "result") return;
    this.win = win;
    this.state = "result";
    if (this.run) return collect(this.run, win, this);
    if (win && this.stage >= 9) {
      const i = this.stage - 9,
        first = !data.wins[i]++;
      this.gold += (i === 2 ? 4200 : 1500) + (first ? 3000 : 0);
      this.parts += 8 + i * 6;
      this.core += 10 + i * 8 + (first ? 20 : 0);
      if (first) this.reward = "首通 +3000 金币 +20 核心　";
      for (let j = 0; j < 2; j++)
        if (i === 2 || j === i) {
          const count =
            i === 2 ? 8 + Math.floor(rnd(8)) : 5 + Math.floor(rnd(6));
          this.reward += ["神凰", "神裁"][j] + "碎片 +" + count + "　";
          if (data.shards[j] < 100 && data.shards[j] + count >= 100)
            this.unlocked.push(j + 5);
          data.shards[j] = Math.min(100, data.shards[j] + count);
        }
    }
    if (win && this.stage >= 5 && this.stage < 8) {
      this.gold += this.stage * 180;
      this.core += this.stage;
    }
    if (win && this.stage < 8)
      data.clear = Math.max(data.clear, this.stage + 1);
    data.gold += this.gold;
    data.core += this.core;
    data.parts += this.parts;
    data.best[this.stage] = Math.max(data.best[this.stage], this.score);
    save();
  }
  tick(dt: number, dx: number, dy: number) {
    if (this.state !== "play") return;
    if (this.hp <= 0 && !this.trial) return this.finish(false);
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.hitCooldown -= dt;
    this.barrier -= dt;
    this.focus -= dt;
    if (this.m[5] && this.m[6] && (this.wall -= dt) <= 0) {
      this.shield = Math.min(this.cap, this.shield + 24);
      this.wall = 4;
    }
    if ((this.sample += dt) >= 1) {
      this.sample -= 1;
      this.peakDps = Math.max(this.peakDps, this.total - this.lastTotal);
      this.lastTotal = this.total;
    }
    if (this.finale > 0) {
      if (this.finale > 1) dt *= 0.48;
      this.finale -= dt;
      this.time += dt;
      this.shake = this.finale * 8;
      if (this.finale <= 0) return this.finish(true);
      if (Math.floor(this.finale * 7) !== Math.floor((this.finale + dt) * 7)) {
        const x = this.boss!.x + rnd(180) - 90,
          y = this.boss!.y + rnd(150) - 75;
        this.blasts.push({ x, y, t: 0.44, size: 65 + rnd(90) });
        this.burst(x, y, "#ffbf73", 38);
        sound("boom");
      }
      this.blasts = this.blasts.filter((o) => (o.t -= dt) > 0);
      for (let p of this.particles.items) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if ((p.t -= dt) < 0) p.dead = true;
      }
      this.particles.sweep();
      return;
    }
    this.time += dt;
    this.wreck = this.wreck.filter((w) => (w.t += dt) < 1);
    this.numbers = this.numbers.filter((p) => (p.t -= dt) > 0);
    this.bank +=
      (clamp((this.y - this.lastY) * 0.15, -1, 1) - this.bank) * 0.12;
    this.lastY = this.y;
    if (this.id === 7) {
      const h = (this.history[this.cursor] ??= {
        x: 0,
        y: 0,
        hp: 0,
        shield: 0,
      });
      h.x = this.x;
      h.y = this.y;
      h.hp = this.hp;
      h.shield = this.shield;
      this.cursor = (this.cursor + 1) % 360;
    }
    this.charge -= dt;
    this.cold -= dt;
    this.recoil -= dt;
    this.awaken -= dt;
    this.repair -= dt;
    this.impacts = this.impacts.filter((p) => (p.t -= dt) > 0);
    this.wells = this.wells.filter((p) => {
      for (let e of this.enemies.items)
        if (!this.stopped && !e.elite && !e.boss && dist(e, p) < 145) {
          e.y0 += (p.y - e.y) * dt * 3;
          e.x += (p.x - e.x) * dt * 2;
        }
      return (p.t -= dt) > 0;
    });
    if (this.trial && this.boss?.dead) {
      this.boss = undefined;
      this.lanes = [];
    }

    this.inv -= dt;
    this.red -= dt;
    this.shake = Math.max(0, this.shake - dt * 29);
    this.toast -= dt;
    this.slow -= dt;
    this.cd = Math.max(0, this.cd - dt);
    this.active -= dt;
    if ((this.chain -= dt) < 0) this.combo = 0;
    this.x = clamp(
      this.x +
        dx *
          (this.cold > 0 ? 0.48 : 1) *
          this.speed *
          (1 + 0.08 * this.m[19]) *
          dt,
      45,
      1220,
    );
    this.y = clamp(
      this.y +
        dy *
          (this.cold > 0 ? 0.48 : 1) *
          this.speed *
          (1 + 0.08 * this.m[19]) *
          dt,
      65,
      665,
    );
    const slow =
        this.charge > 0 ||
        (this.id === 6 && this.active > 0) ||
        this.slow > 0 ||
        (this.id === 3 && this.active > 0),
      ed = dt * (slow ? 0.42 : 1);
    if (this.trial) {
      if ((this.delay -= ed) <= 0) {
        if (this.dummy === 2 && !this.boss)
          this.boss = this.spawn(this.zone, 1150, 360, true);
        if (this.dummy === 1) this.spawn(8 + (this.wave % 3), 1240, 360);
        if (!this.dummy)
          for (let j = -1; j <= 1; j++)
            this.spawn(this.wave % 8, 1210, 360 + j * 145);
        this.wave++;
        this.delay = [1.8, 3, 1][this.dummy];
      }
    } else if (!this.boss && (this.delay -= ed) <= 0) {
      if (this.wave < this.waves) {
        waves(this);
        if (this.run?.kind === 1 && this.wave % 4 === 0)
          this.spawn(8 + (this.wave % 3), 1280, 260);
      } else if (this.endNode) {
        if (!this.enemies.items.length) return this.finish(true);
      } else if (!this.warning) {
        this.warning = 2.25;
        this.delay = 2.25;
        sound("boss");
        this.foes.items.forEach((b) => (b.dead = true));
      } else {
        this.boss = this.spawn(this.zone, 1410, 360, true);
        this.warning = 0;
      }
    }
    move(this, this.stopped ? dt * 0.16 : ed);
    weapons(this, dt);
    for (let b of this.foes.items) {
      if (this.stopped) continue;
      const step = ed * (this.has(18) ? 0.82 : 1);
      b.x += b.vx * step;
      b.y += b.vy * step;
      const gap = dist(b, this);
      if (
        !b.dead &&
        !b.near &&
        gap >= 17 &&
        gap < 35 &&
        (b.x - this.x) * b.vx + (b.y - this.y) * b.vy > 0 &&
        this.inv <= 0
      ) {
        b.near = true;
        this.grazes++;
        this.boost = 2;
        this.meter = Math.min(100, this.meter + 6);
        this.shield = Math.min(this.cap, this.shield + this.m[26] * 3);
        if (this.grazes % 6 === 0) {
          this.focus = 4;
          this.slow = Math.max(this.slow, 2);
          this.note("完美闪避 · 超频");
        }
      }
      if (!b.dead && gap < 17) {
        this.hurt(17 + this.zone * 2);
        b.dead = true;
      }
      if (b.x < -25 || b.x > 1350 || b.y < -25 || b.y > 745) b.dead = true;
    }
    for (let p of this.particles.items) {
      p.vx *= 1 - dt * 1.8;
      p.vy *= 1 - dt * 1.8;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if ((p.t -= dt) < 0) p.dead = true;
    }
    for (let p of [this.particles, this.enemies, this.foes, this.bullets])
      p.sweep();
    this.blasts = this.blasts.filter((o) => (o.t -= dt) > 0);
    this.lines = this.lines.filter((l) => (l.t -= dt) > 0);
    this.drops = this.drops.filter((o) => {
      if (this.trial) return false;
      o.t += dt;
      let d = dist(this, o);
      if (d < 42) {
        this.gain(o.id);
        return false;
      }
      if (this.has(6) || this.m[10] || d < (o.id < 0 ? 215 : 135)) {
        o.x += ((this.x - o.x) / d) * 740 * dt;
        o.y += ((this.y - o.y) / d) * 740 * dt;
      } else o.x -= dt * 182;
      return o.x > -40 && o.t < 12;
    });
    if (this.trial) {
      this.drops.length = 0;
      return;
    }
    if (this.hp <= 0) return this.finish(false);
    if (this.boss?.dead) {
      this.zones = [];
      if (this.stage === 11 && this.rush < 2) {
        this.zone = 8 + ++this.rush;
        this.boss = undefined;
        this.volley = 0;
        this.foes.items.length = 0;
        this.lanes = [];
        this.shield = this.cap;
        this.delay = 1;
        return;
      }
      if (this.stage !== 8) {
        this.finale = 1.28;
        this.foes.items.length =
          this.lanes.length =
          this.lines.length =
          this.bullets.items.length =
            0;
        this.active = 0;
        return;
      }
      this.round++;
      this.zone = this.round % 8;
      this.wave = this.volley = 0;
      this.boss = undefined;
      this.delay = 2;
      this.lanes = [];
      this.foes.items.length = 0;
      this.note("第 " + (this.round + 1) + " 轮");
      this.shield = this.cap;
    }
    if (this.xp >= this.need && !this.warning) {
      this.xp -= this.need;
      this.level++;
      this.state = "pick";
      this.roll();
    }
  }
  roll() {
    this.offers = [];
    this.rarities = Array.from({ length: this.options }, () => {
      const r = rnd(100);
      return r < 55 ? 0 : r < 85 ? 1 : r < 97 ? 2 : 3;
    });
    if (this.run?.kind === 1) this.rarities[0] = Math.max(2, this.rarities[0]);
    let options = this.m
      .map((v, i) => i)
      .filter(
        (i) =>
          ![8, 9].includes(i) &&
          this.m[i] < (i === 10 ? 1 : 3) &&
          (!paths[i] ||
            this.m[i] < 2 ||
            this.m.some((v, j) => j !== i && paths[j] && v > 0)) &&
          (i !== 6 || this.hp < this.base[1]),
      );
    const evolving = options.filter((i) => paths[i] && this.m[i]);
    if (evolving.length && this.run) {
      const id = evolving[Math.floor(rnd(evolving.length))];
      this.offers.push(id);
      options.splice(options.indexOf(id), 1);
    }
    while (this.offers.length < this.options && options.length)
      this.offers.push(...options.splice(Math.floor(rnd(options.length)), 1));
    for (let i of [6, 8, 9, 0])
      if (this.offers.length < this.options && !this.offers.includes(i))
        this.offers.push(i);
  }
}
