import { ranks, ultimate, model, tier, routes } from "./data";
import { showJet } from "./render";
import { Game } from "./game";
import { render, load, images, canvas } from "./render";
import { data, local, parse, save } from "./save";
import { ships, stages, brief, stats, skillLv, mods, combos } from "./data";
import { music, sound, wake } from "./audio";
import { epoch } from "./epoch";
import { paths, myth, bosses } from "./data";
import {
  voyage,
  collect,
  visit,
  relics,
  events,
  nodes,
  grades,
  symbols,
  sectors,
  pick,
  choices,
} from "./voyage";
import { skill } from "./weapons";
import { wing, icon, powers } from "./icons";
const root = document.querySelector("main")!,
  ui = document.getElementById("ui")!;
let game: Game | undefined,
  page = "home",
  view = data.ship,
  stage = Math.min(7, data.clear),
  scale = 1,
  portrait = false;
const keys = new Set<string>();
let drag: { id: number; x: number; y: number } | undefined;
function resize() {
  portrait = innerHeight > innerWidth;
  scale = portrait
    ? Math.min(innerHeight / 1280, innerWidth / 720)
    : Math.min(innerWidth / 1280, innerHeight / 720);
  root.style.transform =
    "translate(-50%,-50%) rotate(" +
    (portrait ? 90 : 0) +
    "deg) scale(" +
    scale +
    ")";
}
resize();
window.onresize = resize;
function btn(id: string, txt: string, cls = "", disabled = false) {
  return (
    '<button data-id="' +
    id +
    '" class="' +
    cls +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    txt +
    "</button>"
  );
}
function ico(id: string, k: string, title: string) {
  return (
    '<button data-id="' +
    id +
    '" class="icon" aria-label="' +
    title +
    '" title="' +
    title +
    '">' +
    icon(k) +
    "</button>"
  );
}
const art = (i: number) => "var(--art" + (i ? i - 1 : "") + ")";
const pad = (v: number) => String(v).padStart(2, "0");
function wallet() {
  return (
    '<div class="wallet">' +
    (["gold", "core", "parts"] as const)
      .map(
        (k, i) =>
          '<span title="' +
          ["金币", "能量核心", "战机碎片"][i] +
          '">' +
          icon(k) +
          data[k].toLocaleString("en-US") +
          "</span>",
      )
      .join("") +
    ico("full", "full", "全屏") +
    ico("settings", "gear", "设置与存档") +
    "</div>"
  );
}
function top(title: string, en: string) {
  return (
    '<div class="head"><div class="row">' +
    ico("home", "prev", "返回主菜单") +
    "<div><small>" +
    en +
    "</small><h2>" +
    title +
    "</h2></div></div>" +
    wallet() +
    "</div>"
  );
}
function atlas(page: string) {
  if (page === "codex")
    return (
      top("航行手册", "V4.0  /  ARCHIVE") +
      `<div class="book"><h2>星海远征 · 更新公告</h2><p>通过第五关后，从主菜单启航。每站选择一条发光航线，装甲、护盾和技能跨站保留。精英战首张卡至少传说品质，胜利额外提升火力，罗盘和事件可开启第四站隐藏航道。点击节点之间的空白处拖动星图。首通获得额外 30 碎片。圣龙可免费试飞，满能量点击永恒纪元。</p><h3>技能进化 · 重复选择升阶，持有另一项可进化技能后可选终极形态。两项配对满阶自动融合</h3>
${Object.entries(paths)
  .map(([i, p]) => mods[+i][0] + " → " + p.join(" → "))
  .join(
    "<br>",
  )}<p>${myth.map(([a, b, n]) => paths[a][1] + " + " + paths[b][1] + " → " + n).join("<br>")}</p>
<div class="catalog">${mods.map(([n, d]) => "<div>" + n + "<small>" + d + "</small></div>").join("")}</div><h3>远征遗物</h3><div class="catalog">${relics.map(([n, d], i) => `<div class="rank${grades[i]}">${symbols[i]} ${n} · ${["普通", "史诗", "传说", "神话"][grades[i]]}<small>${d}</small></div>`).join("")}</div></div>`
    );
  const r = data.run;
  if (!r)
    return (
      top("星海远征", "ODYSSEY / 01") +
      dialog(
        "穿越三个星域",
        `<p>18 站 · 当前战机 ${ships[data.ship].name} · 自动保存</p><p>星币仅本次使用，撤离保留一半暂存金币。<br>通关获得圣龙碎片 15–25，隐藏首领另得 10–15。</p><p>通关 ${data.clears} 次　最高击杀 ${data.record}　圣龙 ${data.dragon}/200</p>`,
        btn("home", "返回") + btn("begin", "启航", "primary"),
      )
    );
  const sector = Math.floor(r.step / 6),
    k = r.kind;
  if (k >= 0)
    return dialog(
      k === 3 ? events[r.event][0] : nodes[k],
      `<p>星币 ${r.cash}　装甲 ${Math.ceil(r.hp)} / ${Math.ceil(r.max)}</p>`,
      [0, 1, 6, 7].includes(k)
        ? btn("fight", "继续战斗", "primary")
        : (k === 3 ? events[r.event].slice(1) : choices[k])
            .map((v, i) => btn("buy" + i, v))
            .join(""),
    );
  return (
    top(sectors[sector], "ODYSSEY　 /　0" + (sector + 1)) +
    `<div class="chart" style="background-image:linear-gradient(#020a1988,#03091be0),var(--bg${[0, 4, 3][sector]})">
<div class="chartHead">${ships[r.id].name}　装甲 ${Math.ceil(r.hp)}　盾 ${Math.ceil(r.shield)}　星币 ${r.cash}　暂存 ${r.bank}　 ·　${r.step}/18</div>
<div class="route">${r.route
      .slice(sector * 6, sector * 6 + 6)
      .map(
        (row, j) =>
          `<section class="${j === r.step % 6 ? "live" : j < r.step % 6 ? "past" : ""}">${row.map((v, i) => btn("way" + i, `<img src="${images[v === 7 ? "b" + (11 + sector) : v === 6 ? "b14" : v === 2 || v === 4 ? "station" : v === 1 ? "scout" + sector : "moon"].src}">${v === 7 ? bosses[11 + sector] : nodes[v]}`, "node n" + v, j !== r.step % 6)).join("")}</section>`,
      )
      .join("")}</div></div>
<div class="nav">${btn("retreat", "撤离结算")}<div>${r.log} · ${r.bag.map((i) => symbols[i] + relics[i][0]).join(" ") || "选择发光节点"}</div>${btn("home", "保存返回")}</div>`
  );
}
function home() {
  return (
    '<div class="art" style="background-image:' +
    (view >= 5
      ? "var(--bg" + (view === 5 ? 4 : 3) + ")"
      : "var(--orbit),var(--bg" + view + ")") +
    '"></div><div class="veil"></div><div class="dust"></div><canvas width="1280" height="720" id="display"></canvas><header><div class="brand">' +
    wing +
    "<div>星际先锋<small>VANGUARD</small></div></div>" +
    wallet() +
    '</header><div class="menu"><h1>星穹突袭</h1><div class="sub">STELLAR RAID　4.0</div>' +
    btn("stages", icon("play") + "开始战斗", "primary") +
    btn("hangar", icon("hangar") + "战机机库") +
    btn(
      "raids",
      data.clear >= 5 ? "✦　传说副本" : "传说副本 · 5关",
      "legend",
      data.clear < 5,
    ) +
    btn(
      "exp",
      data.clear < 5 ? "星海远征 · 5关" : data.run ? "继续远征" : "星海远征",
      "exp",
      data.clear < 5,
    ) +
    btn("codex", data.seen ? "图鉴与公告" : "✦ 新版引导 · 图鉴", "codex") +
    btn("guide", "作战指南", "guide4") +
    (data.seen
      ? ""
      : '<div class="welcome">星海远征　/　通关第五关启航　·　机库免费试飞圣龙</div>') +
    '</div><footer><div class="progress">战役进度　<em>' +
    pad(data.clear) +
    "</em> / 08<br>" +
    stages
      .slice(0, 8)
      .map(
        (_, i) =>
          '<i style="' +
          (data.clear > i ? "background:#64eaff" : "") +
          '"></i>',
      )
      .join("") +
    '</div><div class="pager">' +
    ico("prev", "prev", "上一架") +
    "<div><small>0" +
    (view + 1) +
    "　/　" +
    ships[view].id +
    "</small><strong>" +
    (data.lv[view] >= 25 ? ultimate[view] : ships[view].name) +
    "</strong>　<em>" +
    (view >= 5
      ? view === 7
        ? "神话 · " + data.dragon + "/200"
        : "传说 · " + data.shards[view - 5] + "/100"
      : data.lv[view]
        ? "Lv." + pad(data.lv[view])
        : "未解锁") +
    "</em></div>" +
    ico("next", "next", "下一架") +
    "</div></footer>"
  );
}
function levels() {
  return (
    top("选择关卡", "CAMPAIGN") +
    '<div class="grid">' +
    stages
      .slice(0, 9)
      .map((s, i) =>
        btn(
          "level" + i,
          "<small>SECTOR　" +
            (i === 8 ? "∞" : pad(i + 1)) +
            "</small>" +
            ((i === 8 ? 5 : i) > data.clear ? icon("lock") : "") +
            "<h3>" +
            s +
            "</h3><p>" +
            ((i === 8 ? 5 : i) > data.clear
              ? "通过「" + stages[i === 8 ? 4 : i - 1] + "」解锁"
              : "最高评分　" + data.best[i]) +
            "</p>",
          "level " + (stage === i ? "on" : ""),
          (i === 8 ? 5 : i) > data.clear,
        ).replace(
          "<button",
          '<button style="background-image:linear-gradient(#04132a40,#03122420,#020a18fa),' +
            (i >= 5 && i <= 7 ? "var(--sky" + (i - 5) + ")," : "") +
            "var(--bg" +
            (i === 8 ? 5 : i % 5) +
            ')"',
        ),
      )
      .join("") +
    '</div><div class="nav"><div class="row">' +
    btn("hangar", icon("hangar") + ships[data.ship].name) +
    "<p>" +
    brief[stage] +
    "</p></div>" +
    btn("start", "出击　" + icon("play"), "primary") +
    "</div>"
  );
}
let preview = 0,
  dummy = 0,
  trialMods = mods.map(() => 0),
  upgradeTime = 0,
  oldLv = 0;
