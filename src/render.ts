import { powers } from "./icons";
const glyphs = powers.map((d) => new Path2D(d));
import { Game } from "./game";
import { bosses, colors, mods, ships, stages } from "./data";
import { data } from "./save";
import { rnd, clamp } from "./pool";
export const images: Record<string, HTMLImageElement> = {};
declare const assets: Record<string, string>;
export async function load() {
  await Promise.all(
    Object.entries(assets).map(async ([k, v]) => {
      let im = (images[k] = new Image());
      im.src = v;
      await im.decode();
    }),
  );
}
export const canvas = document.querySelector("canvas")!;
let c = canvas.getContext("2d", { alpha: false })!;
const stars = Array.from({ length: 185 }, () => [rnd(1280), rnd(720), rnd(1)]);
const cyan = "#62e9ff",
  gold = "#ffcc62",
  white = "#f1faff";
const raster: Record<string, HTMLCanvasElement> = {};
function texture(k: string) {
  if (k !== "b11" && k !== "b12" && !assets[k].startsWith("data:image/svg"))
    return images[k];
  if (!raster[k]) {
    const im = images[k],
      cache = document.createElement("canvas");
    cache.width = im.width;
    cache.height = im.height;
    cache.getContext("2d")!.drawImage(im, 0, 0);
    const ctx = cache.getContext("2d")!;
    if (k === "b11") ctx.clearRect(580, 360, 47, 147);
    if (k === "b12") ctx.clearRect(0, 0, 30, 90);
    raster[k] = cache;
  }
  return raster[k];
}
function pic(k: string, x: number, y: number, w: number, h?: number) {
  const im = texture(k);
  h = h || (w * im.height) / im.width;
  c.drawImage(im, x - w / 2, y - h / 2, w, h);
}
function rect(x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function circ(x: number, y: number, r: number, col: string, stroke = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, 6.284);
  if (stroke) {
    c.strokeStyle = col;
    c.lineWidth = stroke;
    c.stroke();
  } else {
    c.fillStyle = col;
    c.fill();
  }
}
function line(
  x: number,
  y: number,
  X: number,
  Y: number,
  w: number,
  col: string,
) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
function label(
  s: string,
  x: number,
  y: number,
  size = 18,
  col = white,
  a: CanvasTextAlign = "left",
) {
  c.fillStyle = col;
  c.font = "bold " + size + "px Ox, CN, sans-serif";
  c.textAlign = a;
  c.fillText(s, x, y);
}
function bar(x: number, y: number, w: number, n: number, col: string, h = 6) {
  rect(x, y, w, h, "#51627788");
  rect(x, y, w * clamp(n, 0, 1), h, col);
}
const cache = new Map<string, HTMLCanvasElement>();
function glow(x: number, y: number, r: number, col: string, h = r) {
  let im = cache.get(col);
  if (!im) {
    im = document.createElement("canvas");
    im.width = im.height = 96;
    let a = im.getContext("2d")!,
      gr = a.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, "#fff");
    gr.addColorStop(0.18, col);
    gr.addColorStop(1, col + "00");
    a.fillStyle = gr;
    a.fillRect(0, 0, 96, 96);
    cache.set(col, im);
  }
  c.drawImage(im, x - r, y - h, r * 2, h * 2);
}
const orb = document.createElement("canvas");
orb.width = orb.height = 32;
const brush = orb.getContext("2d")!;
const gradient = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
for (const [r, color] of [
  [0, "#ffffff"],
  [0.2, "#fffbd6"],
  [0.24, "#ff5060"],
  [0.36, "#ff1741"],
  [0.44, "#980e30"],
  [0.48, "#ff1844aa"],
  [1, "#ff164400"],
] as const)
  gradient.addColorStop(r, color);
