import { art } from "./art.mjs";
import { build } from "esbuild";
import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const url = (file, mime) =>
  "data:" +
  mime +
  ";base64," +
  fs.readFileSync("assets/" + file).toString("base64");
const assets = Object.fromEntries(
  fs
    .readdirSync("assets")
    .filter((f) => f.endsWith(".webp") && !f.startsWith("art"))
    .map((f) => [f.slice(0, -5), url(f, "image/webp")]),
);
let js = (
  await build({
    entryPoints: ["src/main.ts"],
    bundle: true,
    write: false,
    minify: true,
    target: "es2020",
  })
).outputFiles[0].text;
Object.assign(assets, art);
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync(
  "dist/index.html",
  `<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><title>星穹突袭 · Stellar Raid</title><style>@font-face{font-family:Ox;src:url(${url("latin.woff2", "font/woff2")})}@font-face{font-family:CN;src:url(${url("cn.otf", "font/otf")})}${read("src/style.css")}</style><main><canvas width="1280" height="720"></canvas><div id="ui"></div></main><script>const assets=${JSON.stringify(assets)};${js}</script></html>`,
);
