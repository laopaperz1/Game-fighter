import { mods, stats } from "./data";
export const relics = [
  "凤凰之心|额外复活一次",
  "时间沙漏|技能冷却 −25%",
  "贪婪核心|星币 +50% · 承伤 +15%",
  "狂战引擎|损血提高火力",
  "星辰罗盘|提高秘境概率",
  "幸运骰子|强化四选一",
  "引力装置|全场吸附",
  "双生核心|25% 概率技能连发",
  "能量转换器|治疗溢出转盾",
  "神之契约|火力 +55% · 装甲 −25%",
  "银翼|航速 +15%",
  "雷眼|暴击 +10%",
  "圣杯|过站回血 12%",
  "金库|每站 +35 星币",
  "堡垒|护盾上限 +100",
  "回声|每战额外刷新",
  "裂光|额外贯穿",
  "钛骨|减伤 16%",
  "时针|敌弹减速 12%",
  "王冠|对首领增伤 25%",
].map((s) => s.split("|"));
export const symbols = "♥⌛◆⚙✧⚄◎♊♨✝➤ϟ♜▣⬡♻⚔⚓◴♛".split("");
export const grades = [
  3, 2, 1, 1, 0, 3, 0, 3, 1, 3, 0, 1, 2, 0, 1, 0, 2, 2, 1, 2,
];
export const events = [
  "失落舰队|救援 · 获得僚机|回收 · 120 星币",
  "黑洞交易|上限 −15% 火力 +32%|放弃 · 修复 20%",
  "神秘信号|追踪 · 秘境或遗物|收集 · 80 星币",
  "远古祭坛|献祭一项强化换遗物|回收 · 90 星币",
  "逃生舱|救援 · 护盾强化|拆解 · 75 星币",
  "辐射带|强穿 · 损血 20% 换遗物|绕行 · 修复 15%",
  "冰封档案|提取冰弹|提取雷电",
  "海盗契约|支付 60 换遗物|拒绝 · 加强导弹",
  "碎星工坊|强化爆炸|强化贯穿",
  "时空裂口|进入隐藏区域|修复 30%",
  "科研船|研究黑洞|研究激光",
  "漂流矿井|开采 · 160 星币|护航 · 火力 +8%",
  "月面基地|护盾充能|恢复装甲 40%",
  "折跃故障|损血 10% 换 180 星币|安全重启 · 50 星币",
  "古神遗言|上限 −10% 换遗物|学习暴击",
].map((s) => s.split("|"));
export const nodes = [
  "战斗",
  "精英",
  "商店",
  "事件",
  "维修",
  "宝藏",
  "隐藏区域",
  "星域首领",
];
export const sectors = ["潮汐裂谷", "炽翼圣堂", "时序尽头", "宇宙之眼"];
export const pick = (n: number) => Math.floor(Math.random() * n);
export function voyage(id: number, lv: number) {
  const [, hp, , , shield] = stats(id, lv);
  return {
    id,
    lv,
    hp,
    max: hp,
    shield,
    step: 0,
    cash: 120,
    bank: 0,
    bonus: 0,
    kind: -1,
    event: 0,
    secret: false,
    spent: false,
    rewound: false,
    kills: 0,
    time: 0,
    damage: 0,
    rank: 0,
    m: mods.map(() => 0),
    bag: [] as number[],
    route: Array.from({ length: 18 }, (_, i) =>
      i % 6 === 5
        ? [7]
        : i % 6 === 1
          ? [3, 2 + pick(2) * 2]
          : i % 6 === 4
            ? [4, pick(2) ? 5 : 2]
            : pick(2)
              ? [0, 1]
              : [1, 0],
    ),
    log: "启航",
  };
}
export type Run = ReturnType<typeof voyage>;
export function valid(r: Run) {
  return (
    r &&
    [
      r.hp,
      r.max,
      r.shield,
      r.cash,
      r.bank,
      r.bonus,
      r.time,
      r.damage,
      r.kills,
      r.rank,
    ].every((v) => Number.isFinite(v) && v >= 0 && v < 1e12) &&
    r.hp > 0 &&
    r.max >= r.hp &&
    Number.isInteger(r.step) &&
    r.step >= 0 &&
    r.step < 18 &&
    Number.isInteger(r.id) &&
    r.id >= 0 &&
    r.id < 8 &&
    Number.isInteger(r.lv) &&
    r.lv > 0 &&
    r.lv <= 30 &&
    Array.isArray(r.route) &&
    r.route.length === 18 &&
    typeof r.log === "string" &&
    !/[<>&]/.test(r.log) &&
    r.log.length < 100 &&
    [r.secret, r.spent, r.rewound].every((v) => typeof v === "boolean") &&
    r.route.every(
      (row, i) =>
        Array.isArray(row) &&
        row.length === (i % 6 === 5 ? 1 : 2) &&
        row.every((n) =>
          [[0, 1], [2, 3, 4], [0, 1], [0, 1, 6], [2, 4, 5], [7]][
            i % 6
          ].includes(n),
        ),
    ) &&
    new Set(Array.isArray(r.bag) ? r.bag : []).size === r.bag?.length &&
    Array.isArray(r.bag) &&
    r.bag.every((n) => !!relics[n] && Number.isInteger(n)) &&
    Array.isArray(r.m) &&
    r.m.length === mods.length &&
    r.m.every(
      (x, i) =>
        Number.isInteger(x) &&
        x >= 0 &&
        x <= ([6, 8, 9].includes(i) ? 10000 : i === 10 ? 1 : 3),
    ) &&
    Number.isInteger(r.event) &&
    !!events[r.event] &&
    Number.isInteger(r.kind) &&
    (r.kind === -1 || r.route[r.step].includes(r.kind))
  );
}
export const choices = [
  [],
  [],
  ["维修 30% · 40", "强化 +1 · 60", "遗物 · 100", "离开"],
  [],
  ["修复装甲 50%", "强化护盾"],
  ["开启遗物宝箱"],
];
export function visit(r: Run, j: number) {
  const heal = (n: number) => {
    let h = r.hp + n * r.max;
    if (r.bag.includes(8)) r.shield += Math.max(0, h - r.max);
    r.hp = Math.min(r.max, h);
  };
  const mod = (i: number) => {
    if (r.m[i] < 3) r.m[i]++;
    else r.cash += 50;
    r.log = mods[i][0];
  };
  const treasure = () => {
    const pool = relics.map((_, i) => i).filter((i) => !r.bag.includes(i));
    if (!pool.length) {
      r.cash += 100;
      return;
    }
    const i = pool[pick(pool.length)];
    r.bag.push(i);
    r.log = "获得 " + relics[i][0];
    if (i === 9) r.max *= 0.75;
  };
  r.log = "补给完成";
  if (r.kind === 2) {
    const price = [40, 60, 100, 0][j];
    if (price > r.cash) return false;
    r.cash -= price;
    [
      () => heal(0.3),
      () => mod([0, 1, 2, 3, 4, 7, 11, 13, 15, 16, 17][pick(11)]),
      treasure,
      () => {},
    ][j]();
  }
  if (r.kind === 4) j ? mod(5) : heal(0.5);
  if (r.kind === 5) treasure();
  if (r.kind === 3) {
    if (j)
      [
        () => (r.cash += 120),
        () => heal(0.2),
        () => (r.cash += 80),
        () => (r.cash += 90),
        () => (r.cash += 75),
        () => heal(0.15),
        () => mod(15),
        () => mod(3),
        () => mod(14),
        () => heal(0.3),
        () => mod(4),
        () => (r.bonus += 0.08),
        () => heal(0.4),
        () => (r.cash += 50),
        () => mod(11),
      ][r.event]();
    else
      switch (r.event) {
        case 0:
          mod(7);
          break;
        case 1:
          r.max *= 0.85;
          r.bonus += 0.32;
          break;
        case 2:
          if (pick(2)) r.secret = true;
          else treasure();
          break;
        case 3: {
          const i = r.m.findIndex((n) => n > 0);
          if (i < 0) return false;
          r.m[i]--;
          treasure();
          break;
        }
        case 4:
          mod(5);
          break;
        case 5:
          r.hp *= 0.8;
          treasure();
          break;
        case 6:
          mod(16);
          break;
        case 7:
          if (r.cash < 60) return false;
          r.cash -= 60;
          treasure();
          break;
        case 8:
          mod(13);
          break;
        case 9:
          r.secret = true;
          break;
        case 10:
          mod(17);
          break;
        case 11:
          r.cash += 160;
          break;
        case 12:
          r.shield = r.m[5] * 32 + stats(r.id, r.lv)[4];
          break;
        case 13:
          r.hp *= 0.9;
          r.cash += 180;
          break;
        case 14:
          r.max *= 0.9;
          treasure();
      }
  }
  r.hp = Math.min(r.hp, r.max);
  advance(r);
  return true;
}
export function advance(r: Run) {
  if (r.bag.includes(12)) r.hp = Math.min(r.max, r.hp + r.max * 0.12);
  if (r.bag.includes(13)) r.cash += 35;
  r.step++;
  r.kind = -1;
  if (
    r.step % 6 === 3 &&
    (r.secret || Math.random() < (r.bag.includes(4) ? 0.85 : 0.3))
  ) {
    r.route[r.step] = [6, 0];
    r.secret = false;
  }
}
import type { Game } from "./game";
import { data, save } from "./save";
export function collect(r: Run, win: boolean, g?: Game) {
  if (data.run !== r) return;
  let shards = 0;
  if (g) {
    r.kills += g.kills;
    r.damage += g.total;
    r.time += g.time;
    if (win) {
      r.hp = g.hp;
      r.shield = g.shield;
      r.m = g.m.slice();
      r.bonus = g.bonus;
      r.rewound = g.reborn;
      r.spent = g.rescue;
      const multi = r.bag.includes(2) ? 1.5 : 1;
      r.cash += Math.floor((r.kind === 1 ? 155 : 95) * multi);
      r.bank += Math.floor(g.gold * multi);
      if (r.kind === 1) {
        r.bonus += 0.12;
        r.rank++;
      }
      if (r.kind === 6) shards = 10 + pick(6);
      advance(r);
    }
  }
  if (!win || r.step === 18) {
    if (win) {
      shards += 15 + pick(11) + (data.clears++ ? 0 : 30);
    }
    const gold = Math.floor(r.bank * (win ? 1 : g?.hp === 0 ? 0.2 : 0.5));
    data.gold += gold;
    data.record = Math.max(data.record, r.kills);
    if (g) {
      g.gold = gold;
      g.kills = r.kills;
      g.time = r.time;
      g.reward = "远征结算 · 总伤害 " + Math.round(r.damage);
    }
    data.run = null;
  } else if (g) {
    g.gold = 0;
    g.reward =
      "航程 " +
      r.step +
      "/18 · 星币 " +
      r.cash +
      " · 暂存金币 " +
      r.bank +
      (r.log === "精英" ? " · 火力 +12%" : "");
  }
  if (g) {
    g.core = g.parts = 0;
    if (shards) g.reward += " · 圣龙碎片 +" + shards;
  }
  if (g && data.dragon < 200 && data.dragon + shards >= 200) g.unlocked.push(7);
  data.dragon = Math.min(200, data.dragon + shards);
  save();
}