const qualities = ["流畅", "均衡", "高清", "极致"];
function cost(l = data.lv[view]) {
  return l
    ? [
        Math.round(180 * l * (l > 15 ? 1.15 : 1)),
        1 + Math.floor(l / 4),
        l % 3 === 0 ? 2 : l > 15 ? 1 : 0,
      ]
    : [view * 450, view * 3, view * 4];
}
function power(i: number, l: number) {
  const [a, h, f, v, s] = stats(i, l);
  return Math.round(
    (a * f * [2, 1, 3, 1.15, 1.45, 3, 3, 4][i] + h + s + v * 0.23) *
      (1 + tier(l) * 0.21) *
      4,
  );
}
function raids() {
  return (
    top("传说副本", "LEGEND   /   03") +
    '<div class="grid raids">' +
    [0, 1, 2]
      .map((j) =>
        btn(
          "raid" + j,
          `<small>推荐战力 ${[18000, 22000, 28000][j]}　/　通关 ${data.wins[j]} 次</small><img width="220" src="${images["b" + (8 + j)].src}"><h2>${stages[9 + j]}</h2><p>${["不死炎帝 · 神凰碎片 5–10", "虚空支配者 · 神裁碎片 5–10", "三连战 · 双碎片各 8–15"][j]}</p><p>最高分 ${data.best[j + 9]}</p>${data.wins[j] ? "首通已领取" : "首通追加 3000 金币 · 20 核心"}<h3>挑战 ›</h3>`,
          "legend",
        ),
      )
      .join("") +
    '</div><div class="nav">' +
    btn("hangar", "战机机库") +
    ships[data.ship].name +
    "　战力 " +
    power(data.ship, data.ship >= 5 ? 30 : data.lv[data.ship]) +
    "</div>"
  );
}
let zoom = 1,
  entry = 0;