brush.fillStyle = gradient;
brush.fillRect(0, 0, 32, 32);
function clock(
  a: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
) {
  a.save();
  a.translate(x, y);
  a.scale(r, r);
  a.strokeStyle = "#ffdf86";
  a.lineWidth = 0.008;
  for (let k = 0; k < 3; k++) {
    a.beginPath();
    a.arc(
      0,
      0,
      1 - 0.11 * k,
      t * (k === 1 ? -1 : 1),
      t * (k === 1 ? -1 : 1) + 5.8,
    );
    a.stroke();
  }
  a.rotate(t);
  a.fillStyle = "#ffe8a5";
  for (let j = 0; j < 60; j++) {
    a.rotate(Math.PI / 30);
    a.fillRect(-0.008, -0.98, 0.016, j % 5 ? 0.05 : 0.16);
  }
  a.fillRect(-0.018, -0.78, 0.036, 0.95);
  a.rotate(t * 3);
  a.fillRect(-0.018, -0.56, 0.036, 0.65);
  a.restore();
}
export function render(g: Game) {
  // Use a smaller backing buffer for saturated waves. HUD coordinates remain in world units.
  const pressure = g.foes.items.length + g.bullets.items.length;
  const low =
    data.quality === 0 ||
    (data.quality < 3 &&
      (pressure > 350 || (canvas.width < 1280 && pressure > 230)));
  const width = low ? 896 : 1280;
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = (width * 9) / 16;
    c.setTransform(width / 1280, 0, 0, width / 1280, 0, 0);
  }
  const { x, y, time: t, id, zone: z, boss } = g,
    col = colors[id];
  c.save();
  if (g.shake && data.shake)
    c.translate((rnd(1) - 0.5) * g.shake, (rnd(1) - 0.5) * g.shake);
  pic("bg" + (z % 5), 640 + Math.cos(t * 0.08) * 124, 360, 1650, 756);
  if (g.run) {
    const collapse = g.bossId === 14 && boss?.phase === 4;
    c.save();
    c.translate(848 + 125 * Math.sin(t * 0.04), 300);
    c.rotate(t * (collapse ? 0.9 : 0.058));
    glow(0, 0, 390, collapse ? "#bc27ff" : cyan);
    pic("moon", 0, 0, collapse ? 270 + 90 * Math.sin(t * 3) : 490);
    c.restore();
    c.save();
    c.translate(848 + 125 * Math.sin(t * 0.04), 300);
    c.rotate(Math.sin(t * 0.09) * 0.3 - 0.3);
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      c.ellipse(0, 0, 340 + j * 8, 72 + j * 2, 0, 0, Math.PI);
      c.strokeStyle = "#9ceaff55";
      c.lineWidth = 1 + j * 0.7;
      c.stroke();
    }
    c.restore();
    pic("station", 1550 - ((t * 36) % 1900), 490, 375);
    if (collapse)
      for (let j = 0; j < 14; j++)
        line(j * 108, 0, 600 + 200 * Math.cos(t + j), 360, 2, "#df8cff66");
  } else if (z >= 5) {
    const offset = 110 * Math.sin(t * 0.07);
    c.save();
    c.translate(960 + offset, 280);
    c.rotate(t * 0.046);
    pic("planet" + (z - 5), 0, 0, 960, 610);
    c.restore();
    pic("sky" + (z - 5), 640 + offset, 360, 1650, 756);
  }
  if (data.effects)
    glow(
      640 + 480 * Math.cos(t * 0.16),
      220,
      410,
      ["#813554", "#415dbf", "#964459"][z % 3],
      130,
    );
  if (g.density > 0.25) {
    c.globalAlpha = 0.31;
    for (let j = 0; j < 5; j++)
      pic(
        "scout" + (z % 6),
        1440 - ((t * 44 + j * 63) % 1680),
        144 + Math.abs(j - 2) * 27,
        46,
      );
    for (let j = 0; j < 24; j++) {
      const x = 1280 - ((j * 221 + t * 79) % 1280);
      if (z === 5 || z === 8)
        glow(x, 740 - ((t * 117 + j * 69) % 224), 7, "#ff6021", 32);
      if (z === 6)
        line(
          x,
          (j * 137 + t * 152) % 720,
          x + 8,
          ((j * 137 + t * 152) % 720) - 16,
          3,
          cyan,
        );
      if (z === 7 && j % 5 === 0) glow(x, 350, 31, gold, 600);
      if (z === 9 && j % 3 === 0)
        line(x, j * 35, x + 52, j * 35 + Math.sin(t + j) * 42, 3, "#bf60ff");
    }
    c.globalAlpha = 1;
  }
  rect(-10, -10, 1300, 740, "#01081862");
  for (let [a, b, v] of stars) {
    let u = 1280 - ((a + t * (30 + v * 211)) % 1280);
    rect(u, b, v * v * 4 + 1, v + 1, v > 0.7 ? "#d4faffaa" : "#caefff66");
  }
  c.globalAlpha = 0.24;
  for (let j = 0; j < 5; j++)
    pic(
      z === 2 ? "b5" : "s15",
      1480 - ((j * 473 + t * (40 + j * 17)) % 1700),
      [78, 640, 275, 460, 133][j],
      j * 22 + 25,
    );
  c.globalAlpha = 1;
  for (const { x: X, y: Y, t: u, k, r } of g.zones) {
    const color =
      k === "ice" ? "#63edff" : k === "pull" ? "#df72ff" : "#ff5949";
    c.globalAlpha = u > 0 ? 0.48 : 0.82;
    if (k === "wall" || k === "rain")
      rect(X - r, 0, r * 2, 720, color + (u > 0 ? "77" : "dd"));
    else if (k === "up" || k === "down") {
      let slope = k === "up" ? 0.48 : -0.48;
      line(
        0,
        Y - X * slope,
        1280,
        Y + (1280 - X) * slope,
        u > 0 ? 4 : r * 2,
        color,
      );
    } else {
      circ(X, Y, r, color + "44");
      circ(X, Y, r, color, 3);
      circ(
        X,
        Y,
        r * (u > 0 ? Math.max(0, 1 - u / (k === "blast" ? 1.65 : 1)) : -u % 1),
        color,
        2,
      );
    }
    c.globalAlpha = 1;
  }
  if (g.charge > 0) circ(x, y, g.charge * 310, col, 4);
  if (g.stopped || g.epoch > 0) {
    c.save();
    c.globalCompositeOperation = "saturation";
    rect(0, 0, 1280, 720, "#777");
    c.restore();
    c.globalAlpha = 0.67;
    clock(c, 690, 360, g.epoch > 0 ? 308 : 210, t);
    if (g.epoch > 0) {
      pic("spirit", 1480 - g.epoch * 720, 360, 840);
      label("永 恒 纪 元", 640, 155, 39, gold, "center");
    }
    c.globalAlpha = 1;
  }
  for (const w of g.wreck) {
    c.save();
    c.translate(
      w.x - w.t * 250,
      w.y + (w.j % 2 ? 1 : -1) * w.t * 170 + w.t * w.t * 220,
    );
    c.rotate(w.t * 9);
    c.globalAlpha = 1 - w.t;
    pic(w.j < 2 ? "scout" + (z % 6) : "station", 0, 0, 52);
    c.restore();
  }
  if (g.m[5] >= 2)
    circ(
      x,
      y,
      (g.m[5] === 3 ? 84 : 52) + Math.cos(t * 5) * 3,
      g.m[17] === 3 ? "#b688ffa8" : "#89ffefa8",
      2,
    );
  if (g.id === 7 && g.epoch > 0 && g.epoch < 0.46) {
    const radius = (0.46 - g.epoch) * 2800;
    circ(640, 360, radius, gold, 6);
    circ(640, 360, radius * 0.94, cyan, 10);
  }
  if (g.ice > 0) rect(0, 0, 1280, 720, "#74faff22");
  if (g.m[7] >= 3) pic("station", 120, 122, 160);
  for (const f of g.rifts.slice(-12))
    if (f.uid === f.e.uid)
      line(f.e.x - 44, f.e.y + 23, f.e.x + 14, f.e.y - 27, 2, cyan);
  if (id >= 5 && id < 7 && g.active > 0) {
    c.globalAlpha = 0.46;
    if (id === 5) {
      const X = Math.min(1350, (6.5 - g.active) * 960);
      for (let j = 0; j < 22; j++) {
        const px = j * 61,
          py = 365 + 280 * Math.sin(4 * j);
        if (px < X) glow(px, py, 44, "#ff611c", 86 + 28 * Math.sin(t * 6 + j));
      }
      pic("jet5_5", X, 360, 520);
      for (let j = 0; j < 7; j++)
        line(0, 100 * j + 45, X, 100 * j + 45, 8, "#ff702488");
    } else {
      glow(730, 360, 285, "#862aff", 100);
      circ(730, 360, 129, "#080419");
      for (let j = 0; j < 14; j++) {
        const angle = j * 2.4 + t * 0.69,
          r = 150 + 30 * Math.cos(t * 3 + j);
        const X = 730 + Math.cos(angle) * r,
          Y = 360 + Math.sin(angle) * r;
        line(
          X,
          Y,
          X + Math.cos(angle + 0.23) * 65,
          Y + Math.sin(angle + 0.23) * 65,
          2,
          "#cf87ff",
        );
        line(
          X,
          Y,
          X + Math.cos(angle - 0.5) * 40,
          Y + Math.sin(angle - 0.5) * 40,
          1,
          "#faf0ff",
        );
      }

      for (let j = 0; j < 10; j++) {
        c.beginPath();
        c.strokeStyle = j % 2 ? white : col;
        c.lineWidth = 4;
        c.arc(730, 360, 74 + j * 12, t * 7 + j, t * 7 + j + 3);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }
  for (let o of g.drops) {
    if (o.id < 0) {
      circ(o.x, o.y, 8, "#ae6513");
      circ(o.x, o.y, 6, gold, 2);
      label("C", o.x, o.y + 4, 11, gold, "center");
    } else {
      let cl = [5, 6, 8, 10].includes(o.id) ? "#68ffbd" : gold;
      glow(o.x, o.y, 32, cl);
      circ(o.x, o.y, 20, "#071728");
      circ(o.x, o.y, 20, cl, 2);
      c.save();
      c.translate(o.x - 12, o.y - 12);
      c.strokeStyle = cl;
      c.lineWidth = 2;
      c.stroke(glyphs[o.id]);
      c.restore();
    }
  }
  for (let e of g.enemies.items) {
    c.globalAlpha = e.alpha;
    if (e.id !== 11 && !e.boss)
      glow(e.x + e.r, e.y, e.r * 0.87, "#fa603a", e.r * 0.23);
    let key = e.boss
        ? "b" + g.bossId
        : z >= 5 && (e.id === 0 || e.elite || e.id === 3)
          ? "scout" + (z - 5)
          : z === 9 && e.id === 4
            ? "b9"
            : "s" + (4 + e.id),
      w = e.r * 2.55;
    if (e.elite) {
      label(e.traits.join(" · "), e.x, e.y - 78, 16, gold, "center");
      if (e.traits.includes("护盾") && e.t % 5 < 1.4)
        circ(e.x, e.y, 63, cyan, 3);
    }
    if (e.boss && g.run) {
      const phase = e.phase;
      if (g.bossId === 13 || g.bossId === 14)
        clock(c, e.x, e.y, 118 + phase * 12, t * phase);
      if (g.bossId === 12)
        for (const j of [-1, 1])
          if (g.modules[j < 0 ? 0 : 1] > 0) {
            c.save();
            c.translate(e.x - 92 + Math.sin(t * 4) * 14, e.y + j * 100);
            c.rotate(j * 0.24);
            glow(-24, 0, 64, gold, 10);
            line(0, 0, -86, 0, 8, gold);
            line(0, 0, -84, 0, 3, white);
            pic("pod7", 0, 0, 42);
            c.restore();
          }
      if (phase > 1) {
        c.save();
        c.globalAlpha = 0.44;
        for (let j = 0; j < phase; j++)
          pic(
            "pod7",
            e.x + Math.cos(t + (j * 6.28) / phase) * 136,
            e.y + Math.sin(t + (j * 6.28) / phase) * 136,
            48,
          );
        c.restore();
      }
    } else if (e.boss && e.phase > 1) {
      for (let j = 0; j < e.phase * 2; j++) {
        let a = t + (j * Math.PI) / e.phase;
        pic(key, e.x + 128 * Math.cos(a), e.y + 128 * Math.sin(a), 44);
      }
    }
    pic(key, e.x, e.y, w);
    if (e.boss) {
      for (const [j, off] of [-85, 85, -47, 47, 0].entries())
        if (g.modules[j] > 0) {
          const px = e.x - (j === 4 ? 4 : 65),
            py = e.y + off;
          if (j !== 4) pic(j < 2 ? "scout" + (z % 6) : "station", px, py, 52);
          else circ(px, py, 16, gold, 2);
          bar(
            px - 22,
            py + 17,
            44,
            g.modules[j] / g.partMax,
            j === 4 ? gold : cyan,
            3,
          );
        }
    }
    if (e.boss && g.modules[3] > 0 && g.shielded) circ(e.x, e.y, 145, cyan, 6);
    if (e.burn > 0) glow(e.x, e.y, e.r * 0.65, "#ff6723");
    if (e.hit > 0) {
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = 0.58;
      pic(key, e.x, e.y, w);
      c.globalCompositeOperation = "source-over";
    }
    c.globalAlpha = 1;
    if (e.id === 11 && !e.boss) {
      circ(e.x, e.y, e.r + 8, "#ff8d48", 2);
      label("!", e.x, e.y - 49, 19, gold, "center");
    }
    if (!e.boss && (e.elite || e.id === 3))
      bar(e.x - e.r, e.y - e.r - 11, e.r * 2, e.hp / e.max, "#ff895e", 4);
    if (e.boss && e.transition > 0) {
      circ(e.x, e.y, 144, "#ff553533");
      circ(e.x, e.y, 144, "#ff7755", 3);
    }
    if (e.boss && e.weak > 0) {
      circ(e.x, e.y, 39 + Math.sin(t * 12) * 4, gold, 3);
      glow(e.x, e.y, 41, "#ffad2a");
    }
  }
  if (g.finale > 0 && boss) {
    const k = 1.28 - g.finale,
      im = images["b" + g.bossId];
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(
        boss.x + ((i % 2) * 2 - 1) * (65 + 80 * k),
        boss.y + (i < 2 ? -1 : 1) * (60 + 55 * k),
      );
      c.rotate((i % 2 ? 1 : -1) * k);
      c.globalAlpha = Math.min(1, g.finale);
      c.drawImage(
        im,
        ((i % 2) * im.width) / 2,
        ((i >> 1) * im.height) / 2,
        im.width / 2,
        im.height / 2,
        -69,
        -63,
        138,
        126,
      );
      c.restore();
    }
    circ(boss.x, boss.y, 170 * g.finale, white, 3);
    glow(boss.x, boss.y, 150 * k, cyan, 28);
    if (k > 0.65) circ(boss.x, boss.y, 1750 * (k - 0.65), gold, 6);
  }
  for (let p of g.drones()) {
    glow(p.x - 17, p.y, 21, col, 6);
    pic(model(id, g.lv), p.x, p.y, 35);
  }
  for (const p of g.pods) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.angle);
    pic("pod" + id, 0, 0, 26 + Math.max(0, g.recoil) * 55);
    if (g.recoil > 0) glow(13, 0, 16, col);
    c.restore();
  }
  fighter(g);
  let budget = low ? 6 : 22;
  for (let p of g.impacts) {
    if (--budget < 0) break;
    const k = p.t / 0.24;
    c.globalAlpha = k;
    glow(p.x, p.y, k * 26, col);
    if (id === 2 || id === 3)
      for (let j = -1; j <= 1; j++)
        line(p.x - 28, p.y - 23 + j * 12, p.x + 12, p.y + 16 + j * 9, 2, col);
    else circ(p.x, p.y, 42 * (id === 4 ? k : 1 - k), col, 2);
    if (id === 1) glow(p.x, p.y, 40 * k, "#ff7623");
  }
  c.globalAlpha = 1;
  for (let b of g.bullets.items) {
    if (b.type !== 3) {
      const sub = (b.type === 0 && id !== 0) || b.type === 6;
      const sprite = bulletTexture(g, b.type, sub);

      c.globalAlpha =
        g.bullets.items.length > 100 ? (sub ? 0.36 : 0.67) : sub ? 0.65 : 0.93;
      if (b.vx > 0 && Math.abs(b.vy) < (id === 2 ? 170 : 52)) {
        c.drawImage(
          sprite,
          Math.round(b.x - sprite.width * 0.67),
          Math.round(b.y - sprite.height * 0.5),
        );
      } else {
        const len = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
        c.save();
        c.transform(b.vx / len, b.vy / len, -b.vy / len, b.vx / len, b.x, b.y);
        c.drawImage(sprite, -sprite.width * 0.67, -sprite.height * 0.5);
        c.restore();
      }
      c.globalAlpha = 1;
      continue;
    }
    c.save();
    c.translate(b.x, b.y);
    c.rotate(Math.atan2(b.vy, b.vx));
    glow(-15, 0, 24, "#ff9130", 7);
    rect(-10, -3, 19, 6, white);
    rect(6, -2, 6, 4, "#ff6340");
    line(-11, -5, -5, 0, 3, "#9acbee");
    line(-11, 5, -5, 0, 3, "#9acbee");
    c.restore();
  }
  for (let l of g.lines) {
    c.globalAlpha = clamp(l.t * 10, 0, 1);
    if (l.kind === 3) {
      glow(l.x2, l.y2, 85, cyan);
      line(l.x, l.y, l.x2 + 68, l.y2 + 42, 9, gold);
      line(l.x, l.y, l.x2 + 68, l.y2 + 42, 3, white);
    } else if (l.kind === 4) {
      line(l.x, l.y, l.x2, l.y2, 16, "#ff9d5566");
      pic("s15", l.x2, l.y2, 72);
    } else if (l.kind === 2) {
      if (data.quality >= 2)
        for (let k = 1; k < 11; k++) {
          const dx = (l.x2 - l.x) / 11;
          line(
            l.x + dx * (k - 1),
            l.y,
            l.x + dx * k,
            l.y + rnd(60) - 30,
            2,
            col,
          );
        }
      for (let [w, color] of [
        [42, col + "44"],
        [24, col],
        [10, white],
      ] as const)
        line(l.x, l.y, l.x2, l.y2, w, color);
    } else {
      let X = l.x,
        Y = l.y;
      for (let i = 1; i <= 13; i++) {
        let a = l.x + ((l.x2 - l.x) * i) / 13,
          b = l.y + ((l.y2 - l.y) * i) / 13 + rnd(24) - 12;
        line(X, Y, a, b, 7, col + "88");
        line(X, Y, a, b, 2, white);
        X = a;
        Y = b;
      }
    }
  }
  c.globalAlpha = 1;
  for (let p of g.particles.items) {
    c.globalAlpha = clamp(p.t * 5, 0, 1);
    line(p.x, p.y, p.x - p.vx * 0.045, p.y - p.vy * 0.045, 2.5, p.color);
    if (!low && p.t > 0.27 && g.density > 0.4) glow(p.x, p.y, 15, p.color);
  }
  c.globalAlpha = 1;
  for (let l of g.lanes) {
    if (l.t > 0) {
      rect(0, l.y - 21, 1280, 42, "#ff2a393a");
      rect(0, l.y, 1280, 2, "#ff6767");
      label("!  即将开火", 640, l.y - 7, 16, "#ffaba6", "center");
    } else {
      rect(0, l.y - 26, 1280, 52, "#ff183b");
      rect(0, l.y - 15, 1280, 30, "#fff3dc");
    }
  }

  for (let p of g.blasts) {
    const k = p.t / 0.44;
    c.globalAlpha = k;
    circ(p.x, p.y, p.size * (1 - k * k), gold, 1 + k * 3);
    if (!low && data.quality >= 2 && g.density > 0.52 && g.blasts.length < 12) {
      for (let j = 0; j < 6; j++) {
        const x = p.x + Math.cos(j * 4) * (1 - k) * p.size,
          y = p.y + Math.sin(j * 4) * (1 - k) * p.size;
        circ(x, y, (1 - k) * p.size * 0.48, "#54647766");
        line(x, y, x + Math.cos(j) * 9, y + Math.sin(j) * 9, 3, "#ffcb9e");
      }
    }
    glow(p.x, p.y, k * p.size, "#ff822a");
    glow(p.x, p.y, k * p.size * 1.6, "#ffcc62", k * 6);
  }
  c.globalAlpha = 1;
  for (const p of g.numbers)
    label("✦ " + p.n, p.x, p.y - 90 * (0.54 - p.t), 22, gold, "center");
  if (g.charge > 0 && data.cinematic) {
    const f = Math.sin(Math.PI * g.charge * 2);
    c.globalAlpha = Math.min(0.86, f);
    rect(0, 175, 1280, 348, "#020818c0");
    glow(650, 330, 530, col, 130);
    pic(model(id, g.lv), 420 + f * 64, 350, 412 + f * 90);
    label(ships[id].skill, 931, 370, 44, white, "center");
    c.globalAlpha = 1;
  }
  for (let b of g.foes.items)
    c.drawImage(orb, Math.round(b.x) - 16, Math.round(b.y) - 16);
  circ(x, y, 5, "#092139");
  circ(x, y, 3, white);
  c.restore();
  if (g.red > 0 || g.hp < g.base[1] * 0.26) {
    c.strokeStyle =
      "rgba(255,52,43," + (g.red * 2 + 0.25 + 0.14 * Math.cos(t * 6)) + ")";
    c.lineWidth = 23;
    c.strokeRect(0, 0, 1280, 720);
  }
  rect(0, 0, 1280, 60, "#020a18bf");
  label(ships[id].name, 25, 25, 17);
  label(
    "HP " + Math.ceil(g.hp) + "    SH " + Math.ceil(g.shield),
    130,
    25,
    15,
    cyan,
  );
  bar(25, 34, 262, g.hp / g.base[1], "#7af7bb");
  bar(25, 44, 262, g.shield / g.cap, cyan, 4);
  label(
    stages[g.stage] +
      "   /   " +
      (boss
        ? "BOSS  0" + boss.phase
        : "WAVE  " + Math.max(1, g.wave) + " / " + g.waves),
    640,
    28,
    18,
    white,
    "center",
  );
  bar(
    495,
    41,
    290,
    boss ? boss.hp / boss.max : g.wave / g.waves,
    boss ? "#ff665b" : cyan,
  );
  label(String(g.score).padStart(8, "0"), 1157, 38, 27, white, "right");
  label("× " + g.combo + "  COMBO", 968, 36, 18, gold, "right");
  if (boss) {
    for (let u of [0.32, 0.66]) rect(495 + 290 * u, 39, 3, 10, white);
  }
  if (boss)
    label(
      bosses[g.bossId] +
        (z === 10 && boss.t > 38
          ? " · 狂暴"
          : g.modules[3] > 0 && g.shielded
            ? " · 护盾"
            : ""),
      640,
      80,
      16,
      "#ffad9e",
      "center",
    );
  if (g.hp <= g.base[1] * 0.25) label("装甲危急", 27, 85, 17, "#ff7568");
  if (g.slow > 0)
    label("时间减速  " + g.slow.toFixed(1), 1140, 88, 16, cyan, "right");
  rect(0, 678, 1280, 42, "#030c1bd9");
  label("LV." + g.level, 25, 706, 18, cyan);
  bar(89, 696, 180, g.xp / g.need, cyan);
  label("C  " + g.gold, 300, 706, 17, gold);
  let xx = 405;
  g.m.forEach((n, i) => {
    if (xx < 1200 && n && ![6, 8, 9].includes(i)) {
      label(mods[i][2] + (n > 1 ? "·" + n : ""), xx, 705, 13, cyan);
      xx += 54;
    }
  });
  if (g.warning) {
    rect(0, 285, 1280, 135, "#320814de");
    label("W A R N I N G   /   敌舰接近", 640, 335, 25, "#ff615f", "center");
    label(
      bosses[g.bossId],
      640,
      390,
      40 + 10 * Math.max(0, g.delay - 1.3),
      white,
      "center",
    );
  }
  label(
    "擦弹 " +
      (g.grazes % 6) +
      "/6" +
      (g.focus > 0 ? "  超频" : "") +
      (id === 6
        ? "　屏障 " + (g.barrier > 0 ? Math.ceil(g.barrier) : "就绪")
        : ""),
    1000,
    79,
    16,
    cyan,
  );
  if (g.toast > 0)
    label(
      g.msg,
      640,
      133,
      g.msg.includes("融合") ? 26 + 8 * Math.sin(g.toast * 5) : 21,
      gold,
      "center",
    );
  if (id === 4) {
    bar(
      25,
      62,
      262,
      g.awaken > 0 ? g.awaken / (5 + 0.45 * g.tier) : g.energy / 100,
      col,
      7,
    );
    label(
      g.awaken > 0
        ? "觉醒 " + g.awaken.toFixed(1) + "s"
        : "虚空 " + g.energy + "%",
      295,
      75,
      15,
      col,
    );
  }
  if (g.trial) {
    rect(370, 4, 610, 54, "#061327");
    label(
      "试飞   DPS " +
        Math.round(g.total / Math.max(0.1, t)) +
        "    总伤害 " +
        Math.round(g.total) +
        "    暴击 " +
        Math.round((g.crits * 100) / Math.max(1, g.hits)) +
        "%",
      642,
      39,
      18,
      white,
      "center",
    );
  }
  if (g.stage === 0 && t < 6) {
    rect(355, 556, 570, 52, "#041427dc");
    label(
      "WASD / 方向键 / 拖动移动    ·    空格释放技能    ·    白点为判定中心",
      640,
      589,
      17,
      white,
      "center",
    );
  }
}
import { model, tier } from "./data";
function hull(
  a: CanvasRenderingContext2D,
  i: number,
  l: number,
  t: number,
  w: number,
  spread = 0,
  hero = false,
) {
  const im = texture(model(i, l)),
    q = tier(l),
    color = colors[i],
    h = (w * im.height) / im.width;
  a.save();
  a.scale(w / 100, h / 100);
  const flare = (x: number, y: number, r: number, b: number) => {
    a.save();
    a.translate(x, y);
    a.scale(r, b);
    let gr = a.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, "#ffffff");
    gr.addColorStop(0.23, color);
    gr.addColorStop(1, color + "00");
    a.fillStyle = gr;
    a.fillRect(-1, -1, 2, 2);
    a.restore();
  };
  if (i >= 5) {
    const phoenix = i === 5,
      core = phoenix ? 0 : -5;
    a.save();
    a.globalCompositeOperation = "lighter";
    for (const j of [-1, 0, 1]) {
      const len = 65 + 8 * Math.cos(21 * t + j);
      const jet = a.createLinearGradient(-len - 38, 0, -30, 0);
      jet.addColorStop(0, color + "00");
      jet.addColorStop(0.85, color);
      jet.addColorStop(1, "white");
      a.fillStyle = jet;
      a.beginPath();
      a.moveTo(-len - 38, 13 * j);
      a.lineTo(-32, 13 * j - 1.6);
      a.lineTo(-32, 13 * j + 1.6);
      a.fill();
    }
    if (i === 7) clock(a, 0, 0, 48, t);
    if (i === 6) {
      for (let j = 0; j < 3; j++) {
        const ang = t * (j % 2 ? -1 : 1) * (j + 1);
        a.strokeStyle = j === 1 ? "#f9dbff" : "#ae67ff";
        a.lineWidth = 0.62;
        a.beginPath();
        a.ellipse(
          -12,
          0,
          23 + j * 5,
          47 + j * 6,
          0.24 * Math.sin(ang),
          ang,
          ang + 5.5,
        );
        a.stroke();
      }
    }
    if (data.effects)
      for (let j = 0; j < (hero ? 19 : 4); j++) {
        const f = (j * 0.32 + t * 0.69) % 1;
        a.globalAlpha = (1 - f) * 0.68;
        if (phoenix)
          a.drawImage(
            images.pod5,
            -33 - f * 65,
            Math.sin(j * 56) * (28 + f * 26),
            6,
            3,
          );
        else {
          a.strokeStyle = color;
          a.lineWidth = 0.48;
          a.beginPath();
          a.moveTo(-33 - f * 62, j % 2 ? 31 : -31);
          a.lineTo(-16 - f * 62, (j % 2 ? 1 : -1) * (31 + Math.sin(j) * 7));
          a.stroke();
        }
      }
    a.restore();
    const wing = 0.03 * Math.sin(t * 2) + spread * 0.32;
    for (const side of [-1, 1]) {
      a.save();
      a.translate(0, side * 12);
      a.scale(1, 1 + wing);
      a.drawImage(
        im,
        0,
        side < 0 ? 0 : im.height * 0.62,
        im.width,
        im.height * 0.38,
        -50,
        side < 0 ? -38 : 0,
        100,
        38,
      );
      a.restore();
    }
    a.drawImage(
      im,
      0,
      im.height * 0.38 - 1,
      im.width,
      im.height * 0.24 + 2,
      -50,
      -12.2,
      100,
      24.4,
    );
    a.save();
    a.globalCompositeOperation = "lighter";
    a.strokeStyle = phoenix ? "#ffc25e" : "#bb88ff";
    a.lineWidth = 0.54;
    for (let j = 0; j < 5; j++) {
      let a0 = j * 1.257 + t * 2;
      a.beginPath();
      a.ellipse(core, 0, phoenix ? 7 : 6, phoenix ? 14 : 10, 0, a0, a0 + 0.8);
      a.stroke();
    }
    flare(core, 0, 6 + 2 * Math.sin(t * 4), 12);
    a.restore();
    if (hero)
      for (let j = 0; j < (phoenix ? 4 : i === 7 ? 8 : 6); j++) {
        a.save();
        const side = j % 2 ? 1 : -1;
        a.translate(
          -32 + Math.floor(j / 2) * (phoenix ? 49 : i === 7 ? 21 : 29),
          side * (49 + 4 * Math.cos(2 * t + j)),
        );
        a.rotate(side * 0.09 * Math.sin(t * 2 + j));
        a.drawImage(images["pod" + i], -9, -6, 18, 12);
        a.restore();
      }
    a.restore();
    return;
  }
  const cx = [-24, -16, -23, -16, -20][i];
  a.globalCompositeOperation = "lighter";
  if (q === 5) {
    a.save();
    a.globalAlpha = 0.19 + 0.06 * Math.sin(3 * t);
    if (i === 4) a.drawImage(images.wyrm, -150, -46, 198, 86);
    else a.drawImage(im, -82, -61, 124, 122);
    a.restore();
  }
  for (let k = 0; k <= q; k++) {
    let y = (k - q / 2) * 6;
    a.save();
    a.translate(cx, y);
    const len = hero ? 95 + q * 4 : 50 + spread * 28;
    let gr = a.createLinearGradient(-len, 0, 0, 0);
    gr.addColorStop(0, color + "00");
    gr.addColorStop(0.77, color + "aa");
    gr.addColorStop(1, "white");
    a.fillStyle = gr;
    a.beginPath();
    a.moveTo(-len, 0);
    a.lineTo(0, -2);
    a.lineTo(0, 2);
    a.fill();
    a.fillRect(-len, 0.1, len, 0.4);
    flare(-17, y * 0.05, 25 + Math.sin(t * 30 + k) * 4, 3);
    a.restore();
  }
  a.globalCompositeOperation = "source-over";
  const cut = im.height * 0.32,
    tilt = 1 + spread * 0.46 + 0.033 * Math.sin(t * 3);
  for (let side of [-1, 1]) {
    a.save();
    a.translate(0, side * 18);
    a.scale(1, tilt);
    a.drawImage(
      im,
      0,
      side < 0 ? 0 : im.height - cut,
      im.width,
      cut,
      -50,
      side < 0 ? -32 : 0,
      100,
      32,
    );
    a.restore();
  }
  a.drawImage(
    im,
    0,
    cut - 1,
    im.width,
    im.height - 2 * cut + 2,
    -50,
    -18.2,
    100,
    36.4,
  );
  a.globalCompositeOperation = "lighter";
  if (q >= 3 || i === 4) {
    a.strokeStyle = color;
    a.lineWidth = 0.4;
    a.beginPath();
    a.arc(cx, 0, 7, t * 5, t * 5 + 4);
    a.stroke();
  }
  flare(cx, 0, 5 + 1.4 * Math.sin(t * 5), 6);
  if (hero || q >= 2) {
    a.fillStyle = color;
    for (let j = 0; j < (hero ? 66 : 8) + q * 3; j++) {
      let x = (t * 31 + j * 31.75) % 108,
        y = Math.sin(j * 95) * 18;
      a.globalAlpha = 1 - x / 108;
      a.fillRect(cx - x, y, 0.65 + x * 0.017, 0.25);
    }
  }
  a.globalAlpha = 1;
  if (i === 4 || q >= 4) {
    for (let j = 0; j < (i === 4 ? 6 : 4); j++) {
      let p = t * 1.7 + (j * 6.283) / (i === 4 ? 6 : 4);
      a.save();
      a.translate(51 * Math.cos(p), 54 * Math.sin(p));
      a.rotate(Math.sin(p) * 0.4);
      flare(-5, 0, 6, 1.5);
      a.globalCompositeOperation = "source-over";
      a.drawImage(im, -6, -3.5, 12, 7);
      a.restore();
    }
  }
  a.restore();
}
export function showJet(
  el: HTMLCanvasElement,
  i: number,
  l: number,
  t: number,
  age: number,
  zoom = 1,
  elapsed = 10,
) {
  const a = el.getContext("2d")!,
    { width: w, height: h } = el,
    gallery = w === 1600,
    main = w === 1280,
    up = h === 238;
  a.clearRect(0, 0, w, h);
  a.save();
  a.translate(
    main ? 840 : w * 0.52,
    (main ? 339 : h * 0.48) + Math.sin(t * 1.6) * 6,
  );
  if (i >= 5) {
    a.translate(-400 * Math.pow(Math.max(0, 1 - elapsed * 1.8), 3), 0);
  }
  a.rotate(main ? -0.235 : -0.12);
  a.scale(1, i >= 5 ? 1 : main ? 0.69 : 0.77);
  const im = texture(model(i, l));
  let width = Math.min(
    gallery ? 1100 * zoom : main ? 730 : up ? 329 : 425,
    ((gallery ? 640 * zoom : main ? 580 : up ? 264 : i >= 5 ? 222 : 341) *
      im.width) /
      im.height,
  );
  if (up && age < 2) {
    width *= 0.72 + Math.min(1, age * 1.7) * 0.28;
    a.fillStyle = colors[i];
    for (let j = 0; j < 140; j++) {
      let r =
        330 *
        (age < 0.75 ? 1 - age / 0.75 : age - 0.75) *
        (1 + 0.2 * Math.sin(j));
      a.fillRect(Math.sin(j * 123) * r, Math.cos(j * 123) * r, 3, 3);
    }
    if (age > 0.68) {
      a.globalAlpha = Math.max(0, 1 - (age - 0.68) * 1.3);
      a.strokeStyle = colors[i];
      a.lineWidth = 8;
      a.beginPath();
      a.arc(0, 0, 500 * (age - 0.68), 0, 6.29);
      a.stroke();
      a.globalAlpha = 1;
    }
  }
  hull(a, i, l, t, width, up && age < 1.5 ? Math.sin(age * 2.09) : 0, true);
  if (up && age < 1.2) {
    a.globalCompositeOperation = "lighter";
    a.globalAlpha = Math.max(0, 1 - 2 * Math.abs(age - 0.7));
    a.drawImage(
      im,
      -width / 2,
      (-width * im.height) / im.width / 2,
      width,
      (width * im.height) / im.width,
    );
  }
  a.restore();
}
function fighter(g: Game) {
  let { id, x, y, time: t, tier: q } = g,
    col = colors[id],
    vig = g.awaken > 0 || g.active > 0;
  g.trail.unshift({ x, y });
  g.trail.length = Math.min(g.trail.length, 14);
  let fast =
    Math.abs(x - g.trail.at(-1)!.x) + Math.abs(y - g.trail.at(-1)!.y) > 42;
  if (data.quality) {
    for (let j = 1; j < g.trail.length; j++) {
      let p = g.trail[j],
        u = g.trail[j - 1];
      c.globalAlpha = (1 - j / 15) * 0.48;
      line(p.x - 30 - j * 6, p.y, u.x - 24 - j * 6, u.y, 3, col);
      if (fast && j % 5 === 0) {
        c.globalAlpha *= 0.33;
        pic(model(id, g.lv), p.x, p.y, 80);
      }
    }
    c.globalAlpha = 1;
  }
  if (id === 2 && g.active > 0)
    for (let j of [-1, 1]) {
      c.globalAlpha = 0.57;
      pic(model(id, g.lv), x, y + j * 64, 78);
    }
  if (id === 5 && g.active > 0) {
    c.globalAlpha = 0.23;
    pic("jet5_5", x - 43, y, 170);
  }
  c.globalAlpha = g.inv > 0 && !g.trial ? 0.75 : 1;
  c.save();
  c.translate(x - Math.max(0, g.recoil) * 57, y);
  c.rotate(0.16 * g.bank);
  c.transform(
    1,
    0.04 * g.bank,
    0.16 * g.bank,
    1 - 0.19 * Math.abs(g.bank),
    0,
    0,
  );
  hull(
    c,
    id,
    g.lv,
    t,
    id >= 5 ? 122 : 80 + q * 3,
    id >= 5 && (g.active > 0 || g.epoch > 0)
      ? 1
      : g.awaken > 0
        ? 1
        : fast
          ? 0.22
          : 0,
  );
  c.restore();
  c.globalAlpha = 1;
  if (id === 1 && g.fire < 0.14) glow(x + 35, y, 20 * (1 - g.fire / 0.14), col);
  if (g.recoil > 0) glow(x + 40, y, g.recoil * 240, col);
  if (g.shield > 0 || g.inv > 0) {
    circ(x, y, 55, "#49e7ff10");
    circ(x, y, 55, g.red > 0 ? white : "#75eaff88", 1.3);
    if (data.quality > 0) {
      c.save();
      c.beginPath();
      c.arc(x, y, 54, 0, 6.29);
      c.clip();
      c.strokeStyle = g.red > 0 || g.repair > 0 ? "#a0ecff99" : "#75eaff23";
      c.lineWidth = 0.9;
      c.stroke(honeyAt(x, y));
      c.restore();
    }
  }
  if (!g.shield && g.red > 0) {
    for (let j = 0; j < 24; j++) {
      const r = 55 + (1 - g.red / 0.34) * 86;
      c.save();
      c.translate(x + Math.cos(j * 2.4) * r, y + Math.sin(j * 2.4) * r);
      c.rotate(j + t * 12);
      rect(-2, -5, 4, 10, cyan);
      c.restore();
    }
  }
  if (g.red > 0 || g.repair > 0)
    circ(x, y, 55 * Math.max(0.1, 1 - Math.max(g.red, g.repair)), cyan, 2);
  if (g.hp < g.base[1] * 0.26 && rnd(1) < 0.26)
    g.burst(x - 22, y, "#ff9933", 4);
  if (vig || q === 5) {
    for (let j = 0; j < q + 1; j++)
      circ(x, y, 52 + ((t * 76 + j * 13) % 80), col + "48", 1.5);
    if (id === 3 && vig) circ(x, y, 80 + ((t * 350) % 1100), "#65ffcc99", 4);
  }
  for (let p of g.wells) {
    if (data.quality === 3) {
      for (let j = -4; j < 4; j++)
        c.drawImage(
          canvas,
          p.x - 44,
          p.y + j * 11,
          88,
          11,
          p.x - 44 + Math.sin(j + t * 15) * 6,
          p.y + j * 11,
          88,
          11,
        );
    }
    circ(p.x, p.y, 40, "#17073399");
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      c.arc(p.x, p.y, 15 + 14 * j, t * 12 + j, t * 12 + j + 4);
      c.strokeStyle = col;
      c.stroke();
    }
  }
  if (id === 4 && g.active > 0) {
    let f = g.active,
      X = (2.05 - f) * 930 - 100;
    c.save();
    c.globalCompositeOperation = "lighter";
    glow(x + 55, y, 42, col, 135);
    if (f <= 2.05) pic("wyrm", X - 282, y + Math.sin(f * 9) * 90, 690 + q * 40);
    g.burst(f > 2.05 ? x + 60 : X, y + Math.sin(f * 9) * 90, col, 7);
    c.restore();
  }
}
const honey = new Path2D();
for (let j = -4; j <= 4; j++)
  for (let i = -4; i <= 4; i++) {
    for (let k = 0; k < 7; k++)
      honey[k ? "lineTo" : "moveTo"](
        i * 15 + 10 * Math.cos((k * Math.PI) / 3),
        j * 17.32 + (i % 2) * 8.66 + 10 * Math.sin((k * Math.PI) / 3),
      );
  }