// 36s single core reference at max level, see balance.ts
const readout = (i: number) =>
  "满级单体 DPS " +
  [3348, 4256, 5648, 2780, 3370, 5383, 9624, 8695][i] +
  "　暴击 " +
  (i === 6 ? 17 : 5) +
  "%";
function hangar() {
  if (view >= 5) {
    const s = ships[view],
      n = view === 7 ? data.dragon : data.shards[view - 5],
      max = view === 7 ? 200 : 100;
    return (
      top(
        view === 7 ? "神话机库" : "传说机库",
        view === 7 ? "MYTHIC  /  EPOCH" : "LEGEND  /  FINAL",
      ) +
      `<section class="fleet"><div class="dock legend shrine ${view === 7 ? "dragon" : ""}" style="--space:var(--bg${view === 5 ? 4 : 3})"><canvas width="650" height="303" id="display"></canvas><strong>${view === 7 ? "永恒纪元" : view === 5 ? "烈阳神化" : "终焉神化"}</strong>${btn("inspect", "全屏鉴赏", "inspect")}</div><div class="steps">${view === 7 ? btn("exp", "星海远征 · 首通额外 30 碎片", "dragon", data.clear < 5) : btn("raids", "碎片来源　/　" + stages[view + 4] + " · 诸神黄昏", "legend", data.clear < 5)}</div>${roster()}</section>
<div class="panel specs legend"><small>✦ ${view === 7 ? "神话" : "传说"}　 /　最终形态　 ·　${readout(view)}</small><h2>${s.name}</h2><h3>战力 ${power(view, 30)}　·　${s.gun}</h3><div class="attributes">${["装甲", "护盾", "射速", "航速"].map((label, j) => `<div>${label}<b>${stats(view, 30)[[1, 4, 2, 3][j]]}</b></div>`).join("")}</div><p>${s.role}　 /　${s.desc}</p><p>${view === 7 ? "八枚龙鳞追猎 · 擦弹加速 · 龙息延迟撕裂" : view === 5 ? "四枚神羽独立追猎，火焰穿透并灼烧" : "六炮优先锁定精英与首领，命中叠加伤害"}</p><h3>${s.skill}　 ·　 ${s.cd}s</h3><p>${view === 7 ? "停时三秒 · 能量蓄满后释放永恒纪元 (E)" : view === 5 ? "五层连爆 · 烈焰领域 5 秒 · 首次阵亡满盾重生" : "黑洞减速 · 首领增伤 · 每 12 秒抵挡一次致命伤"}</p><div class="hr"></div>专属碎片　${n} / ${max}　${n === max ? "永久解锁" : "通关第五关后挑战副本"}<div class="track" style="margin:20px 0;width:100%"><div style="width:${(100 * n) / max}%"></div></div><div class="split">${btn("lab", "试飞") + btn("demo", "技能演示")}${btn("equip", "装备出战", "primary", n < max)}</div></div>`
    );
  }
  const i = view,
    s = ships[i],
    l = data.lv[i],
    v = preview || l || 1,
    q = tier(v),
    price = cost(),
    st = stats(i, v),
    next = stats(i, Math.min(30, (l || 1) + 1)),
    ref =
      data.ship === i
        ? stats(i, Math.min(30, v + 1))
        : stats(data.ship, data.lv[data.ship]);
  const quest = i === 4 && !l && data.clear < 3,
    can =
      !quest &&
      l < 30 &&
      data.gold >= price[0] &&
      data.core >= price[1] &&
      data.parts >= price[2];
  return (
    top("战机机库", "HANGAR　 /　02") +
    `<section class="fleet">
 <div class="dock"><canvas width="650" height="303" id="display"></canvas><strong>${q === 5 ? ultimate[i] : s.name}</strong><small>${s.id}　 /　${s.role} · ${readout(i)}　 LV.${v} ${v !== l ? "预览" : ""}</small></div>
 <div class="steps">${[1, 5, 10, 15, 20, 25, 30].map((a, j) => btn("tier" + a, "<small>LV." + a + "</small>" + (ranks[j] || "满级"), (v === 30 ? j === 6 : j === q) ? "on" : "")).join("")}</div>
${roster()}</section>
 <div class="panel specs"><div class="split"><h3>${s.name}　<em>${l ? "Lv." + l : "未解锁"}</em></h3><b>战力 ${power(i, v)}</b></div>
 <p>${s.gun}　 /　${routes[i][v === 30 ? 6 : q]}</p>
 <p><b>${s.skill}</b> Lv.${skillLv(v)}　·　${s.cd}s</p><p>${s.desc}</p>
 <div class="hr"></div><small>${v !== l ? "预览 Lv." + v : "机体属性"}　 /　${i === data.ship ? "下一级变化" : "相比 " + ships[data.ship].name}</small>
 ${["攻击力", "生命值", "射速 / 秒", "移动速度", "护盾强度"]
   .map((k, j) => {
     let diff = +((i === data.ship ? 1 : -1) * (ref[j] - st[j])).toFixed(1);
     return `<div class="meter">${k}<div class="track"><div style="width:${Math.min(100, (st[j] / [340, 600, 23, 880, 340][j]) * 100)}%"></div></div><strong>${st[j]}</strong><em style="color:${diff < 0 ? "#ff9874" : "#69ffd5"}">${diff > 0 ? "+" : ""}${diff}</em></div>`;
   })
   .join("")}
 <div class="hr"></div><div class="row">${quest ? "龙皇任务 · 通关机械要塞（" + data.clear + "/3）" : l === 30 ? "已满级" : (l ? "升至 Lv." + (l + 1) : "解锁") + price.map((a, j) => icon(["gold", "core", "parts"][j]) + a).join(" ") + (can ? "" : "　资源不足")}</div>
 <div class="split">${btn("upgrade", !l ? "解锁" : tier(l + 1) > tier(l) ? "突破" : "升级", "", !can)}${btn("bulk", "连升至突破", "", !l || !can)}${btn("equip", i === data.ship ? "前往关卡" : "装备出战", "primary", !l)}</div>
 ${btn("lab", "自由试飞　 /　武器 · 技能演示", "try")}</div>`
  );
}
function roster() {
  return (
    '<div class="roster">' +
    ships
      .map((s, j) =>
        btn(
          "ship" + j,
          `<img src="${images[model(j, data.lv[j])].src}">${s.name}<small>${j === 7 ? "✦ 神话" : j >= 5 ? "✦ 传说" : data.lv[j] ? "LV." + data.lv[j] : "未解锁"}</small>`,
          (j === 7 ? "dragon " : j >= 5 ? "legend " : "") +
            (view === j ? "on" : ""),
        ),
      )
      .join("") +
    "</div>"
  );
}
function lab() {
  return dialog(
    "自由试飞　 /　" + ships[view].name,
    `<p>试飞无敌，技能可重复释放。调整配置将重置统计，不消耗资源。</p>
 <div class="options">${view >= 5 ? "传说 · 最终形态" : [1, 5, 10, 15, 20, 25, 30].map((l) => btn("test" + l, "Lv." + l, preview === l ? "on" : "")).join("")}</div>
 <div class="options">${["普通编队", "精英敌机", "首领"].map((n, i) => btn("dummy" + i, n, dummy === i ? "on" : "")).join("")}</div>
 <div class="matrix">${mods.map(([n], j) => ([6, 8, 9, 10].includes(j) ? "" : btn("mod" + j, n + " ×" + trialMods[j], trialMods[j] ? "on" : ""))).join("")}</div>`,
    btn("backdock", "返回机库") +
      btn("resetmods", "清空强化") +
      btn("fly", "开始试飞", "primary"),
  );
}
function promotion() {
  const l = data.lv[view],
    up = tier(l) !== tier(oldLv),
    a = stats(view, oldLv || 1),
    b = stats(view, l);
  return dialog(
    up ? "阶段突破 · " + ranks[tier(l)] : oldLv ? "战机升级" : "战机解锁",
    `<canvas width="700" height="238" id="display"></canvas>
 <h3>${l >= 25 ? ultimate[view] : ships[view].name}　 Lv.${oldLv} → ${l}</h3><p>战力 <em id="power"></em>　 ·　技能 Lv.${oldLv ? skillLv(oldLv) : 0} → ${skillLv(l)}　·　${routes[view][l === 30 ? 6 : tier(l)]}</p>
 <div class="options">${a.map((x, j) => "<span>" + ["攻击", "生命", "射速", "移速", "护盾"][j] + "<br>" + (oldLv ? x : 0) + " → <b>" + b[j] + "</b></span>").join("")}</div>`,
    btn("backdock", "跳过 / 返回机库", "primary"),
  );
}

function dialog(title: string, body: string, buttons: string) {
  return (
    '<div class="screen center"><div class="panel dialog"><h2>' +
    title +
    "</h2>" +
    body +
    '<div class="actions">' +
    buttons +
    "</div></div></div>"
  );
}
function show(to: string) {
  page = to;
  if (to === "hangar" || to === "home") entry = performance.now();
  if (to === "home" || to === "stages") preview = 0;
  keys.clear();
  drag = undefined;
  canvas.hidden = !game;
  let html = "";
  if (to === "inspect")
    html = `<div class="gallery" style="--space:var(--bg${view === 5 ? 4 : 3})"><canvas id="display" width="1600" height="900"></canvas><div class="nav">${btn("backdock", "返回机库")}<h2>${ships[view].name} · ${zoom}×</h2><div>${btn("less", "缩小")} ${btn("more", "放大")} ${btn("demo", "技能演示", "primary")}</div></div></div>`;
  if (to === "codex" || to === "exp") html = atlas(to);
  if (to === "lab") html = lab();
  if (to === "promotion") html = promotion();
  if (to === "raids") html = raids();
  if (to === "home") html = home();
  if (to === "stages") html = levels();
  if (to === "hangar") html = hangar();
  if (to === "guide")
    html = dialog(
      "作战指南",
      '<p>WASD / 方向键 或 拖动屏幕移动　·　战机自动开火</p><p>空格 / 点击技能释放　·　Esc / P 暂停　·　数字 1 – 3 选择强化</p><div class="hr"></div><p>白点为机体中心，躲开红色弹幕和预警航道。金色核心暴露时集中攻击。</p><p>击落敌军累积经验，升级时三选一。靠近补给自动拾取，强化仅本局有效。</p><p>击毁精英与首领可获得核心和碎片，结算后在机库永久强化战机。</p><div class="hr"></div>' +
        combos
          .map(
            ([a, b, n]) =>
              "<p>" +
              mods[a][0] +
              " ＋ " +
              mods[b][0] +
              "　<em>" +
              n +
              "</em></p>",
          )
          .join(""),
      btn("home", "返回主菜单", "primary"),
    );
  if (to === "settings")
    html = dialog(
      "设置与存档",
      (["music", "fx"] as const)
        .map(
          (k, i) =>
            '<div class="row">' +
            ["背景音乐", "游戏音效"][i] +
            '<input type="range" aria-label="' +
            k +
            '" data-volume="' +
            k +
            '" value="' +
            data[k] +
            '"><em>' +
            data[k] +
            "%</em></div>",
        )
        .join("") +
        '<div class="row">画质' +
        btn("quality", qualities[data.quality]) +
        btn("fps", data.fps + " FPS") +
        '</div><div class="row">屏幕震动' +
        btn("effects", "特效 · " + ["低", "中", "高"][data.effects]) +
        btn("shake", data.shake ? "开启" : "关闭") +
        '</div><div class="row">' +
        btn("numbers", "暴击数字 " + (data.numbers ? "开" : "关")) +
        btn("cinematic", "技能演出 " + (data.cinematic ? "开" : "关")) +
        btn("particles", "粒子 " + (data.particles ? "开" : "关")) +
        '</div><div class="hr"></div><p>' +
        (local ? "本地自动存档" : "存储不可用，请导出备份") +
        "　·　已通关 " +
        data.clear +
        ' / 8</p><div class="actions">' +
        btn("export", "导出存档") +
        btn("import", "导入存档") +
        "</div>",
      btn("home", "返回主菜单", "primary"),
    );
  if (game) {
    let g = game;
    if (to === "play")
      html =
        '<button id="pause" aria-label="暂停" class="icon" data-id="pause">' +
        icon("pause") +
        '</button><button id="skill" data-id="skill"></button>';
    if (to === "play" && g.id === 7) html += btn("epoch", "永恒纪元", "epoch");
    if (to === "pause")
      html = dialog(
        "战斗暂停",
        `<p>火力 ${Math.round(g.atk)} · 暴击 ${Math.round(g.crit * 100)}%　${g.run?.bag.map((i) => relics[i][0]).join(" ") || ""}</p>` +
          "<p>" +
          stages[stage] +
          "　·　" +
          ships[g.id].name +
          '</p><p>重新挑战将放弃本局奖励</p><div class="inventory">' +
          g.m
            .map((n, i) =>
              n && ![6, 8, 9].includes(i)
                ? "<span>" + mods[i][0] + " × " + n + "</span>"
                : "",
            )
            .join("") +
          "</div><em>" +
          myth
            .filter(([a, b]) => g.m[a] >= 3 && g.m[b] >= 3)
            .map((c) => c[2])
            .join(" ") +
          combos
            .filter(([a, b]) => g.m[a] && g.m[b])
            .map((c) => c[2])
            .join("　") +
          "</em>",
        btn("quit", "撤退结算") +
          btn("start", "重新挑战") +
          btn("resume", "继续战斗", "primary"),
      );
    if (to === "pick")
      html = dialog(
        "选择强化",
        "<p>战斗等级 <em>LV." +
          g.level +
          "</em>　 /　仅本局生效　" +
          btn("refresh", "刷新 · " + g.refresh, "", !g.refresh) +
          "</p>",
        g.offers
          .map((i, j) => {
            const rank = g.rarities[j];
            const link = myth.find(([a, b]) => a === i || b === i);
            let pair =
                combos.find(
                  ([a, b]) => (a === i && g.m[b]) || (b === i && g.m[a]),
                ) || combos.find(([a, b]) => a === i || b === i),
              other = pair ? (pair[0] === i ? pair[1] : pair[0]) : -1;
            return btn(
              "pick" + j,
              "<small>" +
                [
                  "普通",
                  "史诗 · 额外火力 4%",
                  "传说 · 额外火力 9%",
                  "神话 · 额外火力 16%",
                ][rank] +
                '</small><svg viewBox="0 0 24 24" fill="none" stroke="#68eaff" stroke-width="1.6" stroke-linejoin="round"><path d="' +
                powers[i % powers.length] +
                '"/></svg><h3>' +
                (paths[i]?.[g.m[i] - 1] || mods[i][0]) +
                "</h3><p>" +
                (paths[i]
                  ? mods[i][1] + " · " + paths[i].join(" → ")
                  : mods[i][1]) +
                "</p><small>" +
                (link && g.m[i]
                  ? "融合 · " +
                    mods[link[0] === i ? link[1] : link[0]][0] +
                    " → " +
                    link[2]
                  : pair
                    ? g.m[other]
                      ? "激活 " + pair[2]
                      : "搭配 " + mods[other][0]
                    : "当前持有 × " + g.m[i]) +
                "</small>",
              "choice rank" + rank,
            );
          })
          .join(""),
      );
    if (to === "result")
      html =
        (g.win ? '<div class="victory"></div>' : "") +
        dialog(
          g.win && g.run?.step === 18
            ? "✦ 星海凯旋 ✦"
            : g.win
              ? "任务完成"
              : g.hp <= 0
                ? "战机损毁"
                : "任务结算",
          "<p>" +
            stages[stage] +
            "　 /　 " +
            ships[g.id].name +
            "</p><h2><em>" +
            g.score +
            "</em></h2><p>击破 " +
            g.kills +
            "　最高连击 " +
            g.peak +
            "　用时 " +
            Math.floor(g.time) +
            " 秒</p>" +
            `<p>${g.run ? "本站" : ""}总伤害 ${Math.round(g.total)} · ${g.sources.map((v, i) => ["主攻", "辅助", "异能"][i] + Math.round((v * 100) / (g.total || 1)) + "%").join(" ")}<br>　峰值 DPS ${Math.round(Math.max(g.peakDps, g.total - g.lastTotal))}　暴击 ${g.crits}　完美闪避 ${g.grazes}</p>` +
            '<div class="hr"></div><div class="row" style="justify-content:center">' +
            icon("gold") +
            g.gold +
            icon("core") +
            g.core +
            icon("parts") +
            g.parts +
            "</div>" +
            (g.reward ? `<div class="loot">${g.reward}</div>` : "") +
            g.unlocked
              .map(
                (i) =>
                  `<div class="fusion"><img height="80" src="${images[model(i, 30)].src}"> ✦ 碎片合成 · ${ships[i].name} 永久解锁</div>`,
              )
              .join("") +
            "<div>" +
            "</div><p>" +
            (local ? "奖励已存档" : "请在设置中手动导出存档") +
            "</p>",
          g.run
            ? btn("exp", data.run ? "继续航行" : "远征记录", "primary")
            : btn("home", "返回主菜单") +
                btn("start", "重新挑战") +
                btn(
                  "continue",
                  stage >= 9 ? "传说副本" : g.win ? "下一关" : "战机机库",
                  "primary",
                ),
        );
  }
  if (to === "result" && game?.unlocked.length) sound("upgrade");
  if (game?.trial && to === "play") html += btn("config", "试飞设置", "config");
  if (game?.trial && to === "pause")
    html = dialog(
      "试飞暂停",
      "",
      btn("backdock", "返回机库") +
        btn("config", "试飞设置") +
        btn("resume", "继续试飞", "primary"),
    );
  ui.innerHTML = game
    ? html
    : '<div class="screen ' +
      (to === "home" ? "" : "bg") +
      '">' +
      html +
      "</div>";
  const chart = ui.querySelector<HTMLElement>(".chart");
  if (chart) {
    chart.scrollLeft = Math.max(0, ((data.run!.step % 6) - 2) * 245);
    let from = 0,
      left = 0;
    chart.onpointerdown = (e) => {
      if ((e.target as Element).closest("button")) return;
      from = portrait ? e.clientY : e.clientX;
      left = chart.scrollLeft;
      chart.setPointerCapture(e.pointerId);
    };
    chart.onpointermove = (e) => {
      if (chart.hasPointerCapture(e.pointerId))
        chart.scrollLeft =
          left + (from - (portrait ? e.clientY : e.clientX)) / scale;
    };
  }
}
function notify(msg: string) {
  let el = document.createElement("div");
  el.id = "alert";
  el.textContent = msg;
  root.append(el);
  setTimeout(() => el.remove(), 2200);
}
function act(k: string) {
  if (k === "codex") {
    data.seen = true;
    save();
    return show(k);
  }
  if (k === "exp") {
    wake();
    game = undefined;
    stage = Math.min(7, data.clear);
    return show("exp");
  }
  if (k === "begin" && !data.run && data.clear >= 5) {
    data.run = voyage(data.ship, data.lv[data.ship] || 30);
    save();
    return show("exp");
  }
  if (page === "exp" && data.run) {
    const r = data.run;
    if (k === "retreat") {
      collect(r, false);
      show("exp");
      return notify("已撤离 · 金币 +" + Math.floor(r.bank / 2));
    }
    if (k.startsWith("way") && r.kind < 0) {
      r.kind = r.route[r.step][+k.slice(3)];
      r.event = pick(events.length);
      r.log = nodes[r.kind];
      save();
      if (![0, 1, 6, 7].includes(r.kind)) return show("exp");
      k = "fight";
    }
    if (k === "fight") {
      wake();
      acc = 0;
      stage = 12;
      game = new Game(stage);
      return show("play");
    }
    if (k.startsWith("buy")) {
      if (!visit(r, +k.slice(3))) return notify("星币或强化不足");
      save();
      return show("exp");
    }
  }
  if (k === "epoch" && game) return epoch(game);

  wake();
  sound("click");
  if (k === "full") {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen)
      document.documentElement
        .requestFullscreen()
        .catch(() => notify("浏览器未允许全屏"));
    else notify("当前浏览器不支持全屏");
    return;
  }
  if (k === "prev" || k === "next") {
    view = (view + (k === "prev" ? 7 : 1)) % 8;
    show("home");
    return;
  }
  if (k === "home") {
    game = undefined;
    view = data.ship;
    return show(k);
  }
  if (k === "inspect" || k === "more" || k === "less") {
    zoom =
      k === "inspect"
        ? 1
        : Math.min(2.5, Math.max(1, zoom + (k === "more" ? 0.5 : -0.5)));
    return show("inspect");
  }
  if (k === "demo") {
    game = new Game(4, { id: view, lv: 30, dummy: 2, mods: mods.map(() => 0) });
    game.boss = game.spawn(4, 1040, 360, true);
    if (view === 7) game.meter = 100;
    skill(game);
    return show("play");
  }
  if (k === "numbers" || k === "particles" || k === "cinematic") {
    data[k] = !data[k];
    save();
    return show("settings");
  }
  if (k === "refresh" && game?.state === "pick" && game.refresh > 0) {
    game.refresh--;
    game.roll();
    return show("pick");
  }
  if (k === "effects") {
    data.effects = (data.effects + 1) % 3;
    save();
    return show("settings");
  }
  if (k.startsWith("raid") && k !== "raids" && data.clear >= 5) {
    view = data.ship;
    acc = 0;
    stage = +k.slice(4) + 9;
    game = new Game(stage);
    return show("play");
  }
  if (k === "raids") {
    game = undefined;
    view = data.ship;
    return show(k);
  }
  if (k === "stages" || k === "equip") {
    if (stage > 8) stage = Math.min(data.clear, 7);
  }
  if (k === "stages") {
    if (
      view === 7
        ? data.dragon < 200
        : view >= 5
          ? data.shards[view - 5] < 100
          : !data.lv[view]
    ) {
      show("hangar");
      return notify("请先解锁战机，或选择已拥有的战机");
    }
    data.ship = view;
    save();
  }
  if (k === "start") {
    preview = 0;
    acc = 0;
    game = new Game(stage);
    show("play");
    return;
  }

  if (k === "quality" || k === "fps") {
    if (k === "quality") data.quality = (data.quality + 1) % 4;
    else data.fps = data.fps === 60 ? 30 : 60;
    save();
    return show("settings");
  }
  if (k === "lab" || k === "config") {
    game = undefined;
    preview = view >= 5 ? 30 : preview || data.lv[view] || 1;
    return show("lab");
  }
  if (k === "backdock") {
    game = undefined;
    preview = 0;
    return show("hangar");
  }
  if (k === "resetmods") {
    trialMods.fill(0);
    return show("lab");
  }
  if (k.startsWith("test")) {
    preview = +k.slice(4);
    return show("lab");
  }
  if (k.startsWith("dummy")) {
    dummy = +k.slice(5);
    return show("lab");
  }
  if (k.startsWith("mod")) {
    let i = +k.slice(3);
    trialMods[i] = (trialMods[i] + 1) % 4;
    return show("lab");
  }
  if (k.startsWith("tier")) {
    preview = +k.slice(4);
    return show("hangar");
  }
  if (k === "hangar" || k.startsWith("ship")) preview = 0;
  if (k === "fly") {
    game = new Game(4, { id: view, lv: preview, dummy, mods: trialMods });
    if (view === 7) game.meter = 100;
    return show("play");
  }
  if (k === "upgrade" || k === "bulk") {
    oldLv = data.lv[view];
    if (view === 4 && !oldLv && data.clear < 3) return;
    do {
      const [a, b, c] = cost();
      if (
        data.gold < a ||
        data.core < b ||
        data.parts < c ||
        data.lv[view] >= 30
      )
        break;
      data.gold -= a;
      data.core -= b;
      data.parts -= c;
      data.lv[view]++;
    } while (k === "bulk" && data.lv[view] % 5);
    if (oldLv !== data.lv[view]) {
      save();
      preview = 0;
      upgradeTime = performance.now();
      sound("upgrade");
      show("promotion");
    }
    return;
  }
  if (k === "equip") {
    data.ship = view;
    save();
    return show("stages");
  }
  if (k.startsWith("level")) {
    stage = +k.slice(5);
    return show("stages");
  }
  if (k.startsWith("ship")) {
    view = +k.slice(4);
    return show("hangar");
  }
  if (k === "shake") {
    data.shake = !data.shake;
    save();
    return show("settings");
  }
  if (k === "export") {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    a.download = "stellar-raid.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return;
  }
  if (k === "import") {
    let f = document.createElement("input");
    f.type = "file";
    f.accept = ".json";
    f.onchange = async () => {
      try {
        let v = parse(await f.files![0].text());
        if (confirm("使用导入的存档覆盖当前进度？")) {
          Object.assign(data, v);
          view = data.ship;
          stage = Math.min(7, data.clear);
          save();
          show("settings");
        }
      } catch {
        notify("存档无效，原进度已保留");
      }
    };
    f.click();
    return;
  }
  if (game) {
    if (k === "skill") {
      if (game.trial) game.cd = 0;
      return skill(game);
    }
    if (k === "pause" || k === "resume") {
      game.state = k === "pause" ? "pause" : "play";
      return show(game.state);
    }
    if (k === "quit") {
      game.finish(false);
      return show("result");
    }
    if (k === "continue") {
      let won = game.win;
      game = undefined;
      if (stage >= 9) return show("raids");
      if (won) stage++;
      return show(won ? "stages" : "hangar");
    }
    if (k.startsWith("pick") && game.state === "pick") {
      let m = game.offers[+k.slice(4)];
      if (m !== undefined) {
        game.gain(m);
        show("play");
      }
      return;
    }
  }
  show(k);
}
ui.onclick = (e) => {
  const k = (e.target as Element).closest("button")?.dataset.id;
  if (k) act(k);
};
ui.oninput = (e) => {
  let el = e.target as HTMLInputElement,
    key = el.dataset.volume as "fx" | "music";
  data[key] = +el.value;
  el.nextElementSibling!.textContent = el.value + "%";
  save();
};
window.onkeydown = (e) => {
  if (e.code === "KeyE" && page === "play") act("epoch");
  if (e.repeat) return;
  keys.add(e.code);
  if (["Escape", "KeyP"].includes(e.code)) {
    if (page === "play" || page === "pause")
      act(page === "pause" ? "resume" : "pause");
    else if (!game && page !== "home") act("home");
  }
  if (page === "play" && e.code === "Space") {
    e.preventDefault();
    act("skill");
  }
  if (page === "pick" && ["1", "2", "3", "4"].includes(e.key))
    act("pick" + (+e.key - 1));
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  keys.clear();
  if (page === "play" && game) {
    game.state = "pause";
    show("pause");
  }
};
ui.onpointerdown = (e) => {
  if (page !== "play") return;
  const button = (e.target as Element).closest("button");
  if (button) {
    const k = button.dataset.id;
    if (!e.isPrimary && (k === "skill" || k === "epoch")) {
      e.preventDefault();
      act(k);
    }
    return;
  }
  if (drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  ui.setPointerCapture(e.pointerId);
};
ui.onpointermove = (e) => {
  if (!game || drag?.id !== e.pointerId) return;
  let a = (e.clientX - drag.x) / scale,
    b = (e.clientY - drag.y) / scale;
  game.x += (portrait ? b : a) * 1.24;
  game.y += (portrait ? -a : b) * 1.24;
  drag.x = e.clientX;
  drag.y = e.clientY;
};
ui.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = undefined;
};
let last = 0,
  acc = 0;
let lastPaint = 0,
  perf = 1;
function frame(t: number) {
  const target = 1000 / data.fps;
  if (t - lastPaint < target - 1) {
    requestAnimationFrame(frame);
    return;
  }
  lastPaint =
    t - ((t - lastPaint) % target > target - 1 ? 0 : (t - lastPaint) % target);
  const display = document.querySelector<HTMLCanvasElement>("#display");
  if (display) {
    let age = page === "promotion" ? (t - upgradeTime) / 1000 : 10,
      l = view >= 5 ? 30 : preview || data.lv[view] || 1;
    let r = Math.min(1, age / 1.55),
      n = document.getElementById("power");
    if (n)
      n.textContent = Math.floor(
        (oldLv ? power(view, oldLv) : 0) * (1 - r) + power(view, l) * r,
      ).toString();
    showJet(
      display,
      view,
      age < 0.7 && oldLv ? oldLv : l,
      t / 1000,
      age,
      page === "inspect" ? zoom : 1,
      (t - entry) / 1000,
    );
  }

  let dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  music(
    page === "play"
      ? game?.bossId === 14
        ? 3
        : game?.boss || game?.warning
          ? 2
          : 1
      : 0,
  );
  if (game && page === "play") {
    const down = (a: string, b: string) => +(keys.has(a) || keys.has(b));
    let dx = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
      dy = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp"),
      d = Math.hypot(dx, dy) || 1;
    acc += dt;
    while (acc >= 1 / 120) {
      game.tick(1 / 120, dx / d, dy / d);
      acc -= 1 / 120;
    }
    perf = Math.min(
      1,
      Math.max(0.32, perf + (dt * 1000 > target * 1.4 ? -0.055 : 0.004)),
    );
    game.density =
      [0.18, 0.55, 1][data.effects] *
      perf *
      [0.28, 0.55, 0.85, 1.2][data.quality];
    render(game);
    if (game.state !== page) show(game.state);
    else {
      const ult = ui.querySelector(".epoch");
      if (ult) ult.textContent = "永恒纪元 · " + Math.floor(game.meter) + "%";
      let el = document.getElementById("skill")!,
        cd = game.trial ? 0 : Math.ceil(game.cd),
        txt =
          ships[game.id].skill +
          "　" +
          (cd ? cd + " s" : "ontouchstart" in window ? "释放" : "SPACE");
      if (txt !== el.textContent) {
        el.textContent = txt;
        el.className = cd ? "cool" : "";
      }
    }
  }
  requestAnimationFrame(frame);
}
load().then(() => {
  for (let k of Object.keys(images))
    if (
      k === "orbit" ||
      k.startsWith("art") ||
      k.startsWith("bg") ||
      k.startsWith("sky")
    )
      root.style.setProperty("--" + k, "url(" + images[k].src + ")");
  root.style.setProperty("--bg", "var(--bg0)");
  show("home");
  requestAnimationFrame(frame);
});