function honeyAt(x: number, y: number) {
  c.translate(x, y);
  return honey;
}
const dart = new Path2D("M-19 0L-10 -5L16 0L-10 5Z"),
  crescent = new Path2D("M-12 -16Q25 0 -12 16Q7 0 -12 -16");
const frames = new Map<number, HTMLCanvasElement>();
function bulletTexture(g: Game, type: number, sub: boolean) {
  const index =
    (Math.floor(g.time * 16) % 8) +
    8 *
      (+sub +
        2 * (+(type === 5) + 2 * (g.tier + 6 * (g.id + 8 * data.quality))));
  let frame = frames.get(index);
  if (!frame) {
    const old = c,
      scale = sub ? 0.42 : g.id === 2 ? 0.58 : g.id === 4 ? 0.67 : 0.87;
    frame = document.createElement("canvas");
    frame.width = Math.ceil(100 * scale);
    frame.height = Math.ceil(46 * scale);
    c = frame.getContext("2d")!;
    c.translate(frame.width * 0.67, frame.height * 0.5);
    c.scale(scale, scale);
    ammo(g, type);
    c = old;
    frames.set(index, frame);
    if (frames.size > 192) frames.delete(frames.keys().next().value!);
  }
  return frame;
}
function ammo(g: Game, type: number) {
  const { id, tier: q, time: t } = g,
    col = colors[id],
    r = type === 5 ? 45 : 20 + q;
  c.scale(1 + q * 0.042, 1 + q * 0.055);
  c.fillStyle = col;
  c.strokeStyle = white;
  c.lineWidth = 1;
  glow(-10, 0, r + 6, col, id === 1 ? 12 : 6);
  if (id >= 5) {
    line(-53, 0, 18, 0, 7, col);
    line(-34, 0, 18, 0, 2, white);
    if (id === 5) for (let j of [-1, 1]) line(-27, 7 * j, 12, 0, 3, gold);
  } else if (id === 0 || type === 5) {
    c.fill(dart);
    c.stroke(dart);
    line(-32, -2, 0, -2, 1, cyan);
    line(-32, 2, 0, 2, 1, cyan);
    line(-12, 0, 12, 0, 2, white);
  } else if (id === 1) {
    rect(-12, -5, 25, 10, "#e55822");
    rect(-10, -2, 24, 4, "#fffbe6");
    for (let i = -2; i < 3; i++)
      line(i * 5 - 3, -5, i * 5 + Math.sin(t * 29) * 4, 5, 2, gold);
  } else if (id === 2) {
    c.rotate(0.24 * Math.sin(t * 20));
    c.fill(crescent);
    c.stroke(crescent);
    if (data.quality) {
      c.globalAlpha = 0.4;
      c.translate(-9, 0);
      c.fill(crescent);
    }
  } else if (id === 3) {
    circ(0, 0, 7, white);
    for (let j of [-1, 1]) {
      let b = rnd(15) - 7;
      line(0, 0, -15, j * b, 2, cyan);
      line(-15, j * b, -32, 0, 1, white);
    }
  } else {
    circ(0, 0, 9, "#260535");
    circ(0, 0, 7, "#c75dff", 3);
    circ(0, 0, 3, white);
    c.rotate(t * 10);
    c.beginPath();
    c.ellipse(0, 0, 15, 6, 0, 0, 6.29);
    c.stroke();
  }
  if (q > 0) {
    c.globalAlpha = 0.72;
    for (let j = 0; j < q; j++)
      rect(-18 - j * 5, Math.sin(t * 23 + j) * 6, 4, 2, col);
  }
  if (data.quality > 0) {
    c.globalAlpha = 0.75;
    rect(-rnd(42), rnd(10) - 5, 2, 2, white);
  }
}
